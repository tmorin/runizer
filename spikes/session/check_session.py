#!/usr/bin/env python3
"""Session-driven run through MCP, on a real harness binary and the simulated LLM (spike 1, H2).

A scripted "session" (the simulated model) drives a three-step run through the Runizer MCP
server: the core runs script step S1 natively, dispatches agent step S2 to the session, the
session does the work with the harness's own shell tool and reports through MCP, then the core
runs the gate S3 natively. The operator approves out of band before the session starts.

Usage: check_session.py {claude|opencode} [--opencode-bin PATH] [--keep]
Exit 0 when the run reaches ``done`` with the expected progress log. No token is consumed:
the harness runs in an empty environment (temporary HOME, dummy key) against 127.0.0.1.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
SIM = os.path.join(HERE, "..", "llm-sim", "llm_sim.py")
CORE = os.path.join(HERE, "..", "core")
sys.path.insert(0, CORE)
import reconciler  # noqa: E402

PLAN = {"run": "R-SPIKE-1", "steps": [
    {"id": "S1", "kind": "script", "run": ["sh", "-c", "echo seed > a.txt"]},
    {"id": "S2", "kind": "agent", "role": "implement", "after": ["S1"],
     "brief": "Create b.txt containing the word fixed, then report.",
     "schema": {"type": "object", "required": ["status", "files"],
                "properties": {"status": {"enum": ["done", "blocked"]}, "files": {"type": "array", "items": {"type": "string"}}}}},
    {"id": "S3", "kind": "script", "after": ["S2"], "run": ["sh", "-c", "grep -q fixed b.txt"]},
]}

TOOL = {"claude": {"next": "mcp__runizer__next", "report": "mcp__runizer__report", "shell": "Bash"},
        "opencode": {"next": "runizer_next", "report": "runizer_report", "shell": "bash"}}


def scenario(harness):
    t = TOOL[harness]
    return {"marker": "RUNIZER-SPIKE", "turns": [
        {"text": "Asking Runizer for the next step.", "tool_use": {"name": t["next"], "input": {}}},
        {"tool_use": {"name": t["shell"], "input": {"command": "echo fixed > b.txt", "description": "write b.txt"}}},
        {"tool_use": {"name": t["report"], "input": {"step": "{{result:step}}", "token": "{{result:token}}",
                                                     "output": {"status": "done", "files": ["b.txt"]}}}},
        {"tool_use": {"name": t["next"], "input": {}}},
        {"text": "Runizer reports the run as done."}]}


def start_sim(tmp, scen):
    path = os.path.join(tmp, "scenario.json")
    with open(path, "w") as fh:
        json.dump(scen, fh)
    proc = subprocess.Popen([sys.executable, SIM, path, "--log", os.path.join(tmp, "requests.jsonl")],
                            stdout=subprocess.PIPE, text=True)
    port = int(proc.stdout.readline().split()[1])
    return proc, port


def clean_env(tmp, port, extra=None):
    env = {"HOME": os.path.join(tmp, "home"), "PATH": os.environ.get("PATH", "/usr/bin:/bin"),
           "NO_PROXY": "127.0.0.1,localhost", "no_proxy": "127.0.0.1,localhost"}
    os.makedirs(env["HOME"], exist_ok=True)
    env.update(extra or {})
    return env


def run_claude(tmp, port, run_dir, work):
    server = [sys.executable, os.path.join(CORE, "mcp_server.py"), run_dir, work]
    mcp = {"mcpServers": {"runizer": {"command": server[0], "args": server[1:]}}}
    env = clean_env(tmp, port, {"ANTHROPIC_BASE_URL": f"http://127.0.0.1:{port}", "ANTHROPIC_API_KEY": "sim-dummy",
                                "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"})
    cmd = ["claude", "-p", "RUNIZER-SPIKE drive the run", "--output-format", "json", "--mcp-config", json.dumps(mcp),
           "--strict-mcp-config", "--allowedTools", "mcp__runizer__next mcp__runizer__report Bash"]
    return subprocess.run(cmd, cwd=work, env=env, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=180)


def run_opencode(tmp, port, run_dir, work, binary):
    config = {"$schema": "https://opencode.ai/config.json",
              "provider": {"anthropic": {"options": {"baseURL": f"http://127.0.0.1:{port}/v1", "apiKey": "sim-dummy"},
                                         "models": {"sim-model": {"name": "sim-model"}}}},
              "model": "anthropic/sim-model", "permission": {"bash": "allow", "edit": "allow"},
              "mcp": {"runizer": {"type": "local", "enabled": True,
                                  "command": [sys.executable, os.path.join(CORE, "mcp_server.py"), run_dir, work]}}}
    env = clean_env(tmp, port, {"OPENCODE_DISABLE_MODELS_FETCH": "1", "OPENCODE_DISABLE_AUTOUPDATE": "1",
                                "OPENCODE_CONFIG_CONTENT": json.dumps(config)})  # nothing written into the work tree
    cmd = [binary, "run", "--format", "json", "RUNIZER-SPIKE drive the run"]
    return subprocess.run(cmd, cwd=work, env=env, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=180)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("harness", choices=sorted(TOOL))
    ap.add_argument("--opencode-bin", default=shutil.which("opencode") or "opencode")
    ap.add_argument("--keep", action="store_true")
    args = ap.parse_args(argv)
    tmp = tempfile.mkdtemp(prefix=f"runizer-{args.harness}-")
    run_dir, work = os.path.join(tmp, "run"), os.path.join(tmp, "work")
    os.makedirs(run_dir)
    os.makedirs(work)
    with open(os.path.join(run_dir, "plan.json"), "w") as fh:
        json.dump(PLAN, fh)
    shown = reconciler.next_action(run_dir, work)
    assert shown["action"] == "approve", shown
    assert reconciler.approve(run_dir, shown["digest"])["ok"]  # the operator, out of band
    sim, port = start_sim(tmp, scenario(args.harness))
    t0 = time.time()
    try:
        if args.harness == "claude":
            proc = run_claude(tmp, port, run_dir, work)
        else:
            proc = run_opencode(tmp, port, run_dir, work, args.opencode_bin)
    finally:
        sim.terminate()
    events = [e["event"] + ":" + e["step"] for e in reconciler.read_log(run_dir) if "step" in e]
    final = reconciler.next_action(run_dir, work)
    expected = ["script_started:S1", "script_done:S1", "dispatched:S2", "reported:S2", "script_started:S3", "script_done:S3"]
    ok = final["action"] == "done" and events == expected
    print(json.dumps({"harness": args.harness, "ok": ok, "exit": proc.returncode, "seconds": round(time.time() - t0, 1),
                      "final": final["action"], "events": events, "tmp": tmp if args.keep or not ok else None}, indent=1))
    if not ok:
        print(proc.stdout[-3000:], proc.stderr[-3000:], sep="\n---\n", file=sys.stderr)
    elif not args.keep:
        shutil.rmtree(tmp, ignore_errors=True)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
