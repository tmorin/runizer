#!/usr/bin/env python3
"""Check Runizer's `arc` register and generate its views.

    python3 tools/arc/arc.py check [--strict]   # exit 0 when there is no error (--strict: no warning either)
    python3 tools/arc/arc.py views [--check]    # regenerate docs/arc/views/ (--check: exit 1 when a view is stale)

Sources: docs/arc/model.yaml (elements, relations), docs/arc/principles.md (PR-nn) and docs/arc/requirements.md
(REQ-nnn; its third column, a principle, goal or outcome id, yields `REQ realization <id>` relations). Dependency: PyYAML.

Model keys checked for the business, application and technology layers (step 3):
- `realizes: [REQ-nnn, ...]` on an element: shorthand for realization relations towards requirements;
- `ruled_out: {REQ-nnn: "ADR-nnnn: reason"}` at the top level: a requirement deliberately not carried by the target;
- `bb: ABB | SBB` on every non-baseline element of the core domains (completeness check no.7);
- `replaced_by: <id>` or `eliminated: "<reason>"` on every baseline-only element of the core domains, and optionally
  `changed: "<what>"` on an element present in both states (gap matrix, check no.4);
- traceability (check no.1): every requirement is realized by a non-baseline element whose arc_role is core, adapter
  or test, or is ruled out with a reason citing an existing ADR (or design plan 6a); every application component of
  the core, an adapter or the test infrastructure realizes at least one requirement (services and interfaces are
  carried through the components that realize them);
- `harnesses: [...]` at the top level declares the values of the `harness` key; a harness-specific element cannot be
  core or test;
- boundary (check no.7, PR-20): groupings with `boundary: core | adapters | test` aggregate exactly the live
  application-layer elements with that arc_role; arc_role adapter is also allowed on artifacts (packages); an
  adapter touches a core element only by realizing the core service marked `port: true`;
- data (C1): every access of a live application component declares `access: read | write | readwrite`, and each data
  object has at most one writing component;
- concerns (check no.2): every driver held by a stakeholder is framed by at least one generated view, as declared
  by the top-level `frames: {view slug: [driver ids]}`.

Known limits:
- direct-relationship legality is checked only against general rules (influence, access, assignment, realization
  towards motivation elements, specialization, triggering, flow, serving, composition and aggregation between equal
  types or from a composite); other combinations are counted as "not covered" and must be justified where relied on;
- `derived` is only checked to be a boolean: derived chains are checked with the ArchiMate derivation rules by hand;
- the agnosticism rule (PR-16) follows dependency direction: any path, within the core domains, from a
  harness-specific element to a core element along which the core would depend on the harness, and that does not go
  through an adapter, is rejected; this covers derived relations, which follow the same direction.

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


elements_meta = {}  # side data of the last load(): ruled_out
CORE_DOMAINS = {"BUS", "APP", "TEC", "COM"}
IMPORTED_ID = {"principle": re.compile(r"^PR-\d{2}$"), "requirement": re.compile(r"^REQ-\d{3}$")}


def load(arc_dir=None):
    """Return (elements by id, relations, load errors) read from `arc_dir` (default docs/arc)."""
    arc_dir = Path(arc_dir) if arc_dir else ARC
    model = yaml.safe_load((arc_dir / "model.yaml").read_text(encoding="utf-8"))
    elements, rels, errors = {}, [], []
    elements_meta.clear()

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
    for e in model.get("elements") or []:
        for req in e.get("realizes") or []:
            rels.append({"source": e["id"], "type": "realization", "target": req, "origin": "model.yaml (realizes)"})
    for r in model.get("relations") or []:
        rels.append(dict(r, origin="model.yaml"))
    ruled = model.get("ruled_out") or {}
    for req in ruled:
        if req not in elements:
            errors.append(f"ruled_out names a missing requirement: {req}")
    elements_meta["ruled_out"] = ruled
    frames = model.get("frames") or {}
    slugs = {v["slug"] for v in VIEWS}
    for slug, drivers in frames.items():
        if slug not in slugs:
            errors.append(f"frames names an unknown view: {slug}")
        for d in drivers or []:
            if d not in elements:
                errors.append(f"frames: view {slug} names a missing driver {d}")
    elements_meta["frames"] = frames
    elements_meta["harnesses"] = list(model.get("harnesses") or [])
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
        ok = ok or (rtype == "triggering" and s["type"] == t["type"] == "plateau")  # transition between plateaus
        return (None if ok else f"{rtype} links behavior or active structure elements"), True
    if rtype == "serving" and a in {"passive", "motivation"}:
        return "a passive or motivation element does not serve", True
    if rtype in {"composition", "aggregation"} and (s["type"] == t["type"] or a == "composite"):
        return None, True
    return None, False


def check(strict, arc_dir=None):
    el, rels, errors = load(arc_dir)
    warns, not_covered = [], 0
    harnesses = set(elements_meta.get("harnesses", []))
    adr_dir = (Path(arc_dir) if arc_dir else ARC).parent / "adr"
    adrs = {f.name[:4] for f in adr_dir.glob("[0-9][0-9][0-9][0-9]-*.md")} if adr_dir.is_dir() else set()

    def cites_decision(reason):
        cited = re.findall(r"ADR-(\d{4})", str(reason))
        return (bool(cited) and all(c in adrs for c in cited)) or "design plan 6a" in str(reason)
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
        if e.get("arc_role") not in {None, "core", "adapter", "test"}:
            errors.append(f"{i}: unknown arc_role '{e.get('arc_role')}'")
        if e.get("harness") and e["harness"] not in harnesses:
            errors.append(f"{i}: harness '{e['harness']}' not declared in the top-level `harnesses` list")
        if e.get("harness") and e.get("arc_role") in {"core", "test"}:
            errors.append(f"{i}: a harness-specific element cannot have arc_role {e['arc_role']} (PR-16)")
        if e.get("access") is not None:
            errors.append(f"{i}: `access` is a relation key, not an element key")
        if m and m.group(1) in CORE_DOMAINS:
            state = e.get("state", "both")
            if state != "baseline" and e.get("bb") not in {"ABB", "SBB"}:
                errors.append(f"{i}: target element without bb (ABB or SBB)")
            if state == "baseline" and not (e.get("replaced_by") or e.get("eliminated")):
                errors.append(f"{i}: baseline-only element without replaced_by or eliminated (gap matrix)")
            if e.get("replaced_by") and e["replaced_by"] not in el:
                errors.append(f"{i}: replaced_by names a missing element {e['replaced_by']}")
            elif e.get("replaced_by"):
                r = el[e["replaced_by"]]
                if r.get("state", "both") == "baseline" or not e["replaced_by"].startswith(m.group(1) + "-"):
                    errors.append(f"{i}: replaced_by must name a non-baseline element of the same layer")
            if e.get("eliminated") and not cites_decision(e["eliminated"]):
                errors.append(f"{i}: eliminated reason cites no existing ADR (or design plan 6a)")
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
        if k == "access" and r.get("access") not in {None, "read", "write", "readwrite"}:
            errors.append(f"access must be read, write or readwrite: {where}")
        if k != "access" and "access" in r:
            errors.append(f"the access key belongs only on access relations: {where}")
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

    ruled = elements_meta.get("ruled_out", {})
    for i in sorted(valid):
        ty = el[i]["type"]
        if ty == "requirement" and i not in ruled:
            carriers = [o for k, o in inc[i] if k == "realization" and el[o].get("arc_role") in CARRIERS
                        and el[o].get("state", "both") != "baseline"]
            if not carriers:
                errors.append(f"{i}: requirement realized by no target core, adapter or test element and not ruled out "
                          f"(check no.1)")
        if ty == "requirement" and i in ruled and not cites_decision(ruled[i]):
            errors.append(f"{i}: ruled_out reason cites no existing ADR (or design plan 6a)")
        if ty == "requirement" and i in ruled and any(k == "realization" and aspect(el[o]) != "motivation"
                                                    and el[o].get("state", "both") != "baseline" for k, o in inc[i]):
            errors.append(f"{i}: ruled out yet realized by a target element")
        if ty == "work package" and not has(i, "realization", {"deliverable"}):
            errors.append(f"{i}: work package realizing no deliverable (migration)")
        if ty == "deliverable" and not any(k == "realization" and el[o]["type"] == "work package" for k, o in inc[i]):
            errors.append(f"{i}: deliverable realized by no work package (migration)")
        if ty == "deliverable" and not (has(i, "realization", set(TYPES) - {"work package"})
                                        or associated(i, {"event"})):
            errors.append(f"{i}: deliverable realizing nothing and informing no event (migration)")
        if ty == "application component" and el[i].get("arc_role") in CARRIERS \
                and not has(i, "realization", {"requirement"}):
            errors.append(f"{i}: {el[i]['arc_role']} component realizing no requirement (check no.1)")
    framed = {d for ds in elements_meta.get("frames", {}).values() for d in ds or []}
    for d in sorted(framed & valid):
        if el[d]["type"] != "driver":
            errors.append(f"frames names {d}, which is not a driver")
    for i in sorted(valid):
        if el[i]["type"] == "driver" and associated(i, {"stakeholder"}) and i not in framed:
            errors.append(f"{i}: concern framed by no view (check no.2)")

    errors += agnosticism(el, rels, valid)
    errors += boundary(el, rels, valid)
    errors += single_writer(el, rels, valid)

    print(f"arc: {len(valid)} elements, {len(rels)} relations, "
          f"{not_covered} relation(s) not covered by the general rules")
    for e in errors:
        print(f"ERROR    {e}")
    for w in warns:
        print(f"warning  {w}")
    print(f"{len(errors)} error(s), {len(warns)} warning(s)")
    return 1 if errors or (strict and warns) else 0


# Direction in which a relation makes its target depend on its source (search from a harness towards the core).
# serving, realization, triggering and flow: the target depends on the source; access: the accessor (source) depends
# on what it accesses (target); structural and undirected relations count both ways (conservative).
FORWARD = {"serving", "realization", "triggering", "flow"}
BACKWARD = {"access"}


def agnosticism(el, rels, valid):
    """PR-16: the core never depends on a harness-specific element except through an adapter.

    Search from every harness-specific element of the target (state target or both) along dependency direction:
    a path that reaches a core element without going through an adapter is an error. A core element that serves a
    harness (session-driven mode: the harness is a client of the step protocol) creates no dependency of the core.
    An adapter may itself carry `harness`: it is never a start point and paths stop at it. Baseline-only elements
    are ignored. A relation without a type counts both ways.
    """
    def domain(i):
        m = ID_RE.match(i)
        return m.group(1) if m else None

    live = {i for i in valid if el[i].get("state", "both") != "baseline"}
    adj = defaultdict(set)
    for r in rels:
        s, t, k = r.get("source"), r.get("target"), r.get("type")
        if s in live and t in live and domain(s) in COMMON and domain(t) in COMMON and k != "influence":
            if k in FORWARD:
                adj[s].add(t)
            elif k in BACKWARD:
                adj[t].add(s)
            else:
                adj[s].add(t)
                adj[t].add(s)
    errors = []
    starts = sorted(i for i in live if el[i].get("harness") and el[i].get("arc_role") != "adapter")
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


CARRIERS = {"core", "adapter", "test"}
APP_ROLE_TYPES = {"application component", "service", "application interface"}


def boundary(el, rels, valid):
    """Check no.7 and PR-20: the core/adapter/test boundary is declared once, by groupings, and adapters touch the core
    only by realizing a port.

    - A grouping with `boundary: core | adapters | test` aggregates exactly the live application-layer elements whose
      arc_role is core, adapter or test respectively.
    - arc_role is allowed on application-layer elements, and arc_role adapter also on technology artifacts (packages).
    - Between an adapter and a core element, the only relation allowed is the adapter realizing a core service marked
      `port: true`.
    """
    errors = []
    live = {i for i in valid if el[i].get("state", "both") != "baseline"}
    role_of_boundary = {"core": "core", "adapters": "adapter", "test": "test"}
    members = defaultdict(set)
    for r in rels:
        s, t, k = r.get("source"), r.get("target"), r.get("type")
        if s in live and t in live and k in {"aggregation", "composition"} and el[s]["type"] == "grouping" \
                and el[s].get("boundary"):
            members[el[s]["boundary"]].add(t)
    for g in sorted(live):
        b = el[g].get("boundary")
        if b is None:
            continue
        if el[g]["type"] != "grouping" or b not in role_of_boundary:
            errors.append(f"{g}: boundary must be core, adapters or test, on a grouping")
            continue
        role = role_of_boundary[b]
        declared = {i for i in live if el[i].get("arc_role") == role and el[i]["type"] in APP_ROLE_TYPES
                    and i.startswith("APP-")}
        for i in sorted(declared - members[b]):
            errors.append(f"{i}: arc_role {role} but not aggregated by the {b} grouping {g} (check no.7)")
        for i in sorted(members[b] - declared):
            errors.append(f"{i}: in the {b} grouping {g} but arc_role is not {role} (check no.7)")
    for i in sorted(live):
        role, ty = el[i].get("arc_role"), el[i]["type"]
        app = i.startswith("APP-")
        if role and not (app and ty in APP_ROLE_TYPES) and not (role == "adapter" and ty == "artifact"):
            errors.append(f"{i}: arc_role {role} is not allowed on a {ty}")
    for r in rels:
        s, t, k = r.get("source"), r.get("target"), r.get("type")
        if s not in live or t not in live:
            continue
        roles = (el[s].get("arc_role"), el[t].get("arc_role"))
        if set(roles) == {"adapter", "core"}:
            port = roles == ("adapter", "core") and k == "realization" and el[t].get("port") is True
            if not port:
                errors.append(f"PR-20: {s} -{k}-> {t}: an adapter touches the core only by realizing a core "
                              f"service (the port)")
    return errors


def single_writer(el, rels, valid):
    """C1: every access from a live application component declares read, write or readwrite, and each data object
    has at most one writing component (its source of truth)."""
    errors, writers = [], defaultdict(set)
    for r in rels:
        s, t, k = r.get("source"), r.get("target"), r.get("type")
        if k != "access" or s not in valid or t not in valid:
            continue
        if el[s]["type"] != "application component" or el[s].get("state", "both") == "baseline":
            continue
        if r.get("access") is None:
            errors.append(f"{s} -access-> {t}: an application component's access must declare read, write or "
                          f"readwrite")
        elif r["access"] in {"write", "readwrite"}:
            writers[t].add(s)
    for d in sorted(writers):
        if len(writers[d]) > 1:
            errors.append(f"{d}: written by several components {sorted(writers[d])} (one source of truth)")
    return errors


# ---------- views ----------
ALL_STATES = {"baseline", "target", "both"}
TARGET = {"target", "both"}
# slug, viewpoint, title, element types, optional id domains, states shown; the concerns each view frames are
# declared in model.yaml (`frames: {slug: [driver ids]}`)
VIEWS = [
    {"slug": "stakeholders", "viewpoint": "Stakeholder", "title": "Stakeholders, drivers, assessments, goals and outcomes",
     "types": {"stakeholder", "driver", "assessment", "goal", "outcome"}},
    {"slug": "goal-realization", "viewpoint": "Goal Realization", "title": "Goals, outcomes and principles",
     "types": {"goal", "outcome", "principle"}},
    {"slug": "strategy", "viewpoint": "Strategy / Capability Map",
     "title": "Course of action, capabilities, resources and outcomes",
     "types": {"course of action", "capability", "resource", "outcome"}},
    {"slug": "value-stream", "viewpoint": "Value Stream", "title": "Value stream stages and the capabilities serving them",
     "types": {"value stream", "capability"}},
    {"slug": "process-cooperation", "viewpoint": "Process Cooperation",
     "title": "Target business processes, roles, events and objects",
     "types": {"business actor", "role", "collaboration", "process", "event", "service", "business object"},
     "domains": {"BUS"}, "states": TARGET},
    {"slug": "information-structure", "viewpoint": "Information Structure",
     "title": "Target business objects, data objects and the artifacts realizing them",
     "types": {"business object", "data object", "artifact"}, "states": TARGET},
    {"slug": "application-cooperation", "viewpoint": "Application Cooperation",
     "title": "Target application components, interfaces, services and data",
     "types": {"application component", "application interface", "service", "function", "data object"},
     "domains": {"APP"}, "states": TARGET},
    {"slug": "technology-usage", "viewpoint": "Technology Usage",
     "title": "Target technology serving the application layer",
     "types": {"node", "system software", "technology interface", "service", "artifact", "path",
               "communication network", "application component"},
     "domains": {"TEC", "APP"}, "states": TARGET, "technology_only_app": True},
    {"slug": "layered", "viewpoint": "Layered", "title": "Target services across the business, application and technology layers",
     "types": {"service", "process", "application component", "system software"},
     "domains": {"BUS", "APP", "TEC"}, "states": TARGET},
    {"slug": "migration", "viewpoint": "Migration",
     "title": "Plateaus, work packages (waves), events and deliverables of the migration",
     "types": {"plateau", "work package", "deliverable", "event"}, "domains": {"IMP"}},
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


def view_keep(view, el, rels):
    def dom(i):
        m = ID_RE.match(i)
        return m.group(1) if m else None
    keep = {i for i, e in el.items() if e.get("type") in view["types"]
            and (not view.get("domains") or dom(i) in view["domains"])
            and e.get("state", "both") in view.get("states", ALL_STATES)}
    if view.get("technology_only_app"):  # application components only where the technology layer touches them
        touched = {r["source"] for r in rels if r.get("target") in keep and dom(r["target"]) == "APP"
                   and dom(r.get("source", "")) == "TEC"} | {r["target"] for r in rels if dom(r.get("source", "")) == "TEC"}
        keep = {i for i in keep if dom(i) != "APP" or i in touched}
    return keep


def render(view, el, rels):
    viewpoint, title = view["viewpoint"], view["title"]
    keep = view_keep(view, el, rels)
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


HEADER = "> **Generated** by `python3 tools/arc/arc.py views` from `docs/arc/`: do not edit."
LAYERS = [("BUS", "Business"), ("APP", "Application"), ("TEC", "Technology"), ("COM", "Common")]


def cell(text):
    return str(text).replace("|", "\\|").replace("\n", " ")


def render_gaps(el):
    """TOGAF gap matrix per layer (completeness check no.4)."""
    lines = ["# Gap matrix", "", HEADER, ""]
    for code, layer in LAYERS:
        ids = sorted(i for i in el if i.startswith(code + "-"))
        if not ids:
            continue
        lines += [f"## {layer}", "", "| Baseline element | Type | Gap | Target |", "| --- | --- | --- | --- |"]
        for i in ids:
            e = el[i]
            state = e.get("state", "both")
            if state == "baseline":
                gap = "replaced" if e.get("replaced_by") else "eliminated"
                target = e.get("replaced_by") or cell(e.get("eliminated", ""))
            elif state == "both":
                gap, target = ("changed", cell(e["changed"])) if e.get("changed") else ("kept", i)
            else:
                continue
            lines.append(f"| {i} {cell(e['name'])} | {e['type']} | {gap} | {target} |")
        new = [i for i in ids if el[i].get("state", "both") == "target"]
        lines += ["", f"New in the target ({len(new)}): " + (", ".join(f"{i} {el[i]['name']}" for i in new) or "none"), ""]
    return "\n".join(lines)


def render_trace(el, rels):
    """Requirement traceability (completeness check no.1)."""
    ruled = elements_meta.get("ruled_out", {})
    carriers = defaultdict(list)
    for r in rels:
        t, s = r.get("target"), r.get("source")
        if r.get("type") == "realization" and t in el and s in el and el[t]["type"] == "requirement" \
                and el[s].get("arc_role") in CARRIERS and el[s].get("state", "both") != "baseline":
            carriers[t].append(s)
    reqs = sorted(i for i in el if el[i]["type"] == "requirement")
    done = sum(1 for i in reqs if carriers[i] or i in ruled)
    lines = ["# Requirement traceability", "", HEADER, "",
             f"{done} of {len(reqs)} requirements are carried by a target element or ruled out by a decision.", "",
             "| Requirement | Carried by | Ruled out |", "| --- | --- | --- |"]
    for i in reqs:
        lines.append(f"| {i} | {', '.join(sorted(set(carriers[i])))} | {cell(ruled.get(i, ''))} |")
    return "\n".join(lines) + "\n"


def render_matrices(el, rels):
    """TOGAF application x data and application x service matrices (step 3, C2), live elements only."""
    live = lambda i: i in el and el[i].get("state", "both") != "baseline"
    comps = sorted(i for i in el if el[i]["type"] == "application component" and live(i))
    data = sorted(i for i in el if el[i]["type"] == "data object" and live(i))
    acc, real = {}, defaultdict(set)
    for r in rels:
        s, t, k = r.get("source"), r.get("target"), r.get("type")
        if k == "access" and s in comps and t in data:
            acc[(s, t)] = {"read": "R", "write": "W", "readwrite": "RW"}.get(r.get("access"), "?")
        if k == "realization" and s in comps and live(t) and el[t]["type"] == "service":
            real[s].add(t)
    used = [c for c in comps if any((c, d) in acc for d in data)]
    lines = ["# Application matrices", "", HEADER, "",
             "## Application x data", "",
             "R read, W write, RW read and write. Each data object has at most one writing component (its source of "
             "truth); a data object with no writing component is written by the operator or shipped with the core.", "",
             "| Data object | " + " | ".join(used) + " |", "| --- |" + " --- |" * len(used)]
    for d in data:
        lines.append(f"| {d} {cell(el[d]['name'])} | " + " | ".join(acc.get((c, d), "") for c in used) + " |")
    lines += ["", "## Application x service", "",
              "The model has no application functions: services stand for them (each is the external view of the "
              "behaviour a component realizes).", "",
              "| Component | Realizes |", "| --- | --- |"]
    for c in comps:
        if real[c]:
            lines.append(f"| {c} {cell(el[c]['name'])} | "
                         + ", ".join(f"{s} {cell(el[s]['name'])}" for s in sorted(real[c])) + " |")
    return "\n".join(lines) + "\n"


def layer_type(i, e):
    m = ID_RE.match(i)
    return f"{m.group(1) if m else '?'} {e['type']}"


def render_patterns(el, rels):
    """Relations outside the checker's general rules, grouped by layer-qualified pattern (check no.6)."""
    groups = defaultdict(list)
    for r in rels:
        s, t, k = r.get("source"), r.get("target"), r.get("type")
        if s in el and t in el and el[s].get("type") in TYPES and el[t].get("type") in TYPES:
            reason, covered = legality(el[s], el[t], k)
            if not reason and not covered:
                groups[(layer_type(s, el[s]), k, layer_type(t, el[t]))].append(f"{s} → {t}")
    lines = ["# Relations not covered by the general rules", "", HEADER, "",
             f"{sum(map(len, groups.values()))} relations in {len(groups)} patterns, to be checked against the "
             "ArchiMate relationship tables (completeness check no.6).", "",
             "| Source | Relation | Target | Count | Example |", "| --- | --- | --- | ---: | --- |"]
    for (a, k, b), items in sorted(groups.items(), key=lambda x: (-len(x[1]), x[0])):
        lines.append(f"| {a} | {k} | {b} | {len(items)} | {items[0]} |")
    return "\n".join(lines) + "\n"


def render_concerns(el, rels):
    """Stakeholders x concerns x viewpoints (completeness check no.2)."""
    lines = ["# Stakeholders, concerns and viewpoints", "", HEADER, "",
             "| Stakeholder | Concern (driver) | Framed by |", "| --- | --- | --- |"]
    for r in rels:
        s, t = r.get("source"), r.get("target")
        if r.get("type") == "association" and s in el and t in el and el[s]["type"] == "stakeholder" \
                and el[t]["type"] == "driver":
            frames = elements_meta.get("frames", {})
            views_ = [v["viewpoint"] for v in VIEWS if t in (frames.get(v["slug"]) or [])]
            lines.append(f"| {s} {el[s]['name']} | {t} {el[t]['name']} | {', '.join(views_)} |")
    return "\n".join(lines) + "\n"


def views(check_only):
    el, rels, _ = load()
    stale = []
    VIEWS_DIR.mkdir(parents=True, exist_ok=True)
    pages = [(v["slug"], render(v, el, rels)) for v in VIEWS] + [
        ("gap-matrix", render_gaps(el)), ("traceability", render_trace(el, rels)), ("concerns", render_concerns(el, rels)),
        ("matrices", render_matrices(el, rels)), ("relation-patterns", render_patterns(el, rels))]
    for slug, text in pages:
        path = VIEWS_DIR / f"{slug}.md"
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
