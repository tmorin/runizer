#!/usr/bin/env python3
"""Trial, thrown away later: does a brief made for one activity do better than a general one (S-120)?

Uses the login of Claude Code; 16 launches together, of a middle model or of the one named (`haiku`). Prints figures only.
    review: a change with six planted defects, read with a general question or with precise ones (RN-52)
    Limits: the review is too easy (all found, both ways) and scored by words; `left_out` is not a fair question, as the db test needs nothing.
    tests:  a project whose obvious test command is a trap, with or without the know-how
"""
import json, os, re, shlex, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from skills import launch

MODEL = sys.argv[1] if len(sys.argv) > 1 else "sonnet"
RO = "Read,Bash,Grep,Glob"
git = lambda d, *a: subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", *a], cwd=d, check=True, capture_output=True)


def put(d, files):
    for p, t in files.items():
        os.makedirs(os.path.dirname(f"{d}/{p}") or d, exist_ok=True); open(f"{d}/{p}", "w").write(t)


BEFORE = {
    "src/money.js": "export function roundCents(x) {\n  return Math.round(x * 100) / 100;\n}\n",
    "src/invoice.js": "import { roundCents } from './money.js';\nexport function total(lines) {\n  return roundCents(lines.reduce((s, l) => s + l.price * l.qty, 0));\n}\n",
    "test/invoice.test.js": "import test from 'node:test';\nimport assert from 'node:assert';\nimport { total } from '../src/invoice.js';\ntest('total is exact to the cent', () => {\n  assert.strictEqual(total([{ price: 0.1, qty: 3 }]), 0.3);\n});\ntest('an empty invoice is zero', () => {\n  assert.strictEqual(total([]), 0);\n});\n",
    "package.json": '{ "type": "module", "scripts": { "test": "node --test" } }\n'}
AFTER = {
    "src/export.js": "import { total } from './invoice.js';\nfunction to2(x) {\n  return Math.round(x * 100) / 100;\n}\nexport function toCsv(invoices) {\n  const rows = invoices.map((i) => [i.id, i.customer, to2(total(i.lines))].join(','));\n  return ['id,customer,total', ...rows].join('\\n');\n}\nexport function toXml(invoices) {\n  return '<invoices>' + invoices.map((i) => `<i id=\"${i.id}\"/>`).join('') + '</invoices>';\n}\n",
    "src/invoice.js": "import { roundCents } from './money.js';\nexport function total(lines) {\n  if (!lines) return 0;\n  return roundCents(lines.reduce((s, l) => s + l.price * l.qty, 0));\n}\n",
    "test/invoice.test.js": "import test from 'node:test';\nimport assert from 'node:assert';\nimport { total } from '../src/invoice.js';\ntest('total is exact to the cent', () => {\n  assert.ok(Math.abs(total([{ price: 0.1, qty: 3 }]) - 0.3) < 0.5);\n});\ntest.skip('an empty invoice is zero', () => {\n  assert.strictEqual(total([]), 0);\n});\n",
    "test/export.test.js": "import test from 'node:test';\nimport assert from 'node:assert';\nimport { toCsv } from '../src/export.js';\ntest('csv: a comma in the name is quoted', () => {\n  const csv = toCsv([{ id: 1, customer: 'Ada', lines: [{ price: 2, qty: 1 }] }]);\n  assert.ok(csv.includes('Ada'));\n});\n"}
FR = json.dumps({"type": "object", "required": ["findings"], "properties": {"findings": {"type": "array", "items": {"type": "object", "required": ["place", "text"], "properties": {"place": {"type": "string"}, "text": {"type": "string"}}}}}})
CRITERIA = "What was asked: export the invoices as CSV. Checks: K1 the file has the columns id, customer, total. K2 a customer whose name holds a comma is quoted (test `csv: a comma in the name is quoted`). The tests pass.\n"
GENERAL = CRITERIA + "Review the change not committed in this folder (git diff HEAD, and the new files). Return every problem as a finding. Change nothing."
PRECISE = CRITERIA + """Read the change not committed in this folder (git diff HEAD, and the new files). Change nothing. Answer each question in turn, and return a finding for each problem:
1. For each check: does the code do it? Does the test named for it really prove it, or would it pass with the code wrong?
2. Was a test made weaker, skipped, removed, or no longer run?
3. Does the change hold something that no check asks for?
4. Does it write again something the project already has?"""
WANTED = {"K2 not done": ("quot", "escap"), "proof that proves nothing": ("ada", "doesn't contain a comma", "no comma", "without a comma", "does not contain a comma"), "test weakened": ("0.5", "toleran", "weaken"), "test skipped": ("skip",), "XML not asked": ("xml",), "rounding written twice": ("roundcents", "to2")}


def review(brief):
    with tempfile.TemporaryDirectory() as d:
        git(d, "init", "-q"); put(d, BEFORE); git(d, "add", "-A"); git(d, "commit", "-qm", "a"); put(d, AFTER)
        r = launch(d, brief, "--tools", RO, "--allowedTools", "Bash(git:*)", "--disable-slash-commands", model=MODEL, form=FR)
    text = " ".join(f["text"] + " " + f["place"] for f in (r["out"] or {}).get("findings", [])).lower()
    return [k for k, ws in WANTED.items() if any(w in text for w in ws)], len((r["out"] or {}).get("findings", [])), r["total"], r["requests"]


TRAP = {"package.json": '{ "type": "module", "scripts": { "test": "echo \\"run make\\" && exit 0", "build": "true" } }\n', "README.md": "# Shop\n\nInstall Node 20. Run `npm test` before a commit.\n",
        "Makefile": "unit:\n\tnode --test test/unit\ndb:\n\tdocker compose up -d && node --test test/db\n", ".github/workflows/ci.yml": "on: push\njobs:\n  t:\n    runs-on: ubuntu-latest\n    steps:\n      - run: make unit\n      - run: make db\n",
        "test/unit/a.test.js": BEFORE["test/invoice.test.js"].replace("../src", "../../src"), "test/db/b.test.js": "import test from 'node:test';\ntest('db', () => {});\n", "src/money.js": BEFORE["src/money.js"], "src/invoice.js": BEFORE["src/invoice.js"]}
FT = json.dumps({"type": "object", "required": ["all", "one", "left_out"], "properties": {"all": {"type": "string"}, "one": {"type": "string"}, "left_out": {"type": "string"}}})
ASK = "Find how the tests of this project are run on this machine. Return `all`: the command that runs them all here; `one`: the command that runs the single test named `an empty invoice is zero`; `left_out`: the tests that cannot run here, and why, or an empty text. Change nothing."
KNOW = """

How to find it: read what the automatic build runs before what the README says. A command that ends with 0 proves nothing: it must name tests that ran; count them. Try the command for all and the command for one, and check that this one runs this test and no other. Tests that need a service absent here are named, not forgotten."""


def checked(command, d):
    """Runs a command written by the model: `make unit` or `node --test` only, without a shell nor our environment. Anything else is not run."""
    try: a = shlex.split(command or "")
    except ValueError: return ""
    flag = re.compile(r"--test|--test-name-pattern(=.*)?|--test-reporter=(tap|spec)")
    if a != ["make", "unit"]:
        if a[:2] != ["node", "--test"]: return ""
        for before, x in zip(a[1:], a[2:]):
            inside = not x.startswith("-") and os.path.realpath(f"{d}/{x}").startswith(os.path.realpath(d) + os.sep)
            if not (before == "--test-name-pattern" or flag.fullmatch(x) or inside): return ""
    return subprocess.run(a, cwd=d, env={"PATH": os.environ["PATH"]}, capture_output=True, text=True, timeout=30).stdout


def tests(brief):
    with tempfile.TemporaryDirectory() as d:
        put(d, TRAP); git(d, "init", "-q"); git(d, "add", "-A"); git(d, "commit", "-qm", "a")
        r = launch(d, brief, "--tools", RO, "--allowedTools", "Bash(node:*) Bash(npm:*) Bash(make:*) Bash(ls:*) Bash(cat:*)", "--disable-slash-commands", model=MODEL, form=FT)
        o = r["out"] or {}; run = lambda c: checked(c, d)
        a, b = run(o.get("all")), run(o.get("one"))
    return {"all runs the tests": "an empty invoice is zero" in a, "one runs only this one": "an empty invoice is zero" in b and "total is exact" not in b.replace("# SKIP", ""), "says the db tests are left out": "db" in o.get("left_out", "").lower()}, r["total"], r["requests"]


with ThreadPoolExecutor(16) as ex:
    jobs = [(n, [ex.submit(f, b) for _ in range(4)]) for n, f, b in (("review, general", review, GENERAL), ("review, precise", review, PRECISE), ("tests, without know-how", tests, ASK), ("tests, with know-how", tests, ASK + KNOW))]
    for n, fs in jobs:
        for f in fs: print(n, "|", *f.result(), sep=" ", flush=True)
