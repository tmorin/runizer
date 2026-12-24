#!/usr/bin/env python3
"""Trial, thrown away later: do the examples of spec-06-formats.md hold together? No token.

Every block is read; keys, kinds and values are looked for in the tables of the page and of the other specifications.
    python3 spikes/trials/forms.py     (needs PyYAML)
"""
import json, os, re, sys
import yaml

here = os.path.join(os.path.dirname(__file__), "../../docs/spec/")
page = open(here + "spec-06-formats.md").read()
later = open(here + "../later.md").read()
others = later + "".join(open(here + f).read() for f in sorted(os.listdir(here)) if f.endswith(".md") and f != "spec-06-formats.md")
wrong = []
def need(ok, text): ok or wrong.append(text)

blocks = re.findall(r"^```(\w+)\n(.*?)^```", page, re.S | re.M)
read = []
for lang, text in blocks:
    try: read.append((lang, [json.loads(l) for l in text.splitlines()] if lang == "jsonl" else json.loads(text) if lang == "json" else yaml.safe_load(text) if lang == "yaml" else text))
    except Exception as e: wrong.append(f"{lang}: {e}")
section = lambda n: re.search(rf"^## {n}\. .*?(?=^## |\Z)", page, re.S | re.M).group(0)
words = lambda s: set(re.findall(r"`([\w.<>-]+)`", s))

# every kind of line and every key used is in a table of its section
measures, journal = [b for l, b in read if l == "jsonl"]
kinds = {k for row in re.findall(r"^\| (`.*?) \|", section(9), re.M) for k in re.findall(r"`([a-z-]+)`", row)}
for l in journal: need(l["kind"] in kinds, f"journal: kind {l['kind']} is in no table")
need([l["n"] for l in journal if "n" in l] == list(range(1, 1 + sum("n" in l for l in journal))), "journal: numbers with a hole")
need(all("token" in l and "worker" in l for l in journal if "n" not in l), "journal: a line without number has no token")
activities = set(re.findall(r"^\| `([\w-]+)` \|", open(here + "spec-05-agents.md").read().split("## 4. ")[0], re.M)) | {"diagnosis", "tests", "check", "prepare", "action"}
for l in measures + journal:
    if "activity" in l: need(l["activity"] in activities, f"activity {l['activity']}")
# each activity that returns something has its row in section 8
rows = " ".join(re.findall(r"^\| (`.*?) \|", section(8), re.M))
for a in activities - {"tests", "check", "prepare", "action"}:
    need(f"`{a}`" in rows or a.startswith(("review-", "read-")), f"no fields for {a}")
# settings: each key of the example is in the table, and the reverse
def keys(d, at=""):
    for k, v in d.items():
        p = f"{at}.{k}" if at else k
        yield p
        if isinstance(v, dict): yield from keys(v, p)
ops = [b for l, b in read if l == "json" and isinstance(b, list) and "do" in b[0]][0]
asked = set(re.findall(r"^\| `([a-z-]+)` \|", open(here + "spec-04-knowledge.md").read().split("## 4. ")[1].split("## 5. ")[0], re.M))
need({o["do"] for o in ops} == asked, f"operations: {asked ^ {o['do'] for o in ops}}")
for h in (b for l, b in read if l == "markdown"): yaml.safe_load(h.split("---")[1])
settings = [b for l, b in read if l == "yaml"][0]
table = section(2).split("| Key | Values")[1]
for k in keys(settings):
    short = re.sub(r"^repos\.\w+", "", k)
    if k in ("parallel", "repos", "limits", "actions", "models", "models.claude-code") or short in ("", ".test", ".prepare"): continue
    short = re.sub(r"^models\.claude-code\.\w+", "models.<harness>.<size>", short)
    need(f"`{short}`" in table, f"settings: {k} is not in the table")
# statements: each type of spec-01 has its keys
types = set(re.findall(r"^\| \*\*([A-Zr]+)\*\* ", others, re.M))
for t in types: need(re.search(rf"^\|[^|]*`{t}`", section(8), re.M), f"statement {t} has no keys")
# each id cited exists
for i in sorted(set(re.findall(r"\b(?:CG|WV|RN|KN|AG|FM)-[0-9A-Z]{2}\b", page))): need(re.search(rf"^\|(?: 0\.\d \|| 1\.1 \|)? {i} \|", page + others, re.M), f"{i} does not exist")

print(f"{len(blocks)} examples read, {len(kinds)} kinds of line, {len(types)} types of statement, {len(activities)} activities")
print("\n".join(wrong) or "all agree"); sys.exit(bool(wrong))
