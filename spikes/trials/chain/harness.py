#!/usr/bin/env python3
"""Trial, thrown away later: the whole chain with the real Claude Code as the assistant (S-95). No token: simulated model.

The human speaks once. The assistant leaves `start` in the background and ends its turn. Then nobody speaks:
only the end of `start` may wake the assistant, which answers, launches `start` again, and is woken by the end.
"""
import json, os, pathlib, subprocess, sys, tempfile, threading, time
HERE = pathlib.Path(__file__).resolve().parent
RZ = f"node {HERE}/runizer.mjs"
bash = lambda c, bg=False: {"tool_use": {"name": "Bash", "input": {"command": c, "description": "trial", **({"run_in_background": True} if bg else {})}}}
with tempfile.TemporaryDirectory() as d:
    os.makedirs(d + "/home"); os.makedirs(d + "/work")
    json.dump({"marker": "RUNIZER-SPIKE", "turns": [bash(f"{RZ} start need", True), {"text": "FIRST TURN OVER"},
        bash(f"{RZ} answer q1 yes"), bash(f"{RZ} start", True), {"text": "SECOND TURN OVER"}, {"text": "THIRD TURN: the wave is over"}]}, open(d + "/s.json", "w"))
    sim = subprocess.Popen([sys.executable, str(HERE.parents[1] / "llm-sim" / "llm_sim.py"), d + "/s.json", "--port", "0", "--log", d + "/log"], stdout=subprocess.PIPE, text=True)
    port = sim.stdout.readline().split()[1]
    env = {"PATH": os.environ["PATH"], "HOME": d + "/home", "ANTHROPIC_API_KEY": "dummy", "ANTHROPIC_BASE_URL": f"http://127.0.0.1:{port}",
           "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1", "DISABLE_AUTOUPDATER": "1", "RZ_DIR": d + "/wave", "RZ_STEP": "2000"}
    p = subprocess.Popen(["claude", "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--allowedTools", "Bash"],
                         cwd=d + "/work", env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    p.stdin.write(json.dumps({"type": "user", "message": {"role": "user", "content": "RUNIZER-SPIKE go"}}) + "\n"); p.stdin.flush()  # left open: the conversation goes on
    t0, texts = time.time(), []
    stop = threading.Timer(50, p.kill); stop.start()
    for line in p.stdout:
        try: e = json.loads(line)
        except ValueError: print("?", line[:200]); continue
        at = f"{time.time() - t0:5.1f} s"
        if e["type"] == "system" and e.get("subtype") != "init": print(at, "harness:", e.get("subtype"), str(e.get("summary") or e.get("status") or "")[:120])
        if e["type"] == "assistant":
            for c in e["message"]["content"]:
                if c["type"] == "text": print(at, "assistant:", c["text"]); texts.append(c["text"])
                if c["type"] == "tool_use": print(at, "assistant runs:", c["input"]["command"].split("/")[-1], "(background)" if c["input"].get("run_in_background") else "")
        if any("THIRD" in t for t in texts): break
    stop.cancel(); p.kill()
    print("\nwhat the assistant received when woken:")
    for l in open(d + "/log"):
        r = json.loads(l)
        if str(r.get("picked")) in ("turn:2", "turn:5"):
            c = r["request"]["messages"][-1]["content"]; print("-", (c if isinstance(c, str) else " ".join(b.get("text", "") for b in c))[:700])
    print("\n" + ("PASSED" if any("THIRD" in t for t in texts) else "FAILED")); sim.terminate()
