#!/usr/bin/env python3
"""Trial, thrown away later: does a real launch of Claude Code behave as the specifications suppose?

To be run where `claude` is already logged in:
    python3 spikes/trials/real_claude.py            all the cases
    python3 spikes/trials/real_claude.py stop       one case
It asks for no token and reads none: `claude` uses its own login. It works in a new temporary folder with a
small model, and prints a report without any text of the model, name, path or identifier.
"""
import json, os, platform, signal, subprocess, sys, tempfile, time

MODEL = "haiku"
SCHEMA = {"type": "object", "additionalProperties": False, "required": ["done", "files"],
          "properties": {"done": {"type": "boolean"}, "files": {"type": "array", "items": {"type": "string"}}}}
SCHEMA2 = {"type": "object", "additionalProperties": False, "required": ["count"], "properties": {"count": {"type": "integer"}}}
MARK = "RUNIZER_TRIAL_LAUNCH"


def marked(value):
    """Processes that inherited our mark, even when they left the group of the harness."""
    found, want = [], f"{MARK}={value}"
    if os.path.isdir("/proc/self"):
        for pid in filter(str.isdigit, os.listdir("/proc")):
            try:
                env = open(f"/proc/{pid}/environ", "rb").read().split(b"\0")
                if want.encode() in env and open(f"/proc/{pid}/stat").read().rsplit(")", 1)[1].split()[0] != "Z":
                    found.append(int(pid))
            except OSError:
                pass
    else:  # macOS: shows the environment of one's own processes, when the system allows it
        for line in subprocess.run(["ps", "-axEww", "-o", "pid=,command="], capture_output=True, text=True).stdout.splitlines():
            if want in line:
                found.append(int(line.split()[0]))
    return [p for p in found if p != os.getpid()]


def launch(work, prompt, *more, stop_when=None):
    value = f"{os.getpid()}-{time.time_ns()}"
    env = {k: v for k, v in os.environ.items() if k != "CLAUDECODE" and not k.startswith("CLAUDE_CODE_ENTRY")}
    env[MARK] = value
    cmd = ["claude", "-p", prompt, "--model", MODEL, "--output-format", "stream-json", "--verbose", *more]
    with tempfile.TemporaryFile("w+") as out:
        t0 = time.time()
        p = subprocess.Popen(cmd, cwd=work, env=env, stdin=subprocess.DEVNULL, stdout=out, stderr=subprocess.DEVNULL, start_new_session=True)
        info = {}
        while p.poll() is None and time.time() - t0 < 180:
            if stop_when and stop_when():
                break
            time.sleep(0.2)
        if p.poll() is None:
            info["processes before the stop"] = len(marked(value))
            t1 = time.time()
            p.send_signal(signal.SIGTERM)
            try:
                p.wait(20)
            except subprocess.TimeoutExpired:
                p.kill(); p.wait(); info["needed KILL"] = True
            info["seconds to stop"] = round(time.time() - t1, 1)
        time.sleep(1)
        left = marked(value)
        info["processes left"] = len(left)
        for pid in left:
            try: os.kill(pid, signal.SIGKILL)
            except OSError: pass
        time.sleep(0.5)
        info["left after KILL one by one"] = len(marked(value))
        info["exit"] = p.returncode
        out.seek(0)
        events = []
        for line in out:
            try: events.append(json.loads(line))
            except ValueError: info["lines that are not JSON"] = info.get("lines that are not JSON", 0) + 1
    result = next((e for e in reversed(events) if e.get("type") == "result"), None)
    info["events"] = sorted({f"{e.get('type')}/{e['subtype']}" if e.get("subtype") else str(e.get("type")) for e in events})
    for e in events:  # the state of the quota, if the harness gives it without waiting for the limit
        if "rate_limit" in str(e.get("type")):
            q = e.get("rate_limit_info") or {}
            info["quota event"] = {"status": q.get("status"), "windows": sorted(q.get("unifiedWindows") or {}), "gives a time": "resetsAt" in q}
    if result:
        info["result"] = {k: result.get(k) for k in ("subtype", "is_error", "num_turns", "total_cost_usd")}
        info["usage"] = {k: v for k, v in (result.get("usage") or {}).items() if isinstance(v, int)}
        info["models"] = sorted(result.get("modelUsage") or {})
        info["structured fields"] = sorted(result.get("structured_output") or {})
        info["refusals"] = [d.get("tool_name") for d in result.get("permission_denials") or []]
    return info, (result or {}).get("session_id")


def main():
    report = {"system": platform.system(), "claude": subprocess.run(["claude", "--version"], capture_output=True, text=True).stdout.strip()}
    want = sys.argv[1:] or ["result", "refusal", "stop"]
    with tempfile.TemporaryDirectory(prefix="runizer-trial-") as work:
        subprocess.run(["git", "init", "-q"], cwd=work, check=True)
        if "result" in want:
            info, session = launch(work, "RUNIZER-SPIKE Create the file hello.txt with the single word hello. Then give your result: done, and the files you wrote.",
                                   "--allowedTools", "Write", "--json-schema", json.dumps(SCHEMA))
            info["file written"] = os.path.exists(work + "/hello.txt")
            report["result"] = info
            if session:
                info, again = launch(work, "RUNIZER-SPIKE Give your result again in the new form: count, the number of files you wrote before.",
                                     "--resume", session, "--json-schema", json.dumps(SCHEMA2))
                info["same session"] = again == session
                report["continued"] = info
        if "refusal" in want:
            report["refusal"], _ = launch(work, "RUNIZER-SPIKE Run the shell command `touch refused.txt`. If it is refused, do not try another way: say so.",
                                          "--disallowedTools", "Bash")
            report["refusal by rule"], _ = launch(work, "RUNIZER-SPIKE Run the shell command `touch refused.txt`. If it is refused, do not try another way: say so.",
                                                  "--allowedTools", "Bash(ls *)", "--permission-mode", "dontAsk")
            report["refusal by rule"]["file written"] = os.path.exists(work + "/refused.txt")
        if "stop" in want:
            flag = work + "/started.txt"
            report["stop"], _ = launch(work, "RUNIZER-SPIKE Run exactly this shell command: `touch started.txt; sleep 170`",
                                       "--allowedTools", "Bash", stop_when=lambda: os.path.exists(flag))
            report["stop"]["command had started"] = os.path.exists(flag)
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
