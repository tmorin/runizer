#!/usr/bin/env python3
"""Trial, thrown away later: is a form described in the brief followed as well as one imposed by the harness (spec-06, section 8)?

Uses the login of Claude Code; 24 short launches, plus one correction for each wrong result. Prints figures only. Needs jsonschema.
"""
import json, os, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from jsonschema import Draft202012Validator as V
from skills import launch

S, B, A = {"type": "string"}, {"type": "boolean"}, lambda x: {"type": "array", "items": x}
def O(keys, optional=()): return {"type": "object", "additionalProperties": False, "required": [k for k in keys if k not in optional], "properties": keys}
SOURCE = O({"resource": {"type": "string", "pattern": "^(repo|command|human|document|item):"}, "quote": S, "exit": {"type": "integer"}, "output": S, "in": S, "harmless": B}, ("quote", "exit", "output", "in", "harmless"))
SEE = {"anyOf": [O({"test": S}), O({"command": S, "in": S, "expects": O({"exit": {"type": "integer"}, "output": S}, ("output",)), "harmless": B, "lasts": B}, ("lasts",)), O({"read": S, "why": S})]}
def st(t, **more): return O({"type": {"const": t}, "id": {"type": "string", "pattern": f"^{t}[0-9]+$"}, "text": S, "from": A(S), **more}, ("from",) if t in "NE" else ())
STATEMENTS = A({"anyOf": [st("N", sources=A(SOURCE)), st("E", sources=A(SOURCE)), st("FR"), st("NFR"), st("K", see=SEE), st("X", why=S)]})
def outer(statements, fields): return O({"outcome": {"enum": ["done", "handed-back"]}, "reason": S, "statements": statements, "fields": fields, "question": {"type": ["object", "null"]}})
OP = {"anyOf": [O({"id": S, "do": {"const": "add"}, "family": {"enum": ["domain", "architecture", "operational"]}, "type": {"enum": ["Fact", "Decision", "Rule", "Reference"]}, "title": S, "description": S, "text": S, "sources": A(SOURCE), "keep": B}),
                O({"id": S, "do": {"const": "correct"}, "item": S, "text": S, "sources": A(SOURCE), "why": S}), O({"id": S, "do": {"const": "remove"}, "item": S, "why": S})]}
FULL = {"needs": outer(STATEMENTS, O({"run_form": {"enum": ["full", "light"]}, "files": A(S), "advice_kept": A(S), "advice_left": A(S), "not_light": A(S)})),
        "retrospective": outer(A({"type": "object"}), O({"operations": A(OP), "reported": A(S), "still_true": A(S), "advice": A(S), "other_needs": A(O({"title": S, "text": S})), "rules": A(S), "decisions": A(S)}))}
OPEN = {"type": "object", "additionalProperties": False, "required": ["outcome", "reason", "statements", "fields", "question"], "properties": {"outcome": S, "reason": S, "statements": A({"type": "object"}), "fields": {"type": "object"}, "question": {"type": ["object", "null"]}}}

COMMON = """\n\nReturn one result with exactly these keys: `outcome` ("done", or "handed-back" with a `reason`; otherwise `reason` is ""), `statements`, `fields`, `question` (null). No other key anywhere than those named here.
A source is {"resource": "repo:<path>" | "command:<command>" | "human:need", and as needed "quote", "exit" (number), "output", "in" (folder), "harmless" (true or false)}."""
ASK = {"needs": """You write the needs of a run alone. The need, as given: "let users export their invoices as CSV, and it must stay quick with 10000 invoices". Look at the project; change nothing. Write what must be true at the end and how it will be checked.""" + COMMON + """
`statements`: each has `type`, `id` (the type and a number: K1) and `text`; all but N and E have `from`, a list of ids. N (a piece of the need) and E (a fact): also `sources`. FR (what the software must do), NFR (how well): nothing more. X (what will not be done): also `why`. K (a check): also `see`, one object among {"test": "<name of a test>"}, {"command", "in", "expects": {"exit": number, "output"}, "harmless", and "lasts": true if long}, {"read": "<what>", "why": "<why no command can say it>"}.
`fields`: `run_form` ("full" or "light"), `files` (list of paths), `advice_kept`, `advice_left`, `not_light` (lists of texts, possibly empty).""",
       "retrospective": """You write the retrospective of a run that added a cache on Redis to this project. Look at the project and its knowledge in docs/knowledge; change nothing. What an agent would go wrong without must be added, what became false corrected or removed. The human also said: "invoices are never changed once sent".""" + COMMON + """
`statements`: an empty list.
`fields`: `operations`, `reported`, `still_true`, `advice`, `rules`, `decisions` (lists of texts, possibly empty), `other_needs` (list of {"title", "text"}). An operation has `id` (P1, P2...), `do`, and: for "add": `family` (domain, architecture, operational), `type` (Fact, Decision, Rule, Reference), `title`, `description`, `text`, `sources`, `keep` (true or false); for "correct": `item` (its path without .md, from docs/knowledge), `text`, `sources`, `why`; for "remove": `item`, `why`."""}
FILES = {"package.json": '{ "type": "module", "scripts": { "test": "node --test" } }\n', "src/invoice.js": "export function total(lines) {\n  return lines.reduce((s, l) => s + l.price * l.qty, 0);\n}\n",
         "src/cache.js": "import { createClient } from 'redis';\nexport const cache = createClient({ url: 'redis://localhost:6379' });\n", "test/invoice.test.js": "import test from 'node:test';\nimport { total } from '../src/invoice.js';\ntest('total', () => { total([]); });\n",
         "docs/knowledge/operational/no-service.md": "---\ntype: Fact\ntitle: The project needs no service\n---\nNothing has to be started before the tests.\n", "docs/knowledge/architecture/old-export.md": "---\ntype: Fact\ntitle: The export is in src/old-export.js\n---\nThe XML export is in `src/old-export.js`.\n"}


def errors(activity, out):
    if out is None: return ["no result"]
    return [f"{'/'.join(str(p) if not isinstance(p, int) else '*' for p in e.path)}: {e.validator}" for e in V(FULL[activity]).iter_errors(out)]


def one(activity, model, imposed):
    with tempfile.TemporaryDirectory() as d:
        for p, t in FILES.items(): os.makedirs(os.path.dirname(f"{d}/{p}") or d, exist_ok=True); open(f"{d}/{p}", "w").write(t)
        subprocess.run("git init -q && git add -A && git -c user.name=t -c user.email=t@t commit -qm a", shell=True, cwd=d)
        r = launch(d, ASK[activity], "--tools", "Read,Grep,Glob", "--disable-slash-commands", model=model, form=json.dumps(FULL[activity] if imposed else OPEN))
        e = errors(activity, r["out"]); fixed = None
        if e:
            again = launch(d, ASK[activity] + "\n\nYour earlier result:\n" + json.dumps(r["out"]) + "\n\nIts form is wrong, return it corrected. Errors:\n" + "\n".join(e), "--tools", "Read,Grep,Glob", "--disable-slash-commands", model=model, form=json.dumps(OPEN))
            fixed = not errors(activity, again["out"])
        return e, fixed, r["requests"], r["total"], r["first"]


if __name__ == "__main__":
    with ThreadPoolExecutor(24) as ex:
        jobs = [((a, m, i), [ex.submit(one, a, m, i) for _ in range(3)]) for a in ASK for m in ("sonnet", "haiku") for i in (False, True)]
        for (a, m, i), fs in jobs:
            for f in fs:
                e, fixed, n, total, first = f.result()
                print(f"{a:14} {m:7} {'imposed' if i else 'in the brief':13} {'right' if not e else 'WRONG'} requests {n:2} tokens {total:7} first {sum(first or (0,)):6} {sorted(set(e))[:4]} {'' if fixed is None else 'corrected' if fixed else 'STILL WRONG'}", flush=True)
