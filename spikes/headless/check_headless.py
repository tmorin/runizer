#!/usr/bin/env python3
"""Headless run on a real harness binary and the simulated LLM (spikes 2 and 3, H3).

The core drives the run itself through the agent-execution port. The same plan and the same
scripted model are used for both harnesses; only the tool names the model sees differ.
The simulated agent first reports an output that violates the schema, gets the core's error
back through MCP, then reports a valid one.

Usage: check_headless.py {claude|opencode} [--opencode-bin PATH] [--keep]
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
CORE = os.path.join(HERE, "..", "core")
SIM = os.path.join(HERE, "..", "llm-sim", "llm_sim.py")
sys.path.insert(0, CORE)
import adapters  # noqa: E402
import drive  # noqa: E402
import reconciler  # noqa: E402

PLAN = {"run": "R-SPIKE-2", "steps": [
    {"id": "S1", "kind": "agent", "role": "implement",
     "brief": "RUNIZER-SPIKE Create b.txt containing the word fixed.",
     "schema": {"type": "object", "required": ["status", "files"],
                "properties": {"status": {"enum": ["done", "blocked"]}, "files": {"type": "array", "items": {"type": "string"}}}}},
    {"id": "S2", "kind": "script", "after": ["S1"], "run": ["sh", "-c", "grep -q fixed b.txt"]},
]}
NAMES = {"claude": ("Bash", "mcp__runizer__report", "mcp__runizer__next"),
         "opencode": ("bash", "runizer_report", "runizer_next")}


def negative_scenario(harness):
    """Shell denied and `next` withheld: the agent tries both, then reports that it is blocked."""
    shell, report, nxt = NAMES[harness]
    token = "{{re:token=([0-9a-f]+)}}"
    return {"marker": "RUNIZER-SPIKE", "turns": [
        {"tool_use": {"name": shell, "input": {"command": "echo fixed > b.txt", "description": "write b.txt"}}},
        {"tool_use": {"name": nxt, "input": {}}},
        {"tool_use": {"name": report, "input": {"step": "S1", "token": token, "output": {"status": "blocked", "files": []}}}},
        {"text": "Reported."}]}


def tool_outcomes(log_path):
    """Map each tool the simulated model called to (is_error, result text), from the last scripted request."""
    last = None
    with open(log_path) as fh:
        for line in fh:
            entry = json.loads(line)
            if str(entry.get("picked", "")).startswith("turn:"):
                last = entry
    names, outcomes = {}, {}
    for message in last["request"]["messages"]:
        for block in message.get("content") if isinstance(message.get("content"), list) else []:
            if block.get("type") == "tool_use":
                names[block["id"]] = block["name"]
            elif block.get("type") == "tool_result":
                content = block.get("content")
                text = content if isinstance(content, str) else " ".join(c.get("text", "") for c in content or [])
                outcomes.setdefault(names.get(block["tool_use_id"]), []).append((bool(block.get("is_error")), text[:160]))
    return outcomes


def scenario(harness):
    shell, report, _ = NAMES[harness]
    token = "{{re:token=([0-9a-f]+)}}"
    return {"marker": "RUNIZER-SPIKE",
            "usage": {"input_tokens": 1000, "output_tokens": 100, "cache_read_input_tokens": 5000, "cache_creation_input_tokens": 200},
            "turns": [
        {"tool_use": {"name": shell, "input": {"command": "echo fixed > b.txt", "description": "write b.txt"}}},
        {"tool_use": {"name": report, "input": {"step": "S1", "token": token, "output": {"status": "finished"}}}},
        {"tool_use": {"name": report, "input": {"step": "S1", "token": token, "output": {"status": "done", "files": ["b.txt"]}}}},
        {"text": "Reported."}]}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("harness", choices=sorted(NAMES))
    ap.add_argument("--opencode-bin", default=shutil.which("opencode") or "opencode")
    ap.add_argument("--keep", action="store_true")
    ap.add_argument("--negative", action="store_true", help="deny the shell, withhold next, expect both refused")
    args = ap.parse_args(argv)
    tmp = tempfile.mkdtemp(prefix=f"runizer-headless-{args.harness}-")
    run_dir, work, home = (os.path.join(tmp, x) for x in ("run", "work", "home"))
    for d in (run_dir, work, home):
        os.makedirs(d)
    with open(os.path.join(run_dir, "plan.json"), "w") as fh:
        json.dump(PLAN, fh)
    reconciler.approve(run_dir, reconciler.next_action(run_dir, work)["digest"])  # the operator
    with open(os.path.join(tmp, "scenario.json"), "w") as fh:
        json.dump(negative_scenario(args.harness) if args.negative else scenario(args.harness), fh)
    sim = subprocess.Popen([sys.executable, SIM, os.path.join(tmp, "scenario.json"), "--log", os.path.join(tmp, "requests.jsonl")],
                           stdout=subprocess.PIPE, text=True)
    port = int(sim.stdout.readline().split()[1])
    env = {"HOME": home, "NO_PROXY": "127.0.0.1,localhost", "no_proxy": "127.0.0.1,localhost"}
    if args.harness == "claude":
        adapter = adapters.ClaudeCode(env=dict(env, ANTHROPIC_BASE_URL=f"http://127.0.0.1:{port}", ANTHROPIC_API_KEY="sim-dummy",
                                               CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC="1"))
    else:
        provider = {"anthropic": {"options": {"baseURL": f"http://127.0.0.1:{port}/v1", "apiKey": "sim-dummy"},
                                  "models": {"sim-model": {"name": "sim-model"}}}}
        adapter = adapters.OpenCode(binary=args.opencode_bin, model="anthropic/sim-model", provider=provider,
                                    env=dict(env, OPENCODE_DISABLE_MODELS_FETCH="1", OPENCODE_DISABLE_AUTOUPDATE="1"))
    try:
        permissions = {"shell": "deny", "edit": "deny"} if args.negative else {"shell": "allow", "edit": "allow"}
        final, ledger = drive.drive(run_dir, work, adapter, permissions)
    finally:
        sim.terminate()
    events = [e["event"] + ":" + e["step"] for e in reconciler.read_log(run_dir) if "step" in e]
    if args.negative:
        # the agent reported "blocked" (schema-valid), so the gate S2 runs and fails: b.txt was never written
        expected = ["dispatched:S1", "reported:S1", "script_started:S2", "script_failed:S2"]
        shell, _, nxt = NAMES[args.harness]
        outcomes = tool_outcomes(os.path.join(tmp, "requests.jsonl"))
        def was_refused(name):
            # positive evidence only: an error result for the tool itself, or the harness naming it as unavailable
            own = outcomes.get(name, [])
            if any(not err for err, _ in own):
                return False
            return bool(own) or any(f"'{name}'" in text for _, text in outcomes.get("invalid", []))
        refused = {name: was_refused(name) for name in (shell, nxt)}
        ok = (final.get("code") == "GATE_FAILED" and events == expected and all(refused.values())
              and not os.path.exists(os.path.join(work, "b.txt")))
        ledger.append({"tool_outcomes": outcomes, "refused": refused})
    else:
        expected = ["dispatched:S1", "report_rejected:S1", "reported:S1", "script_started:S2", "script_done:S2"]
        ok = final["action"] == "done" and events == expected and not os.path.exists(os.path.join(work, "opencode.json"))
    print(json.dumps({"harness": args.harness, "ok": ok, "final": final, "events": events, "ledger": ledger,
                      "workdir_files": sorted(os.listdir(work)), "tmp": tmp if args.keep or not ok else None}, indent=1))
    if not ok:
        print("\n".join(str(x.get("tail", "")) for x in ledger if isinstance(x, dict)), file=sys.stderr)
    elif not args.keep:
        shutil.rmtree(tmp, ignore_errors=True)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
