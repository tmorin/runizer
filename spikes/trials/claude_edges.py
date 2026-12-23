#!/usr/bin/env python3
"""Trial, thrown away later: the edges of a launch of Claude Code (spec-08): refusals of the server, files elsewhere, brief on the standard input. No token: simulated model."""
import http.server, json, os, pathlib, subprocess, sys, tempfile, threading, time
from concurrent.futures import ThreadPoolExecutor
SIM = pathlib.Path(__file__).resolve().parents[1] / "llm-sim" / "llm_sim.py"
FORM = json.dumps({"type": "object", "required": ["outcome"], "properties": {"outcome": {"type": "string"}}})
use = lambda n, **i: {"tool_use": {"name": n, "input": i}}
END = [use("$structured", outcome="done"), {"text": "over"}]


def case(name, turns=(), args=(), status=None, stdin=None, model="sonnet", project=None, wait=25):
    with tempfile.TemporaryDirectory() as d:
        work, out = d + "/work", d + "/elsewhere"
        for x in (work, out, d + "/home"): os.makedirs(x)
        open(out + "/note.txt", "w").write("FOUND")
        if project: os.makedirs(work + "/.claude"); json.dump(project, open(work + "/.claude/settings.json", "w"))
        subprocess.run("git init -q", shell=True, cwd=work)
        sim = server = None
        if status:
            class H(http.server.BaseHTTPRequestHandler):
                n = 0
                def log_message(self, *a): pass
                def do_POST(self):
                    H.n += 1; self.rfile.read(int(self.headers["content-length"] or 0)); b = json.dumps({"type": "error", "error": {"type": "x_error", "message": "refused by the trial"}}).encode()
                    self.send_response(status); self.send_header("content-type", "application/json"); self.send_header("content-length", str(len(b))); self.end_headers(); self.wfile.write(b)
            server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); port = server.server_address[1]; threading.Thread(target=server.serve_forever, daemon=True).start()
        else:
            json.dump({"marker": "RUNIZER-SPIKE", "turns": json.loads(json.dumps(list(turns) + END).replace("$OUT", out))}, open(d + "/s.json", "w"))
            sim = subprocess.Popen([sys.executable, str(SIM), d + "/s.json", "--port", "0", "--log", d + "/log"], stdout=subprocess.PIPE, text=True); port = sim.stdout.readline().split()[1]
        env = {"PATH": os.environ["PATH"], "HOME": d + "/home", "ANTHROPIC_API_KEY": "dummy", "ANTHROPIC_BASE_URL": f"http://127.0.0.1:{port}", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1", "DISABLE_AUTOUPDATER": "1"}
        t = time.time()
        p = subprocess.Popen(["claude", "-p", *([] if stdin else ["RUNIZER-SPIKE go"]), "--model", model, "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--tools", "Read,Edit,Write,Bash,Grep,Glob", "--json-schema", FORM, *[a.replace("$OUT", out) for a in args]],
                             cwd=work, env=env, stdin=subprocess.PIPE if stdin else subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        r = {}
        try: o, e = p.communicate(stdin, timeout=wait)
        except subprocess.TimeoutExpired: p.terminate(); o, e = p.communicate(); r["still trying after"] = wait
        ev = [json.loads(l) for l in o.splitlines() if l.startswith("{")]
        r.update({"exit": p.returncode, "seconds": round(time.time() - t, 1), "events": sorted({x["type"] + ("/" + x["subtype"] if x.get("subtype") else "") for x in ev})})
        for x in ev:
            if x.get("subtype") == "api_retry": r["retry says"] = {k: v for k, v in x.items() if k not in ("session_id", "uuid", "type")}
            if x["type"] == "result": r["result"] = {k: x.get(k) for k in ("subtype", "is_error", "api_error_status", "terminal_reason", "structured_output")}; r["text"] = str(x.get("result"))[:140]; r["refused"] = [y["tool_name"] for y in x.get("permission_denials") or []]
            if x["type"] == "assistant" and x.get("error"): r["error of the message"] = x["error"]
            if x["type"] == "user": r.setdefault("tools answered", []).append(str([c.get("content") for c in x["message"]["content"] if isinstance(c, dict)])[:130])
        if e: r["stderr"] = e[-200:]
        if server: r["tries"] = H.n; server.shutdown()
        if sim: sim.terminate()
        return name, r


READ = [use("Read", file_path="$OUT/note.txt"), use("Bash", command="cat $OUT/note.txt", description="t"), use("Grep", pattern="FOUND", path="$OUT")]
CASES = [("401", dict(status=401)), ("403", dict(status=403)), ("404, model not known", dict(status=404)), ("429", dict(status=429)), ("529", dict(status=529)),
         ("reads elsewhere", dict(turns=READ)), ("reads elsewhere, folder added", dict(turns=READ, args=("--add-dir", "$OUT"))),
         ("writes in the folder added", dict(turns=[use("Write", file_path="$OUT/new.txt", content="x")], args=("--add-dir", "$OUT"))),
         ("the folder added, writing denied there by the launch", dict(turns=[use("Write", file_path="$OUT/new.txt", content="x")], args=("--add-dir", "$OUT", "--disallowedTools", "Edit(/$OUT/**)"), project={"permissions": {"allow": ["Write", "Edit"]}})),
         ("writes in the folder added, edits accepted by the project", dict(turns=[use("Write", file_path="$OUT/new.txt", content="x")], args=("--add-dir", "$OUT", "--permission-mode", "acceptEdits"))),
         ("brief on the standard input, 300 000 characters", dict(stdin="RUNIZER-SPIKE " + "word " * 60000))]
if __name__ == "__main__":
    with ThreadPoolExecutor(4) as ex:
        for name, r in ex.map(lambda c: case(c[0], **c[1]), [c for c in CASES if len(sys.argv) < 2 or c[0] in sys.argv[1:]]):
            print(f"== {name}"); [print(f"   {k}: {v}") for k, v in r.items() if v not in ("", [], None)]
