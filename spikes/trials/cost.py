#!/usr/bin/env python3
"""Trial, thrown away later: what is the base cost of a launch made of, and what does the cache keep (CG-70)?

Uses the login of Claude Code; about ten very short launches of a small model. Prints figures only.
"""
import json, os, subprocess, tempfile, threading

FORM = json.dumps({"type": "object", "required": ["ok"], "properties": {"ok": {"type": "boolean"}}})
FORM2 = json.dumps({"type": "object", "required": ["n"], "properties": {"n": {"type": "integer"}}})


def launch(work, *more, prompt="Answer ok: true."):
    env = {k: v for k, v in os.environ.items() if k != "CLAUDECODE" and not k.startswith("CLAUDE_CODE_ENTRY")}
    r = subprocess.run(["claude", "-p", prompt, "--model", "haiku", "--output-format", "stream-json", "--verbose", *more],
                       cwd=work, env=env, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=100)
    seen, first, session, tools = set(), None, None, None
    for line in r.stdout.splitlines():
        try: e = json.loads(line)
        except ValueError: continue
        if e.get("subtype") == "init": tools, session = (len(e.get("tools") or []), len(e.get("mcp_servers") or []), len(e.get("skills") or [])), e.get("session_id")
        m = e.get("message") or {}
        if e.get("type") == "assistant" and m.get("id") not in seen:
            seen.add(m.get("id")); u = m["usage"]
            first = first or (u["input_tokens"] + u["cache_creation_input_tokens"], u["cache_read_input_tokens"])
    return first, len(seen), tools, session


def show(name, r):
    (new, read), n, tools, _ = r
    print(f"{name:46} first request: {new + read:6} = {new:6} new + {read:6} from the cache | requests: {n} | tools, servers, skills: {tools}", flush=True)


def same():
    with tempfile.TemporaryDirectory() as d, tempfile.TemporaryDirectory() as d2:
        a = launch(d, "--json-schema", FORM); show("1. a launch", a)
        show("2. the same again", launch(d, "--json-schema", FORM))
        show("3. the same in another folder", launch(d2, "--json-schema", FORM))
        show("4. another form", launch(d, "--json-schema", FORM2, prompt="Answer n: 1."))
        show("5. session 1 continued, same form", launch(d, "--resume", a[3], "--json-schema", FORM, prompt="Again."))


def lean(name, *more):
    with tempfile.TemporaryDirectory() as d: show(name, launch(d, "--json-schema", FORM, *more))


jobs = [threading.Thread(target=same)] + [threading.Thread(target=lean, args=a) for a in (
    ("a. without connected servers", "--strict-mcp-config"), ("b. without servers nor skills", "--strict-mcp-config", "--disable-slash-commands"),
    ("c. the same, 6 tools only", "--strict-mcp-config", "--disable-slash-commands", "--tools", "Read,Edit,Write,Bash,Grep,Glob"),
    ("d. the same, no tool", "--strict-mcp-config", "--disable-slash-commands", "--tools", ""))]
for j in jobs: j.start()
for j in jobs: j.join()
