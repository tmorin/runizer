#!/usr/bin/env python3
"""Trial, thrown away later: how is a launch stopped with everything it started (CG-16)? No token: simulated model.

The model starts a background process that leaves the group and ignores TERM, then a long command.
"""
import json, os, pathlib, signal, subprocess, sys, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from real_claude import MARK, marked

SIM = pathlib.Path(__file__).resolve().parents[1] / "llm-sim" / "llm_sim.py"
COMMAND = "(trap '' TERM; setsid sh -c 'trap \"\" TERM; while :; do sleep 1; done') >/dev/null 2>&1 & touch started; sleep 100"
for way in ("KILL the group", "TERM the harness", "TERM, then KILL what bears the mark"):
    with tempfile.TemporaryDirectory() as d:
        os.makedirs(d + "/home"); os.makedirs(d + "/work")
        json.dump({"marker": "RUNIZER-SPIKE", "usage": {"input_tokens": 111, "output_tokens": 22},
                   "turns": [{"tool_use": {"name": "Bash", "input": {"command": COMMAND}}}, {"text": "end"}]}, open(d + "/s.json", "w"))
        sim = subprocess.Popen([sys.executable, str(SIM), d + "/s.json", "--port", "0", "--log", d + "/log"], stdout=subprocess.PIPE, text=True)
        port = sim.stdout.readline().split()[1]
        env = {"PATH": os.environ["PATH"], "HOME": d + "/home", "ANTHROPIC_API_KEY": "dummy", "ANTHROPIC_BASE_URL": f"http://127.0.0.1:{port}",
               "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1", "DISABLE_AUTOUPDATER": "1", MARK: way}
        p = subprocess.Popen(["claude", "-p", "RUNIZER-SPIKE go", "--allowedTools", "Bash"], cwd=d + "/work", env=env,
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        t0 = time.time()
        while not os.path.exists(d + "/work/started") and time.time() - t0 < 60: time.sleep(0.2)
        time.sleep(1); before = len(marked(way)); t1 = time.time()
        if way.startswith("KILL"): os.killpg(p.pid, signal.SIGKILL)
        else: p.send_signal(signal.SIGTERM)
        p.wait(30)
        if "mark" in way:
            for _ in range(20):
                for pid in marked(way):
                    try: os.kill(pid, signal.SIGKILL)
                    except OSError: pass
                time.sleep(0.05)
        took = time.time() - t1; time.sleep(1); left = marked(way)
        print(f"{way:36} before: {before}  exit: {p.returncode}  seconds: {took:.1f}  left: {len(left)}")
        for pid in left: os.kill(pid, signal.SIGKILL)
        for pid in marked(way): os.kill(pid, signal.SIGKILL)
        sim.terminate()
