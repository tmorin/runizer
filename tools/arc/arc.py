#!/usr/bin/env python3
"""Check Runnizer's `arc` register and generate its views.

    python3 tools/arc/arc.py check [--strict]   # exit 0 when there is no error (--strict: no warning either)
    python3 tools/arc/arc.py views [--check]    # regenerate docs/arc/views/ (--check: exit 1 when a view is stale)

Sources: docs/arc/model.yaml (elements, relations), docs/arc/principles.md (PR-nn) and docs/arc/requirements.md
(REQ-nnn; its third column, a principle, goal or outcome id, yields `REQ realization <id>` relations). Dependency: PyYAML.

Known limits:
- direct-relationship legality is checked only against general rules (influence, access, assignment, realization
  towards motivation elements, specialization, triggering, flow, serving, composition and aggregation between equal
  types or from a composite); other combinations are counted as "not covered" and must be justified where relied on;
- `derived` is only checked to be a boolean: derived chains are checked with the ArchiMate derivation rules by hand;
- the agnosticism rule (PR-16) is conservative: any path, within the core domains, from a harness-specific element
  to a core element that does not go through an adapter is rejected, which also covers derived relations.

"""
import argparse
import re
import sys
from collections import defaultdict, deque
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
ARC = ROOT / "docs" / "arc"
VIEWS_DIR = ARC / "views"

# ArchiMate 4 type -> (type code, domains allowed as id prefix, aspect)
COMMON = {"BUS", "APP", "TEC", "COM"}
TYPES = {
    "stakeholder": ("STK", {"MOT"}, "motivation"), "driver": ("DRV", {"MOT"}, "motivation"),
    "assessment": ("ASM", {"MOT"}, "motivation"), "goal": ("GOL", {"MOT"}, "motivation"),
    "outcome": ("OUT", {"MOT"}, "motivation"), "principle": ("PRI", {"MOT"}, "motivation"),
    "requirement": ("REQ", {"MOT"}, "motivation"), "meaning": ("MEA", {"MOT"}, "motivation"),
    "value": ("VAL", {"MOT"}, "motivation"),
    "resource": ("RES", {"STR"}, "resource"), "capability": ("CAP", {"STR"}, "behavior"),
    "value stream": ("VST", {"STR"}, "behavior"), "course of action": ("COA", {"STR"}, "behavior"),
    "role": ("ROL", COMMON, "active"), "collaboration": ("COL", COMMON, "active"), "path": ("PTH", COMMON, "active"),
    "service": ("SRV", COMMON, "behavior"), "process": ("PRC", COMMON, "behavior"),
    "function": ("FCT", COMMON, "behavior"), "event": ("EVT", COMMON | {"IMP"}, "behavior"),
    "grouping": ("GRP", COMMON, "composite"), "location": ("LOC", {"COM"}, "composite"),
    "business actor": ("ACT", {"BUS"}, "active"), "business interface": ("BIF", {"BUS"}, "active"),
    "business object": ("BOB", {"BUS"}, "passive"), "product": ("PRD", {"BUS"}, "composite"),
    "application component": ("CMP", {"APP"}, "active"), "application interface": ("AIF", {"APP"}, "active"),
    "data object": ("DOB", {"APP"}, "passive"),
    "node": ("NOD", {"TEC"}, "active"), "technology interface": ("TIF", {"TEC"}, "active"),
    "device": ("DEV", {"TEC"}, "active"), "system software": ("SSW", {"TEC"}, "active"),
    "equipment": ("EQP", {"TEC"}, "active"), "facility": ("FAC", {"TEC"}, "active"),
    "communication network": ("CNW", {"TEC"}, "active"), "distribution network": ("DNW", {"TEC"}, "active"),
    "artifact": ("ART", {"TEC"}, "passive"), "material": ("MAT", {"TEC"}, "passive"),
    "work package": ("WPK", {"IMP"}, "behavior"), "deliverable": ("DLV", {"IMP"}, "passive"),
    "plateau": ("PLT", {"IMP"}, "composite"),
}
# realization towards motivation: which motivation element may realize which; other elements realize only these
REALIZABLE_MOTIVATION = {"goal", "outcome", "principle", "requirement"}
REALIZES_MOTIVATION = {"outcome": {"goal", "outcome"}, "principle": {"goal", "outcome", "principle"},
                       "requirement": {"goal", "outcome", "principle", "requirement"}}
RELATIONS = {"composition", "aggregation", "assignment", "realization", "serving", "access", "influence",
             "association", "triggering", "flow", "specialization"}
ID_RE = re.compile(r"^([A-Z]{3})-([A-Z]{3})-(\d{2,3})$")


def table_rows(path, prefix):
    """Rows of a markdown table whose first cell is `prefix` followed by digits."""
    rows = []
    if not path.exists():
        return rows
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.lstrip().startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if cells and re.match(rf"^{prefix}\d+$", cells[0]):
            rows.append(cells)
    return rows


IMPORTED_ID = {"principle": re.compile(r"^PR-\d{2}$"), "requirement": re.compile(r"^REQ-\d{3}$")}


def load(arc_dir=None):
    """Return (elements by id, relations, load errors) read from `arc_dir` (default docs/arc)."""
    arc_dir = Path(arc_dir) if arc_dir else ARC
    model = yaml.safe_load((arc_dir / "model.yaml").read_text(encoding="utf-8"))
    elements, rels, errors = {}, [], []

    def add(e):
        if e["id"] in elements:
            errors.append(f"duplicate id: {e['id']} ({elements[e['id']]['origin']} and {e['origin']})")
            return
        if e["type"] in IMPORTED_ID and not IMPORTED_ID[e["type"]].match(e["id"]):
            errors.append(f"{e['id']}: malformed {e['type']} id")
        elements[e["id"]] = e

    for e in model.get("elements") or []:
        add(dict(e, origin="model.yaml"))
    for cells in table_rows(arc_dir / "principles.md", "PR-"):
        add({"id": cells[0], "type": "principle", "name": cells[1], "origin": "principles.md"})
    for cells in table_rows(arc_dir / "requirements.md", "REQ-"):
        add({"id": cells[0], "type": "requirement", "name": cells[1], "origin": "requirements.md"})
        for pr in re.findall(r"PR-\d+|MOT-(?:GOL|OUT)-\d+", cells[2] if len(cells) > 2 else ""):
            rels.append({"source": cells[0], "type": "realization", "target": pr, "origin": "requirements.md"})
    for r in model.get("relations") or []:
        rels.append(dict(r, origin="model.yaml"))
    return elements, rels, errors


def aspect(el):
    return TYPES[el["type"]][2]


def legality(s, t, rtype):
    """Return (reason, covered): reason is None when allowed; covered says whether a general rule applied."""
    a, b = aspect(s), aspect(t)
    if rtype == "association":
        return None, True
    if rtype == "specialization":
        return (None if s["type"] == t["type"] else "specialization links two elements of the same type"), True
    if rtype == "influence":
        return (None if b == "motivation" else "influence always targets a motivation element"), True
    if rtype == "access":
        ok = b == "passive" and a in {"behavior", "active"}
        return (None if ok else "access goes from behavior or active structure to passive structure"), True
    if rtype == "assignment":
        ok = (a, b) in {("active", "behavior"), ("behavior", "passive"), ("active", "passive"), ("active", "active"),
                        ("resource", "behavior")}
        return (None if ok else f"assignment {a} -> {b} is not allowed"), True
    if rtype == "realization" and b == "motivation":
        allowed = REALIZES_MOTIVATION.get(s["type"]) if a == "motivation" else REALIZABLE_MOTIVATION
        if t["type"] in (allowed or set()):
            return None, True
        return f"{s['type']} cannot realize {t['type']}", True
    if a == "motivation" and b != "motivation":
        return f"a motivation element cannot be the source of {rtype} towards a non-motivation element", True
    if rtype in {"triggering", "flow"}:
        ok = a in {"behavior", "active"} and b in {"behavior", "active"}
        return (None if ok else f"{rtype} links behavior or active structure elements"), True
    if rtype == "serving" and a in {"passive", "motivation"}:
        return "a passive or motivation element does not serve", True
    if rtype in {"composition", "aggregation"} and (s["type"] == t["type"] or a == "composite"):
        return None, True
    return None, False


def check(strict, arc_dir=None):
    el, rels, errors = load(arc_dir)
    warns, not_covered = [], 0
    for i, e in el.items():
        if e.get("type") not in TYPES:
            errors.append(f"{i}: unknown type '{e.get('type')}'")
            continue
        if e["origin"] != "model.yaml":
            continue
        m = ID_RE.match(i)
        code, doms, _ = TYPES[e["type"]]
        if not m or m.group(2) != code or m.group(1) not in doms:
            errors.append(f"{i}: expected id <{'|'.join(sorted(doms))}>-{code}-nn for type {e['type']}")
        if e.get("state", "both") not in {"baseline", "target", "both"}:
            errors.append(f"{i}: unknown state '{e.get('state')}'")
        if e.get("arc_role") not in {None, "core", "adapter"}:
            errors.append(f"{i}: unknown arc_role '{e.get('arc_role')}'")
    valid = {i for i in el if el[i].get("type") in TYPES}

    out, inc = defaultdict(list), defaultdict(list)
    for r in rels:
        s, t, k = r.get("source"), r.get("target"), r.get("type")
        where = f"{s} -{k}-> {t} ({r['origin']})"
        if k not in RELATIONS:
            errors.append(f"unknown relation type: {where}")
            continue
        if s not in el or t not in el:
            errors.append(f"relation to a missing element: {where}")
            continue
        if not isinstance(r.get("derived", False), bool):
            errors.append(f"derived must be true or false: {where}")
        if s not in valid or t not in valid:
            continue
        reason, covered = legality(el[s], el[t], k)
        if reason:
            errors.append(f"illegal relation: {where}: {reason}")
        not_covered += 0 if covered else 1
        out[s].append((k, t))
        inc[t].append((k, s))

    def has(i, rtype, types, direction="out"):
        pool = out[i] if direction == "out" else inc[i]
        return any(k == rtype and el[o]["type"] in types for k, o in pool)

    def associated(i, types):
        return has(i, "association", types) or has(i, "association", types, "in")

    motivation_only = {"goal", "outcome", "principle", "requirement"}
    for i in sorted(valid):
        ty = el[i]["type"]
        if ty == "requirement":
            if not has(i, "realization", {"principle", "goal", "outcome"}):
                warns.append(f"{i}: requirement linked to no principle, goal or outcome")
            continue
        if not out[i] and not inc[i]:
            errors.append(f"{i}: orphan element (no relation)")
            continue
        if ty == "stakeholder" and not associated(i, {"driver"}):
            errors.append(f"{i}: stakeholder with no concern (association to a driver)")
        if ty == "driver" and not associated(i, {"stakeholder"}):
            warns.append(f"{i}: driver held by no stakeholder")
        if ty == "goal" and not has(i, "realization", {"outcome", "principle", "requirement"}, "in"):
            errors.append(f"{i}: goal realized by no outcome, principle or requirement")
        if ty == "goal" and not has(i, "influence", {"assessment", "driver"}, "in"):
            warns.append(f"{i}: goal motivated by no driver or assessment")
        if ty == "outcome" and not has(i, "realization", {"goal"}):
            errors.append(f"{i}: outcome realizing no goal")
        if ty == "outcome" and not any(k == "realization" and el[o]["type"] not in motivation_only for k, o in inc[i]):
            warns.append(f"{i}: outcome realized by no capability, course of action or core element")
        if ty == "principle" and not has(i, "realization", {"goal", "outcome"}):
            errors.append(f"{i}: principle realizing no goal")
        if ty == "capability" and not (has(i, "realization", {"outcome", "goal", "requirement"})
                                       or has(i, "serving", {"value stream"})):
            errors.append(f"{i}: capability realizing nothing and serving no value stream")

    errors += agnosticism(el, rels, valid)

    print(f"arc: {len(valid)} elements, {len(rels)} relations, "
          f"{not_covered} relation(s) not covered by the general rules")
    for e in errors:
        print(f"ERROR    {e}")
    for w in warns:
        print(f"warning  {w}")
    print(f"{len(errors)} error(s), {len(warns)} warning(s)")
    return 1 if errors or (strict and warns) else 0


def agnosticism(el, rels, valid):
    """PR-16: no path from a harness-specific element to a core element that avoids every adapter.

    An adapter may itself carry `harness` (it is specific to one harness): it is never a start point and paths stop at it.
    """
    def domain(i):
        m = ID_RE.match(i)
        return m.group(1) if m else None

    adj = defaultdict(set)
    for r in rels:
        s, t = r.get("source"), r.get("target")
        if s in valid and t in valid and domain(s) in COMMON and domain(t) in COMMON:
            adj[s].add(t)
            adj[t].add(s)
    errors = []
    starts = sorted(i for i in valid if el[i].get("harness") and el[i].get("arc_role") != "adapter")
    for h in starts:
        seen, queue = {h}, deque([[h]])
        while queue:
            path = queue.popleft()
            for m in sorted(adj[path[-1]] - seen):
                seen.add(m)
                if el[m].get("arc_role") == "core":
                    errors.append(f"PR-16: {el[h]['harness']} reaches the core without an adapter: "
                                  f"{' - '.join(path + [m])}")
                elif el[m].get("arc_role") != "adapter":
                    queue.append(path + [m])
    return errors


# ---------- views ----------
VIEWS = [
    ("stakeholders", "Stakeholder", "Stakeholders, drivers, assessments, goals and outcomes",
     {"stakeholder", "driver", "assessment", "goal", "outcome"}),
    ("goal-realization", "Goal Realization", "Goals, outcomes and principles", {"goal", "outcome", "principle"}),
    ("strategy", "Strategy / Capability Map", "Course of action, capabilities, resources and outcomes",
     {"course of action", "capability", "resource", "outcome"}),
    ("value-stream", "Value Stream", "Value stream stages and the capabilities serving them",
     {"value stream", "capability"}),
]
EDGE = {"realization": "-.->|realizes|", "serving": "-->|serves|", "influence": "-.->|influences{sign}|",
        "association": "---", "composition": "-->|composes|", "aggregation": "-->|aggregates|",
        "assignment": "-->|assigned to|", "triggering": "-->|triggers|", "flow": "-.->|flows to|",
        "access": "-.->|accesses|", "specialization": "-->|specializes|"}
FILL = {"stakeholder": "#e8d5f2", "driver": "#e8d5f2", "assessment": "#e8d5f2", "goal": "#d9c2ec",
        "outcome": "#d9c2ec", "principle": "#cdb4e6", "course of action": "#f6e2b3", "capability": "#f6e2b3",
        "resource": "#f6e2b3", "value stream": "#f6e2b3"}


def node_id(i):
    return i.replace("-", "_")


def css(t):
    return t.replace(" ", "_")


def render(view, el, rels):
    slug, viewpoint, title, types = view
    keep = {i for i, e in el.items() if e.get("type") in types}
    lines = [f"# View: {title}", "",
             f"> ArchiMate viewpoint: {viewpoint}. **Generated** by `python3 tools/arc/arc.py views` "
             "from `docs/arc/`: do not edit.", "", "```mermaid", "flowchart LR"]
    for i in sorted(keep):
        name = str(el[i]["name"]).replace('"', "'")
        name = name if len(name) <= 60 else name[:57] + "..."
        lines.append(f'  {node_id(i)}["{i}<br/>{name}"]:::{css(el[i]["type"])}')
    for r in rels:
        if r.get("source") in keep and r.get("target") in keep:
            arrow = EDGE[r["type"]].format(sign=(" " + r["sign"]) if r.get("sign") else "")
            lines.append(f"  {node_id(r['source'])} {arrow} {node_id(r['target'])}")
    for t in sorted({el[i]["type"] for i in keep}):
        lines.append(f"  classDef {css(t)} fill:{FILL.get(t, '#eeeeee')},stroke:#555")
    lines += ["```", ""]
    return "\n".join(lines)


def views(check_only):
    el, rels, _ = load()
    stale = []
    VIEWS_DIR.mkdir(parents=True, exist_ok=True)
    for v in VIEWS:
        text = render(v, el, rels)
        path = VIEWS_DIR / f"{v[0]}.md"
        if not path.exists() or path.read_text(encoding="utf-8") != text:
            stale.append(path.name)
            if not check_only:
                path.write_text(text, encoding="utf-8")
    if check_only:
        print("views up to date" if not stale else f"stale views: {', '.join(stale)}")
        return 1 if stale else 0
    print(f"views written: {', '.join(stale) or 'none (already up to date)'}")
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("check").add_argument("--strict", action="store_true")
    sub.add_parser("views").add_argument("--check", action="store_true")
    args = parser.parse_args()
    sys.exit(check(args.strict) if args.cmd == "check" else views(args.check))


if __name__ == "__main__":
    main()
