#!/usr/bin/env python3
"""Trial, thrown away later: does the real Claude Code reach Runizer through an MCP server (S-92)? No token: simulated model.

mcp.py SERVER_COMMAND...   prints the state of the server, its tools, and the result of one call to `start`.
"""
import json, os, pathlib, subprocess, sys, tempfile
SIM = pathlib.Path(__file__).resolve().parents[1] / "llm-sim" / "llm_sim.py"
with tempfile.TemporaryDirectory() as d:
    os.makedirs(d + "/home"); os.makedirs(d + "/work")
    json.dump({"marker": "RUNIZER-SPIKE", "turns": [{"tool_use": {"name": "mcp__runizer__start", "input": {"need": "a typo"}}}, {"text": "end"}]}, open(d + "/s.json", "w"))
    json.dump({"mcpServers": {"runizer": {"command": sys.argv[1], "args": sys.argv[2:], "env": {"TRIAL_DIR": os.environ["TRIAL_DIR"]}}}}, open(d + "/mcp.json", "w"))
    sim = subprocess.Popen([sys.executable, str(SIM), d + "/s.json", "--port", "0", "--log", d + "/log"], stdout=subprocess.PIPE, text=True)
    port = sim.stdout.readline().split()[1]
    env = {"PATH": os.environ["PATH"], "HOME": d + "/home", "ANTHROPIC_API_KEY": "dummy", "ANTHROPIC_BASE_URL": f"http://127.0.0.1:{port}",
           "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1", "DISABLE_AUTOUPDATER": "1"}
    p = subprocess.run(["claude", "-p", "RUNIZER-SPIKE go", "--mcp-config", d + "/mcp.json", "--strict-mcp-config", "--allowedTools", "mcp__runizer__start",
                        "--output-format", "stream-json", "--verbose"], cwd=d + "/work", env=env, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=50)
    for line in p.stdout.splitlines():
        e = json.loads(line)
        if e.get("subtype") == "init": print("server:", e.get("mcp_servers"), "| tools:", [t for t in e["tools"] if t.startswith("mcp__")])
        if e.get("type") == "user":
            for c in e["message"]["content"]:
                if isinstance(c, dict) and c.get("type") == "tool_result": print("result:", c["content"])
    print("exit", p.returncode, p.stderr[-300:]); sim.terminate()
