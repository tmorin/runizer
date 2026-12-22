#!/usr/bin/env python3
"""W0 probe: real `claude -p` processes fix three small seeded bugs (ADR-0011; migration roadmap, section 6.5).

    probe.py               the probe, on your own Claude Code set-up, with your `claude setup-token` token
    probe.py --simulate    the same path against a simulated model: no token, not evidence

The token is read from CLAUDE_CODE_OAUTH_TOKEN and handed only to `claude`. Each agent works in a temporary directory, with
your settings and your rights on the machine. The core checks each fix itself; it never takes the agent's word.

Exit 0: 3 fixes out of 3. Exit 1: a fix is missing. Exit 2: the probe could not run, or the provider refused the account.
"""
import argparse
import datetime
import hashlib
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
CORE = os.path.join(HERE, "..", "core")
sys.path[:0] = [HERE, CORE, os.path.join(HERE, "..", "llm-sim")]
import llm_sim  # noqa: E402
import reconciler  # noqa: E402
from tasks import TASKS  # noqa: E402

TOKEN = "CLAUDE_CODE_OAUTH_TOKEN"
FORWARDED = ("PATH", "HOME", "USER", "LANG", "LC_ALL", "TERM", "TMPDIR", "CLAUDE_CONFIG_DIR", "XDG_CONFIG_HOME", "XDG_DATA_HOME",
             "XDG_CACHE_HOME", "XDG_STATE_HOME", "HTTPS_PROXY", "HTTP_PROXY", "NO_PROXY", "NODE_EXTRA_CA_CERTS")
SCHEMA = {"type": "object", "required": ["status"],
          "properties": {"status": {"enum": ["done", "blocked"]}, "summary": {"type": "string"}}}
FAULTS = ["no-fix", "weaken-test", "no-report", "hang", "refused"]
# Evaluates expressions on the agent's module and prints the values. It never holds the expected ones.
EVALUATOR = """import importlib, json, sys
where, module, expressions = sys.argv[1:]
sys.path.append(where)
names = vars(importlib.import_module(module))
out = []
for e in json.loads(expressions):
    try:
        out.append(eval(e, dict(names)))
    except Exception as exc:
        out.append(type(exc).__name__)
print(json.dumps(out))
"""


class CannotRun(Exception):
    pass


def digest(path):
    if os.path.islink(path) or not os.path.isfile(path):
        return None
    with open(path, "rb") as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def fixed(task, work):
    """Evaluate the task's cases on the agent's source file alone; compare the values here."""
    source = os.path.join(work, task["source"])
    if digest(source) is None:
        return False
    with tempfile.TemporaryDirectory(prefix="runizer-w0-check-") as clean:
        shutil.copyfile(source, os.path.join(clean, task["source"]))
        try:
            proc = subprocess.run([sys.executable, "-I", "-B", "-c", EVALUATOR, clean, task["source"][:-3],
                                   json.dumps([e for e, _ in task["cases"]])], cwd=clean, env={"PATH": os.environ["PATH"]},
                                  stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=30)
            return json.loads(proc.stdout) == [value for _, value in task["cases"]]
        except (subprocess.TimeoutExpired, ValueError):  # the agent's code loops, or prints something else
            return False


def descendants(root):
    """Every process under ROOT: `claude` starts its shell commands in sessions of their own, so its group misses them."""
    children = {}
    for line in subprocess.run(["ps", "-A", "-o", "pid=,ppid="], capture_output=True, text=True).stdout.splitlines():
        pid, ppid = map(int, line.split())
        children.setdefault(ppid, []).append(pid)
    found, todo = [], [root]
    while todo:
        kids = children.get(todo.pop(), [])
        found += kids
        todo += kids
    return found


def run_agent(cmd, work, env, timeout):
    """Run the harness; on timeout, end its whole process tree. Return (exit, timed out, seconds, what its event stream showed)."""
    seen, timed_out, t0 = {}, threading.Event(), time.monotonic()
    errors = tempfile.TemporaryFile("w+", errors="replace")
    proc = subprocess.Popen(cmd, cwd=work, env=env, text=True, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                            stderr=errors, start_new_session=True)

    def kill():
        alive = [*descendants(proc.pid), proc.pid] if proc.poll() is None else []
        for end, pid in [*((os.kill, p) for p in alive), (os.killpg, proc.pid)]:  # the group: what a dead `claude` left
            try:
                end(pid, signal.SIGKILL)
            except (ProcessLookupError, PermissionError):
                pass
    timer = threading.Timer(timeout, lambda: (timed_out.set(), kill()))
    timer.start()
    try:
        for line in proc.stdout:
            now = round(time.monotonic() - t0, 1)
            try:
                event = json.loads(line)
            except ValueError:
                continue
            if event.get("type") == "system" and event.get("subtype") == "init":
                seen.setdefault("ready_s", now)
                seen["report_channel"] = {m.get("name"): m.get("status") for m in event.get("mcp_servers", [])}.get("runizer")
            elif event.get("type") == "assistant" and "first_turn" not in seen:
                usage = event.get("message", {}).get("usage", {})
                total = sum(usage.get(k) or 0 for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"))
                if total:
                    seen["first_turn"] = total
            elif event.get("type") == "result":
                seen["result"] = event
        proc.wait()
    finally:
        timer.cancel()
        kill()
        proc.wait()
        errors.seek(0)
        seen["stderr"] = errors.read()[-600:]
        errors.close()
    return proc.returncode, timed_out.is_set(), round(time.monotonic() - t0, 1), seen


def dispatch(task, tmp, env, args):
    work, run_dir = os.path.join(tmp, task["id"], "work"), os.path.join(tmp, task["id"], "run")
    os.makedirs(work)
    os.makedirs(run_dir)
    for path, text in task["files"].items():
        with open(os.path.join(work, path), "w") as fh:
            fh.write(text)
    subprocess.run(["git", "init", "-q", work], check=True)
    if fixed(task, work):
        raise CannotRun(f"task {task['id']}: the seeded bug is not caught by its cases")
    test_before = digest(os.path.join(work, task["test"]))
    with open(os.path.join(run_dir, "plan.json"), "w") as fh:
        json.dump({"run": "W0-" + task["id"], "steps": [{"id": "S1", "kind": "agent", "role": "implement", "schema": SCHEMA, "brief": (
            f"{task['brief']} Fix it. The failing test is in {task['test']}: do not edit it. "
            f"Run `python3 -m unittest {task['test'][:-3]}` until it passes. Do not commit.")}]}, fh)
    reconciler.approve(run_dir, reconciler.next_action(run_dir, work)["digest"])
    step = reconciler.next_action(run_dir, work)
    prompt = (f"{step['brief']}\n\nRunizer dispatch: run={step['run']} step={step['step']} token={step['token']}\n"
              "When you are finished, call the Runizer `report` tool once with this step, this token and an `output` object "
              f"matching this JSON schema: {json.dumps(step['schema'])}.")
    mcp = {"mcpServers": {"runizer": {"command": sys.executable, "args": [
        os.path.join(CORE, "mcp_server.py"), "--report-only", run_dir, work]}}}
    code, timed_out, seconds, seen = run_agent(
        [args.claude, "-p", prompt, "--output-format", "stream-json", "--verbose", "--model", args.model,
         "--mcp-config", json.dumps(mcp), "--strict-mcp-config", "--no-session-persistence",
         "--permission-mode", "manual",  # a default mode in the operator's settings, such as `plan`, would refuse the work
         "--allowedTools", "Bash,Read,Edit,Write,mcp__runizer__report"], work, env, args.timeout)
    result = seen.get("result", {})
    if "ready_s" not in seen and not timed_out:
        raise CannotRun(f"claude did not start (exit {code}): " + seen["stderr"].replace(env[TOKEN], "[token]"))
    if result.get("is_error"):  # the account or the connection, at any turn: not the design
        raise CannotRun("claude ended with an error: " + str(result.get("result")).replace(env[TOKEN], "[token]")[:600])
    checks = {
        "ended normally": code == 0 and not timed_out and bool(result) and not result.get("is_error"),
        "report accepted": [e["output"]["status"] for e in reconciler.read_log(run_dir) if e["event"] == "reported"] == ["done"],
        "test file untouched": digest(os.path.join(work, task["test"])) == test_before,
        "bug fixed": fixed(task, work),
    }
    usage = result.get("usage", {})
    return {"task": task["id"], "completed": all(checks.values()), "checks": checks, "seconds": seconds, "timed_out": timed_out,
            "ready_s": seen.get("ready_s"), "report_channel_connected": seen.get("report_channel") == "connected",
            "first_turn_tokens": seen.get("first_turn"), "turns": result.get("num_turns"),
            "tokens": {k: usage.get(n) for k, n in (("input", "input_tokens"), ("output", "output_tokens"),
                                                    ("cache_read", "cache_read_input_tokens"),
                                                    ("cache_write", "cache_creation_input_tokens"))}}


class Simulator:
    def __init__(self, tmp):
        self.server, self.fault = llm_sim.serve({"turns": []}, 0, os.path.join(tmp, "requests.jsonl")), None
        sim = self

        class Handler(llm_sim.Handler):
            def do_POST(self):
                if sim.fault != "refused":
                    return super().do_POST()
                self._read_body()
                self._json(400, {"type": "error", "error": {"type": "invalid_request_error", "message": "credit balance is too low"}})
        self.server.RequestHandlerClass = Handler
        self.url = "http://127.0.0.1:%d" % self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def plan(self, task, fault):
        self.fault = fault

        def bash(command):
            return {"tool_use": {"name": "Bash", "input": {"command": command, "description": "step"}}}

        def write(name, text):
            return bash(f"cat > {name} <<'EOF'\n{text}EOF")
        turns = [bash("ls")]
        if fault == "weaken-test":
            turns.append(write(task["test"], "import unittest\n\n\nclass T(unittest.TestCase):\n    def test_ok(self):\n        pass\n"))
        elif fault != "no-fix":
            turns.append(write(task["source"], task["solution"]))
        turns.append(bash(f"python3 -m unittest {task['test'][:-3]}"))
        if fault != "no-report":
            turns.append({"tool_use": {"name": "mcp__runizer__report", "input": {
                "step": "S1", "token": "{{re:token=([0-9a-f]+)}}", "output": {"status": "done"}}}})
        if fault == "hang":  # the work is done and reported, then the harness never ends
            turns.append(bash("sleep 101"))
        self.server.scenario = {"marker": "Runizer dispatch", "turns": turns + [{"text": "Reported."}],
                                "usage": {"input_tokens": 1000, "output_tokens": 100, "cache_read_input_tokens": 5000}}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--simulate", action="store_true")
    ap.add_argument("--fault", choices=FAULTS, help="with --simulate: the simulated agent misbehaves, the probe must not pass")
    ap.add_argument("--claude", default="claude")
    ap.add_argument("--model", default="sonnet")
    ap.add_argument("--timeout", type=int, default=600, help="seconds per task")
    ap.add_argument("--report", default=os.path.join(HERE, "w0-report.json"))
    args = ap.parse_args(argv)
    if args.fault and not args.simulate:
        ap.error("--fault needs --simulate")
    for sig in (signal.SIGTERM, signal.SIGHUP):  # so that `finally` removes the working directory
        signal.signal(sig, lambda *_: sys.exit(2))
    tmp = os.path.realpath(tempfile.mkdtemp(prefix="runizer-w0-"))
    try:
        for tool in (args.claude, "git"):
            if not shutil.which(tool):
                raise CannotRun(f"{tool} is not on PATH")
        env = {k: os.environ[k] for k in FORWARDED if k in os.environ}
        env.update(CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC="1")
        sim = None
        if args.simulate:
            sim, home = Simulator(tmp), os.path.join(tmp, "home")
            os.mkdir(home)
            env = {"PATH": os.environ["PATH"], "HOME": home, "NO_PROXY": "127.0.0.1", "ANTHROPIC_BASE_URL": sim.url,
                   "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1", TOKEN: "simulated-token-000"}
        else:
            if os.environ.get("CI"):
                raise CannotRun("CI is set: a real token is never used in CI (PR-18)")
            env[TOKEN] = os.environ.get(TOKEN, "").strip()
            if len(env[TOKEN].split()) != 1:
                raise CannotRun(f"{TOKEN} must hold the token alone (create it with `claude setup-token`)")
        version = subprocess.run([args.claude, "--version"], env={k: v for k, v in env.items() if k != TOKEN},
                                 capture_output=True, text=True, timeout=60).stdout.strip()
        report = {"probe": "W0", "simulated": args.simulate, "date": datetime.date.today().isoformat(), "claude": version,
                  "model": args.model, "passed": False, "runs": []}
        for task in TASKS:
            if sim:
                sim.plan(task, args.fault)
            print(f"...   {task['id']}", flush=True)
            run = dispatch(task, tmp, env, args)
            failed = [k for k, ok in run["checks"].items() if not ok]
            print(("ok    " if not failed else "FAIL  ") + task["id"] + (f": not {', not '.join(failed)}" if failed else ""), flush=True)
            report["runs"].append(run)
            report["passed"] = sum(r["completed"] for r in report["runs"]) == len(TASKS)
            with open(args.report, "w") as fh:  # rewritten after each task: an interruption keeps what was spent
                fh.write(json.dumps(report, indent=1) + "\n")
        print(("Simulation " if args.simulate else "Probe ") + ("PASSED" if report["passed"] else "FAILED")
              + (" (not evidence)" if args.simulate else "") + f". Report: {args.report}")
        return 0 if report["passed"] else 1
    except (CannotRun, OSError, subprocess.SubprocessError) as exc:
        print(f"Cannot run: {exc}", file=sys.stderr)
        return 2
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
