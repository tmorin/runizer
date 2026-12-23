#!/usr/bin/env python3
"""Trial, thrown away later: the same questions by the server of OpenCode (`opencode serve`) instead of `opencode run`. No token.   python3 opencode_server.py <opencode>"""
import http.server, json, os, pathlib, re, subprocess, sys, tempfile, threading, time, urllib.request
SIM = pathlib.Path(__file__).resolve().parents[1] / "llm-sim" / "llm_sim.py"
FORM = {"type": "object", "required": ["outcome"], "properties": {"outcome": {"type": "string"}}}
class Busy(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        self.rfile.read(int(self.headers["content-length"] or 0)); b = b'{"type":"error","error":{"type":"rate_limit_error","message":"refused by the trial"}}'
        self.send_response(429); self.send_header("content-type", "application/json"); self.send_header("content-length", str(len(b))); self.end_headers(); self.wfile.write(b)
def play(name, busy):
    with tempfile.TemporaryDirectory() as d:
        os.makedirs(d + "/work"); os.makedirs(d + "/home"); subprocess.run(["git", "init", "-q"], cwd=d + "/work"); sim = None
        if busy: s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Busy); port = s.server_address[1]; threading.Thread(target=s.serve_forever, daemon=True).start()
        else:
            json.dump({"marker": "RUNIZER-SPIKE", "turns": [{"tool_use": {"name": "$structured", "input": {"outcome": "done"}}}, {"text": "over"}]}, open(d + "/s.json", "w"))
            sim = subprocess.Popen([sys.executable, str(SIM), d + "/s.json", "--port", "0", "--log", d + "/log"], stdout=subprocess.PIPE, text=True); port = sim.stdout.readline().split()[1]
        env = {"PATH": os.environ["PATH"], "HOME": d + "/home", "OPENCODE_DISABLE_MODELS_FETCH": "1", "OPENCODE_CONFIG_CONTENT": json.dumps({"provider": {"anthropic": {"options": {"baseURL": f"http://127.0.0.1:{port}/v1", "apiKey": "dummy"}}}, "autoupdate": False})}
        srv = subprocess.Popen([sys.argv[1], "serve", "--port", "0"], cwd=d + "/work", env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        try:
            base = None
            while not base: m = re.search(r"http://[\d.:]+", srv.stdout.readline()); base = m and m.group(0)
            def ask(path, body=None, t=15): return json.load(urllib.request.urlopen(urllib.request.Request(base + path, json.dumps(body).encode() if body is not None else None, {"content-type": "application/json"}), timeout=t))
            seen = []
            def listen():
                try:
                    for l in urllib.request.urlopen(base + "/event", timeout=20):
                        if l.startswith(b"data:"): e = json.loads(l[5:]); seen.append(e)
                except OSError: pass
            threading.Thread(target=listen, daemon=True).start(); time.sleep(0.5)
            sid = ask("/session", {})["id"]
            try: r = ask(f"/session/{sid}/message", {"model": {"providerID": "anthropic", "modelID": "claude-sonnet-5"}, "format": {"type": "json_schema", "schema": FORM}, "parts": [{"type": "text", "text": "RUNIZER-SPIKE go"}]}, 10); print(name, "| result:", r["info"].get("structured"), "| error:", r["info"].get("error"))
            except OSError as e: print(name, "| no answer in 10 s:", type(e).__name__)
            print("   states said:", [json.dumps(e["properties"].get("status"))[:200] for e in seen if e.get("type") == "session.status"][:4])
        finally:
            t = time.time(); srv.terminate()
            try: srv.wait(5); print("   server stopped in", round(time.time() - t, 1), "s")
            except subprocess.TimeoutExpired: srv.kill(); print("   server still there 5 s after TERM: killed")
            sim and sim.terminate()
play("a form imposed", False); play("429", True)
