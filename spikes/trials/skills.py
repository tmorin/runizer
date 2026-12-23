#!/usr/bin/env python3
"""Trial, thrown away later: how can an agent use the skills of the project, and at what cost (S-86, S-120)?

Uses the login of Claude Code; about twenty short launches. Prints figures only.
    python3 spikes/trials/skills.py ways      the ways of giving the skills of the project (small model)
    python3 spikes/trials/skills.py brief     where the brief of a role is best put, for the cache (small model)
"""
import json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

SIX = "Read,Edit,Write,Bash,Grep,Glob"
FORM = json.dumps({"type": "object", "required": ["text"], "properties": {"text": {"type": "string"}}})


def launch(work, prompt, *more, model="haiku", form=FORM):
    env = {k: v for k, v in os.environ.items() if k != "CLAUDECODE" and not k.startswith("CLAUDE_CODE_ENTRY")}
    r = subprocess.run(["claude", "-p", prompt, "--model", model, "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--json-schema", form, *more],
                       cwd=work, env=env, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=280)
    seen, first, total, used, out, skills = set(), None, 0, [], None, 0
    for line in r.stdout.splitlines():
        try: e = json.loads(line)
        except ValueError: continue
        if e.get("subtype") == "init": skills = len(e.get("skills") or [])
        m = e.get("message") or {}
        if e.get("type") == "assistant":
            for c in m.get("content") or []:
                if c.get("type") == "tool_use": used.append((c["name"], json.dumps(c["input"])))
            if m.get("id") not in seen:
                seen.add(m.get("id")); u = m["usage"]
                new, read = u["input_tokens"] + u["cache_creation_input_tokens"], u["cache_read_input_tokens"]
                first = first or (new, read); total += new + read
        if e.get("type") == "result": out = e.get("structured_output")
    return {"first": first, "requests": len(seen), "total": total, "used": used, "out": out, "skills": skills}


def project(d, n=1):
    """A project with one useful skill, whose rule cannot be guessed, and n-1 others."""
    names = [("changelog", "How to write a line of the changelog of this project", "Every line starts with the code `QX7 ~ ` and ends with ` [ops]`.")]
    names += [(f"topic-{i}", f"How to work on the topic number {i} of this project, its rules, its limits and its habits", "Nothing special.") for i in range(1, n)]
    for name, about, text in names:
        p = f"{d}/.claude/skills/{name}"; os.makedirs(p)
        open(f"{p}/SKILL.md", "w").write(f"---\nname: {name}\ndescription: {about}\n---\n\n{text}\n")
    subprocess.run(["git", "init", "-q"], cwd=d)
    return "\n".join(f"- {a}: {b} (.claude/skills/{a}/SKILL.md)" for a, b, _ in names)


TASK = "Return in `text` the line of the changelog of this project for this change: the export to CSV is added. Change no file."


def ways():
    cases = [("six tools, nothing said", 1, SIX, [], False), ("six tools, list of skills in the brief", 1, SIX, [], True), ("the same, 30 skills", 30, SIX, [], True),
             ("six tools + Skill, all the set-up", 1, SIX + ",Skill", [], False), ("six + Skill, only the project", 1, SIX + ",Skill", ["--setting-sources", "project"], False),
             ("the same, 30 skills", 30, SIX + ",Skill", ["--setting-sources", "project"], False)]

    def one(c, k):
        name, n, tools, more, told = c
        with tempfile.TemporaryDirectory() as d:
            index = project(d, n)
            prompt = TASK + (f"\n\nKnow-how of the project; read the file of an item before a work it covers:\n{index}" if told else "")
            return launch(d, prompt, "--tools", tools, *more)
    with ThreadPoolExecutor(6) as ex:
        runs = [(c, [ex.submit(one, c, k) for k in range(3)]) for c in cases]
        for c, fs in runs:
            rs = [f.result() for f in fs]
            ok = sum((r["out"] or {}).get("text", "").startswith("QX7") for r in rs)
            print(f"{c[0]:42} skills seen by the harness {rs[0]['skills']:3} | first request {[sum(r['first']) for r in rs]} | whole launch {[r['total'] for r in rs]} | rule followed {ok}/3", flush=True)


def brief():
    text = {r: f"You are the {r}. " + " ".join(f"Rule {i} of the {r}: be exact about point {i}." for i in range(150)) for r in "AB"}
    for name, args in (("brief in the prompt", lambda r: ([text[r] + "\n\nReturn the word yes in `text`."], [])), ("brief added to the system prompt", lambda r: (["Return the word yes in `text`."], ["--append-system-prompt", text[r]]))):
        with tempfile.TemporaryDirectory() as d:
            for r in "ABA":
                (p,), more = args(r); x = launch(d, p, "--tools", SIX, "--disable-slash-commands", *more)
                print(f"{name:34} role {r}: {x['first'][0]:6} new, {x['first'][1]:6} from the cache", flush=True)


if __name__ == "__main__":
    {"ways": ways, "brief": brief}[sys.argv[1]]()
