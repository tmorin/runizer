#!/usr/bin/env python3
"""Checks the guides of docs/spec/guides against spec-05 (GD-01 to GD-03): every activity has one, each has its parts and holds on a page."""
import glob, os, re, sys
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../docs/spec/"); bad = []
spec = open(root + "spec-05-agents.md").read(); readme = open(root + "guides/README.md").read()
part = lambda a, b: spec[spec.index(a):spec.index(b)]
acts = set(re.findall(r"^\| `([a-z-]+)` \|", part("## 2. The authors", "## 4. The diagnosis"), re.M)) | {"diagnosis"}
table = readme[readme.index("## 1. The guides"):readme.index("## 2. Template")]
bad += [f"{a}: no guide" for a in sorted(acts) if f"`{a}`" not in table]
files = {os.path.basename(f)[:-3] for f in glob.glob(root + "guides/[0-9][0-9]-*.md")}; linked = set(re.findall(r"\]\(([0-9a-z-]+)\.md\)", table))
bad += [f"{f}: in one place only" for f in sorted(files ^ linked)]
JUDGE = {"11-verification", "15-request"}
for f in sorted(files):
    t = open(f"{root}guides/{f}.md").read(); n = len(t.splitlines())
    for h in ["**Question:**", "**Used by:**", "## Template", "## Verify"] + ([] if f in JUDGE else ["## Produce"]):
        if h not in t: bad.append(f"{f}: no {h}")
    if n > 60: bad.append(f"{f}: {n} lines")
    if re.search(r"claude|opencode", t, re.I): bad.append(f"{f}: names a harness")
print(f"{len(acts)} activities, {len(files)} guides"); print("\n".join(bad) or "all agree"); sys.exit(bool(bad))
