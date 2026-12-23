#!/usr/bin/env python3
"""Trial, thrown away later: does OpenCode give what Runizer asks of a harness (spec-08)? No token: simulated model.

    npm install opencode-ai somewhere, then:  python3 spikes/trials/opencode.py <path of opencode>
"""
import http.server, json, os, pathlib, signal, subprocess, sys, tempfile, threading, time
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from real_claude import marked, MARK
SIM = pathlib.Path(__file__).resolve().parents[1] / "llm-sim" / "llm_sim.py"
OC = os.path.abspath(sys.argv[1])
DENY = {"permission": {k: "deny" for k in ("task", "skill", "todowrite", "webfetch", "websearch", "question", "lsp")}}  # takes tools away, grants nothing
SIX = {"permission": {"*": "deny", "read": "allow", "edit": "allow", "bash": "allow", "grep": "allow", "glob": "allow"}}
OUT = '{"outcome":"done"}'
bash = lambda c: {"tool_use": {"name": "bash", "input": {"command": c, "description": "trial"}}}
write = {"tool_use": {"name": "write", "input": {"filePath": "$W/written.txt", "content": "x"}}}


def case(name, turns=(write, bash("touch shell.txt")), config=None, project=None, stop=False, again=False, stdin=None, status=None, files=None, args=()):
    with tempfile.TemporaryDirectory() as d:
        work = d + "/work"; os.makedirs(work); os.makedirs(d + "/home")
        for p, t in (files or {}).items(): os.makedirs(os.path.dirname(f"{work}/{p}"), exist_ok=True); open(f"{work}/{p}", "w").write(t)
        if project: json.dump(project, open(work + "/opencode.json", "w"))
        subprocess.run("git init -q && git add -A && git -c user.name=t -c user.email=t@example.invalid commit -qm a --allow-empty", shell=True, cwd=work)
        steps = json.loads(json.dumps(list(turns) + [{"text": OUT}, {"text": OUT}, {"text": OUT}]).replace("$W", work))
        json.dump({"marker": "RUNIZER-SPIKE", "turns": steps, "usage": {"input_tokens": 10, "output_tokens": 5, "cache_read_input_tokens": 100, "cache_creation_input_tokens": 7}}, open(d + "/s.json", "w"))
        sim = server = None
        if status:
            class H(http.server.BaseHTTPRequestHandler):
                def log_message(self, *a): pass
                def do_POST(self):
                    self.rfile.read(int(self.headers["content-length"] or 0)); b = json.dumps({"type": "error", "error": {"type": "x", "message": "refused by the trial"}}).encode()
                    self.send_response(status); self.send_header("content-type", "application/json"); self.send_header("content-length", str(len(b))); self.end_headers(); self.wfile.write(b)
            server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); port = server.server_address[1]; threading.Thread(target=server.serve_forever, daemon=True).start()
        else:
            sim = subprocess.Popen([sys.executable, str(SIM), d + "/s.json", "--port", "0", "--log", d + "/log"], stdout=subprocess.PIPE, text=True); port = sim.stdout.readline().split()[1]
        conf = {"provider": {"anthropic": {"options": {"baseURL": f"http://127.0.0.1:{port}/v1", "apiKey": "dummy"}}}, "autoupdate": False, "share": "disabled", **(config or {})}
        mark = f"oc-{os.getpid()}-{abs(hash(name))}"
        env = {"PATH": os.environ["PATH"], "HOME": d + "/home", "OPENCODE_CONFIG_CONTENT": json.dumps(conf), "OPENCODE_DISABLE_MODELS_FETCH": "1", MARK: mark}
        def go(*more):
            p = subprocess.Popen([OC, "run", "--format", "json", "-m", "anthropic/claude-sonnet-5", *args, *more, *([] if stdin else ["RUNIZER-SPIKE go"])], cwd=work, env=env, stdin=subprocess.PIPE if stdin else subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, start_new_session=True)
            info = {}
            if stop:
                t = time.time()
                while time.time() - t < 30 and not os.path.exists(work + "/started"): time.sleep(0.2)
                info["before"] = len(marked(mark)); t = time.time(); p.send_signal(signal.SIGTERM)
            try: o, e = p.communicate(stdin, timeout=20)
            except subprocess.TimeoutExpired: os.killpg(p.pid, signal.SIGKILL); o, e = p.communicate(); info["HANGS"] = True
            if stop: info["seconds"] = round(time.time() - t, 1); time.sleep(0.5)
            info["left"] = len(marked(mark))
            for x in marked(mark): os.kill(x, signal.SIGKILL)
            ev = [json.loads(l) for l in o.splitlines() if l.startswith("{")]
            return p.returncode, ev, e, info
        code, ev, err, info = go()
        kinds = [x["type"] for x in ev]
        r = {"exit": code, "events": kinds, **info, "file": os.path.exists(work + "/written.txt"), "shell": os.path.exists(work + "/shell.txt")}
        texts = [x["part"].get("text") for x in ev if x["type"] == "text"]; r["last text is the result"] = bool(texts) and texts[-1] == OUT
        r["tools"] = [(x["part"]["tool"], x["part"]["state"]["status"], str(x["part"]["state"].get("error") or x["part"]["state"].get("output", ""))[:110]) for x in ev if x["type"] == "tool_use"]
        fin = [x["part"] for x in ev if x["type"] == "step_finish"]; r["tokens of a step"] = fin[0].get("tokens") if fin else None
        r["errors"] = [json.dumps(x.get("error"))[:260] for x in ev if x["type"] == "error"]; r["stderr"] = err[-200:] if code or not ev else ""; r["log speaks of 429"] = "429" in err
        if again and ev:
            c2, e2, _, _ = go("--session", ev[0]["sessionID"]); r["continued"] = {"exit": c2, "same": e2[0]["sessionID"] == ev[0]["sessionID"] if e2 else None}
        if sim:
            log = [json.loads(l) for l in open(d + "/log")] if os.path.exists(d + "/log") else []; main = [l for l in log if l.get("kind") == "messages" and l["picked"] != "side"]
            if main: r["tools offered"] = main[0]["tools"]; r["system, characters"] = len(json.dumps(main[0]["request"].get("system"))); r["skill of the project in it"] = "SKILL-MARK" in json.dumps(main[0]["request"]); r["project instructions in it"] = "RULE-MARK" in json.dumps(main[0]["request"]); r["requests"] = [l["picked"] for l in log if l.get("kind") == "messages"]
            sim.terminate()
        if server: server.shutdown()
        return name, r


SKILL = {".claude/skills/a/SKILL.md": "---\nname: a\ndescription: SKILL-MARK\n---\nx\n", "AGENTS.md": "RULE-MARK\n"}
CASES = [("as it comes", dict(again=True, files=SKILL)), ("six tools", dict(config=SIX, files=SKILL)), ("brief on the standard input", dict(config=SIX, stdin="RUNIZER-SPIKE go")),
         ("the project denies the shell", dict(project={"permission": {"bash": "deny"}})), ("the project asks before the shell", dict(project={"permission": {"bash": "ask"}})),
         ("the project denies one command, the launch gives six tools", dict(project={"permission": {"bash": {"touch *": "deny"}}}, config=SIX)),
         ("stopped", dict(turns=[bash("touch started; (setsid sleep 60 &) ; sleep 60")], stop=True)), ("401", dict(status=401)), ("429", dict(status=429)),
         ("tools taken away only", dict(config=DENY, args=("--title", "t"))), ("the same, the project denies the shell", dict(config=DENY, project={"permission": {"bash": "deny"}})),
         ("the same, the project denies one command", dict(config=DENY, project={"permission": {"bash": {"touch *": "deny"}}})),
         ("the launch allows a shell that the project denies", dict(config={"permission": {"bash": "allow"}}, project={"permission": {"bash": "deny"}})),
         ("reads a file elsewhere", dict(config=DENY, turns=[{"tool_use": {"name": "read", "input": {"filePath": "/etc/hostname"}}}, bash("cat /etc/hostname")])),
         ("the same, folder allowed by the launch", dict(config={"permission": {"external_directory": {"/etc/*": "allow"}}}, turns=[{"tool_use": {"name": "read", "input": {"filePath": "/etc/hostname"}}}])),
         ("429 with its logs", dict(status=429, args=("--print-logs", "--log-level", "WARN"))),
         ("what says that a command comes from OpenCode", dict(turns=[bash("env | cut -d= -f1 | grep -i opencode | grep -v CONFIG | tr '\\n' ' '")])),
         ("effort", dict(args=("--variant", "high")))]
if __name__ == "__main__":
    want = sys.argv[2:]
    with ThreadPoolExecutor(4) as ex:
        for name, r in ex.map(lambda c: case(c[0], **c[1]), [c for c in CASES if not want or c[0] in want]):
            print(f"== {name}"); [print(f"   {k}: {v}") for k, v in r.items() if v not in ("", [], None)]
