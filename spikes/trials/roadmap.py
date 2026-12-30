"""Trial tool: does the roadmap give one version, or parked, and one only, to each requirement, and one or more to each story?"""
import glob, re, sys
from pathlib import Path
root = Path(__file__).resolve().parents[2] / "docs"
order = []
for f in sorted(glob.glob(str(root / "spec/spec-0[1-8]*.md"))):
    order += re.findall(r"^\| ([A-Z]{2}-[0-9A-Z]+) \|", Path(f).read_text(), re.M)
text = (root / "roadmap.md").read_text()
part = text[text.index("## 6."):]
bad, given = [], {}
for version, cell in re.findall(r"^\| ([01]\.\d|Parked) \| (.+) \|$", part, re.M):
    for a, b in re.findall(r"([A-Z]{2}-[0-9A-Z]+)(?: to ([A-Z]{2}-[0-9A-Z]+))?", cell):
        if a not in order or (b and b not in order): bad.append(f"unknown: {a} {b}"); continue
        ids = [a]
        if b:  # by number, not by place in the file
            p, x, y = a[:3], a[3:], b[3:]
            ids = [i for i in order if i[:3] == p and len(i) == len(a) and x <= i[3:] <= y and i[3:-1] == x[:-1]] if x[:-1] == y[:-1] else bad.append(f"range across tens: {a} {b}") or []
        for i in ids:
            if i in given: bad.append(f"twice: {i}")
            given[i] = version
head = text[:text.index("## 2.")]
for s in re.findall(r"^\| (SC-\d+) \|", (root / "spec/spec-09-scenarios.md").read_text(), re.M):
    if s not in head: bad.append(f"story without a version: {s}")
later = {i for f in glob.glob(str(root / "spec/*.md")) for i in re.findall(r"^\| ([A-Z]{2}-[0-9A-Z]+) \| [A-Z, ]+ \| \*\*\[later\]", Path(f).read_text(), re.M)}
if later != {i for i, v in given.items() if v == "1.1"}: bad.append(f"[later] and 1.1 differ: {later}")
print(len(order), "requirements;", {v: list(given.values()).count(v) for v in sorted(set(given.values()))}, "0.1:", len(order) - len(given))
print("\n".join(bad) or "all agree"); sys.exit(bool(bad))
