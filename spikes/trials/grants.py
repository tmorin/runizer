#!/usr/bin/env python3
"""Trial, thrown away later: an agent launched without a conversation (`claude -p`): which grants does it have? No token: simulated model.

The agent writes one file, then runs one shell command that writes another. Nobody can answer a question of permission.
"""
# Result on 2026-12-23, Claude Code 2.1.357: works in cases 2, 3, 4, 5, 7; writes but runs nothing in 8; does nothing in 1 and 6.
import json, os, pathlib, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
SIM = pathlib.Path(__file__).resolve().parents[1] / "llm-sim" / "llm_sim.py"
ALLOW = {"permissions": {"allow": ["Edit", "Write", "Bash"]}}
LIST = ["--allowedTools", "Write", "Edit", "Bash"]
def put(path, data): os.makedirs(os.path.dirname(path), exist_ok=True); json.dump(data, open(path, "w"))
def case(name, account=None, local=None, copy=None, args=()):
    with tempfile.TemporaryDirectory() as d:
        work, home = d + "/work", d + "/home"; os.makedirs(work); os.makedirs(home)
        git = lambda *a: subprocess.run(["git", "-C", work, "-c", "user.name=t", "-c", "user.email=t@example.invalid", *a], check=True, capture_output=True)
        open(work + "/a.txt", "w").write("a"); git("init", "-q"); git("add", "."); git("commit", "-qm", "a")
        if account: put(home + "/.claude/settings.json", account)
        if local: put(work + "/.claude/settings.local.json", local)
        cwd = work
        if copy == "worktree": cwd = d + "/copy"; git("worktree", "add", "-q", cwd)
        if copy == "clone": cwd = d + "/copy"; subprocess.run(["git", "clone", "-q", work, cwd], check=True)
        put(d + "/s.json", {"marker": "RUNIZER-SPIKE", "turns": [
            {"tool_use": {"name": "Write", "input": {"file_path": cwd + "/written.txt", "content": "x"}}},
            {"tool_use": {"name": "Bash", "input": {"command": "touch shell.txt", "description": "trial"}}}, {"text": "over"}]})
        sim = subprocess.Popen([sys.executable, str(SIM), d + "/s.json", "--port", "0", "--log", d + "/log"], stdout=subprocess.PIPE, text=True)
        try:
            port = sim.stdout.readline().split()[1]
            env = {"PATH": os.environ["PATH"], "HOME": home, "ANTHROPIC_API_KEY": "dummy", "ANTHROPIC_BASE_URL": f"http://127.0.0.1:{port}",
                   "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1", "DISABLE_AUTOUPDATER": "1"}
            p = subprocess.run(["claude", "-p", "RUNIZER-SPIKE go", "--output-format", "json", *args], cwd=cwd, env=env, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=50)
            try: denied = [x.get("tool_name") for x in json.loads(p.stdout).get("permission_denials") or []]
            except ValueError: denied = "? " + (p.stdout + p.stderr)[:200]
            ok = lambda f: "yes" if os.path.exists(f"{cwd}/{f}") else "NO "
            return f"{name:62} writes a file: {ok('written.txt')}  shell: {ok('shell.txt')}  refused: {denied}"
        finally: sim.terminate()
CASES = [
    ("1 nothing granted", {}),
    ("2 granted in the account", dict(account=ALLOW)),
    ("3 account in mode acceptEdits", dict(account={"permissions": {"defaultMode": "acceptEdits"}})),
    ("4 granted in the folder (settings.local.json)", dict(local=ALLOW)),
    ("5 the same, agent in a worktree elsewhere", dict(local=ALLOW, copy="worktree")),
    ("6 the same, agent in a clone elsewhere", dict(local=ALLOW, copy="clone")),
    ("7 nothing granted, tools given by the launch", dict(args=LIST)),
    ("8 tools given by the launch, shell denied in the account", dict(args=LIST, account={"permissions": {"deny": ["Bash"]}})),
]
with ThreadPoolExecutor(4) as pool:
    for r in pool.map(lambda c: case(c[0], **c[1]), CASES): print(r)
