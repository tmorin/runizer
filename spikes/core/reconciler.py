#!/usr/bin/env python3
"""Idempotent reconciler prototype (spikes 1 and 4; hypotheses H1, H4, H5).

The run directory holds two files and nothing else is trusted:

- ``plan.json``: the compiled plan, ``{"run": id, "steps": [step, ...]}``. A step is either
  ``{"id", "kind": "script", "run": [argv...], "after": [ids]}`` or
  ``{"id", "kind": "agent", "role", "brief", "schema": {json schema subset}, "after": [ids]}``.
- ``progress.jsonl``: an append-only progress log; one JSON object per line, fsynced. A torn
  last line (hard stop during a write) is ignored.

``next_action`` recomputes the state from those two files on every call and returns one
action: ``approve``, ``agent`` (dispatch), ``stop`` or ``done``. Script steps are executed
natively inside ``next_action`` (no agent, no token) and logged with command, output and exit
code. Calling ``next_action`` twice without a report returns the same dispatch (same token).

Guarantees exercised here: approval covers the digest of the plan (PR-07); a report is accepted
only with the token of the open dispatch (PR-02); a completed step is never dispatched again
(PR-13); the core validates structured output itself instead of trusting the harness (PR-16).
Standard library only; harness-independent by construction.
"""
import hashlib
import json
import os
import secrets
import subprocess
import sys
import time

PLAN, LOG = "plan.json", "progress.jsonl"
OUTPUT_LIMIT = 4000


# ---------- disk ----------
def load_plan(run_dir):
    with open(os.path.join(run_dir, PLAN), encoding="utf-8") as fh:
        plan = json.load(fh)
    ids = [s["id"] for s in plan["steps"]]
    if len(ids) != len(set(ids)):
        raise ValueError("duplicate step id")
    for step in plan["steps"]:
        for dep in step.get("after", []):
            if dep not in ids[: ids.index(step["id"])]:
                raise ValueError(f"{step['id']}: dependency {dep} must be an earlier step")
    return plan


def _digest(obj):
    canonical = json.dumps(obj, sort_keys=True, separators=(",", ":")).encode()
    return "sha256:" + hashlib.sha256(canonical).hexdigest()


def plan_digest(plan):
    """Binds approval: any change to the plan needs a new approval (PR-07)."""
    return _digest(plan)


def step_hash(step):
    """Binds completion: a step stays done across a regenerated plan while its own definition is unchanged (PR-03,
    PR-13). Limitation of the prototype: a change upstream does not invalidate a downstream step."""
    return _digest(step)


def read_log(run_dir):
    path = os.path.join(run_dir, LOG)
    if not os.path.exists(path):
        return []
    with open(path, "rb") as fh:
        data = fh.read()
    # A line counts only once its newline is on disk: a last line without one is torn (hard stop during a
    # write), even if it happens to parse, and append() will cut it. Reader and repair share this rule.
    lines = data.split(b"\n")[:-1]
    events = []
    for line in lines:
        try:
            events.append(json.loads(line))
        except json.JSONDecodeError:
            break
    return events


def _repair_torn_tail(path):
    """Cut a torn last line (hard stop during a write) so that the next event stays readable."""
    if not os.path.exists(path):
        return
    with open(path, "rb+") as fh:
        data = fh.read()
        if data and not data.endswith(b"\n"):
            fh.truncate(data.rfind(b"\n") + 1)
            fh.flush()
            os.fsync(fh.fileno())


def append(run_dir, event):
    event = dict(event, ts=round(time.time(), 3))
    path = os.path.join(run_dir, LOG)
    _repair_torn_tail(path)
    with open(path, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(event, sort_keys=True) + "\n")
        fh.flush()
        os.fsync(fh.fileno())
    return event


# ---------- state ----------
def state(plan, events):
    """Fold the log into per-step state. Approval counts for the current plan digest only; step events count for
    the current definition of their step only (step hash), so a regenerated plan keeps its completed steps."""
    digest = plan_digest(plan)
    hashes = {s["id"]: step_hash(s) for s in plan["steps"]}
    st = {s["id"]: {"status": "pending", "attempts": 0, "token": None} for s in plan["steps"]}
    approved = False
    for e in events:
        kind = e.get("event")
        if kind == "approved":
            approved = approved or e.get("digest") == digest
            continue
        if e.get("step") not in hashes or e.get("step_hash") != hashes[e["step"]]:
            continue
        if kind in ("dispatched", "script_started"):
            st[e["step"]].update(status="open", attempts=e["attempt"], token=e.get("token"))
        elif kind in ("reported", "script_done"):
            st[e["step"]]["status"] = "done"
        elif kind == "dispatch_lost":  # the agent ended without a valid report: next call opens a new attempt
            st[e["step"]].update(status="pending", token=None)
        elif kind == "script_failed":
            st[e["step"]]["status"] = "failed"
            st[e["step"]]["reason"] = f"exit {e['exit']}"
    return approved, st


# ---------- schema (subset: type, enum, required, properties, items) ----------
def validate(value, schema, path="$"):
    errors = []
    t = schema.get("type")
    py = {"object": dict, "array": list, "string": str, "boolean": bool, "integer": int, "number": (int, float)}
    if t and (not isinstance(value, py[t]) or (t in ("integer", "number") and isinstance(value, bool))):
        return [f"{path}: expected {t}"]
    if "enum" in schema and value not in schema["enum"]:
        errors.append(f"{path}: must be one of {schema['enum']}")
    if isinstance(value, dict):
        for key in schema.get("required", []):
            if key not in value:
                errors.append(f"{path}: missing {key}")
        for key, sub in schema.get("properties", {}).items():
            if key in value:
                errors += validate(value[key], sub, f"{path}.{key}")
    if isinstance(value, list) and "items" in schema:
        for i, item in enumerate(value):
            errors += validate(item, schema["items"], f"{path}[{i}]")
    return errors


# ---------- protocol ----------
def approve(run_dir, digest):
    plan = load_plan(run_dir)
    current = plan_digest(plan)
    if digest != current:
        return {"ok": False, "error": "stale digest: the plan changed since it was shown", "digest": current}
    approved, _ = state(plan, read_log(run_dir))
    if not approved:
        append(run_dir, {"event": "approved", "digest": current})
    return {"ok": True, "digest": current}


def _run_script(run_dir, plan, step, attempt, workdir):
    digest = plan_digest(plan)
    append(run_dir, {"event": "script_started", "step": step["id"], "attempt": attempt, "digest": digest, "step_hash": step_hash(step)})
    t0 = time.time()
    # minimal environment: a gate may run code the agent changed, so it never sees the caller's credentials
    env = {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "HOME": workdir, "LANG": "C.UTF-8"}
    proc = subprocess.run(step["run"], cwd=workdir, env=env, capture_output=True, text=True)
    full = proc.stdout + proc.stderr
    out_path = os.path.join(run_dir, f"out-{step['id']}-{attempt}.log")  # full output kept beside the log
    with open(out_path, "w", encoding="utf-8") as fh:
        fh.write(full)
    kind = "script_done" if proc.returncode == 0 else "script_failed"
    append(run_dir, {"event": kind, "step": step["id"], "attempt": attempt, "digest": digest, "step_hash": step_hash(step),
                     "cmd": step["run"], "cwd": workdir, "exit": proc.returncode, "seconds": round(time.time() - t0, 3),
                     "output": full[-OUTPUT_LIMIT:], "output_file": os.path.basename(out_path),
                     "output_sha256": hashlib.sha256(full.encode()).hexdigest()})


def next_action(run_dir, workdir=None, max_attempts=3):
    workdir = workdir or run_dir
    plan = load_plan(run_dir)
    digest = plan_digest(plan)
    while True:
        approved, st = state(plan, read_log(run_dir))
        if not approved:
            return {"action": "approve", "run": plan["run"], "digest": digest,
                    "steps": [{"id": s["id"], "kind": s["kind"]} for s in plan["steps"]]}
        failed = [sid for sid, s in st.items() if s["status"] == "failed"]
        if failed:
            return {"action": "stop", "code": "GATE_FAILED", "step": failed[0], "reason": st[failed[0]].get("reason")}
        step = next((s for s in plan["steps"] if st[s["id"]]["status"] != "done"), None)
        if step is None:
            return {"action": "done", "run": plan["run"]}
        cur = st[step["id"]]
        # Steps run one at a time in plan order, and `after` may only name earlier steps (checked by load_plan), so
        # dependencies are always met here: `after` is a declaration for the compiler, not a scheduler in this spike.
        if step["kind"] == "script":
            # an open script attempt means a hard stop happened while it ran: run it again
            if cur["attempts"] >= max_attempts:
                return {"action": "stop", "code": "ATTEMPTS_EXHAUSTED", "step": step["id"]}
            _run_script(run_dir, plan, step, cur["attempts"] + 1, workdir)
            continue
        if cur["status"] == "open":  # idempotent: the open dispatch is returned again, same token
            return _dispatch_view(plan, step, cur["token"], cur["attempts"])
        if cur["attempts"] >= max_attempts:
            return {"action": "stop", "code": "ATTEMPTS_EXHAUSTED", "step": step["id"]}
        token = secrets.token_hex(8)
        append(run_dir, {"event": "dispatched", "step": step["id"], "attempt": cur["attempts"] + 1,
                         "token": token, "digest": digest, "step_hash": step_hash(step), "role": step.get("role")})
        return _dispatch_view(plan, step, token, cur["attempts"] + 1)


def _dispatch_view(plan, step, token, attempt):
    return {"action": "agent", "run": plan["run"], "step": step["id"], "role": step.get("role"),
            "attempt": attempt, "token": token, "brief": step["brief"], "schema": step["schema"]}


def report(run_dir, step_id, token, output):
    plan = load_plan(run_dir)
    approved, st = state(plan, read_log(run_dir))
    step = next((s for s in plan["steps"] if s["id"] == step_id), None)
    if step is None or step["kind"] != "agent":
        return {"ok": False, "error": f"unknown agent step {step_id}"}
    cur = st[step_id]
    if cur["status"] == "done":
        return {"ok": False, "error": f"{step_id} is already completed; a completed step is never redone"}
    if cur["status"] != "open" or token != cur["token"]:
        return {"ok": False, "error": f"{step_id}: token does not match the open dispatch"}
    if isinstance(output, str):
        try:
            output = json.loads(output)
        except json.JSONDecodeError:
            return {"ok": False, "error": "output is not valid JSON"}
    errors = validate(output, step["schema"])
    if errors:
        append(run_dir, {"event": "report_rejected", "step": step_id, "digest": plan_digest(plan), "step_hash": step_hash(step), "errors": errors})
        return {"ok": False, "error": "output does not match the schema", "errors": errors}
    append(run_dir, {"event": "reported", "step": step_id, "token": token, "digest": plan_digest(plan), "step_hash": step_hash(step), "output": output})
    return {"ok": True}


def main(argv):
    cmd, run_dir, *rest = argv
    if cmd == "next":
        out = next_action(run_dir, rest[0] if rest else None)
    elif cmd == "approve":
        out = approve(run_dir, rest[0])
    elif cmd == "report":
        out = report(run_dir, rest[0], rest[1], rest[2])
    elif cmd == "status":
        out = {k: v["status"] for k, v in state(load_plan(run_dir), read_log(run_dir))[1].items()}
    else:
        raise SystemExit(f"unknown command {cmd}")
    print(json.dumps(out, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
