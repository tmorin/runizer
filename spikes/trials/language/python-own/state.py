"""Pure part: fold journal lines into a state, and decide the next actions. No file, no process, no clock."""
MAX_FAILS = 3
WAIT = ("wait",)


def new_state():
    return {"wf": None, "pos": 0, "res": {}, "fails": {}, "asked": set(), "answers": {}, "ended": None, "touched": set(), "lines": 0}


def apply(st, line):
    kind, d = line["kind"], line["data"]
    st["lines"] += 1
    if "step" in d:
        st["touched"].add(d["step"])
    if kind in ("run-started", "workflow-changed"):
        st["wf"] = d["workflow"]
    elif kind == "launch-done":
        st["res"][(d["step"], d["role"], d["round"], d["slot"])] = d["verdict"]
    elif kind == "launch-failed":
        key = (d["step"], d["role"], d["round"], d["slot"])
        st["fails"][key] = st["fails"].get(key, 0) + 1
    elif kind == "question-asked":
        st["asked"].add(d["step"])
    elif kind == "answer-received":
        st["answers"][d["step"]] = d["value"]
    elif kind == "step-done":
        st["pos"] += 1  # steps are done in order
    elif kind == "run-ended":
        st["ended"] = (d["state"], d["reason"])
    return st


def fold(lines):
    st = new_state()
    for line in lines:
        apply(st, line)
    return st


def current(st):
    steps = st["wf"]["steps"] if st["wf"] else []
    return steps[st["pos"]] if st["pos"] < len(steps) and not st["ended"] else None


def _end(state, reason):
    return [("line", "run-ended", {"state": state, "reason": reason})]


def _want(st, running, keys, limit):
    """Launches still to start among keys, never more than limit at a time; None when all have a result."""
    missing = [k for k in keys if k not in st["res"] and k not in running]
    starts = [("launch",) + k for k in missing[:max(0, limit - len(running))]]
    return starts or ([WAIT] if running else None)


def decide(st, running=frozenset()):
    """The next actions, from the state and the launches in flight. Touches nothing."""
    if st["ended"]:
        return [("exit", 0 if st["ended"][0] == "done" else 20)]
    if st["fails"] and max(st["fails"].values()) >= MAX_FAILS:
        return [WAIT] if running else _end("blocked", "launch")
    s = current(st)
    if s is None:
        return _end("done", None)
    sid, kind = s["id"], s["kind"]
    done = [("line", "step-done", {"step": sid})]
    if kind == "launch":
        return _want(st, running, [(sid, s["role"], 0, 0)], 1) or done
    if kind == "loop":
        for r in range(1, s["max_rounds"] + 1):
            for role in (s["author"], s["checker"]):
                acts = _want(st, running, [(sid, role, r, 0)], 1)
                if acts:
                    return acts
            if st["res"][(sid, s["checker"], r, 0)] == "pass":
                return done
        return _end("blocked", "rounds")
    if kind == "question":
        if sid in st["answers"]:
            return done if st["answers"][sid] == "yes" else _end("given-up", "answer")
        if sid not in st["asked"]:
            return [("line", "question-asked", {"step": sid, "question": s["question"], "options": s["options"]})]
        return [("exit", 10)]
    if kind == "parallel":
        return _want(st, running, [(sid, s["role"], 0, k) for k in range(s["count"])], s["limit"]) or done
    if kind == "script":
        return [("script", sid)]
    if kind == "noop":
        return done
    raise ValueError("unknown kind %r" % kind)


def check_answer(st, value):
    """The line to write for an answer, or the reason to refuse it."""
    s = current(st)
    if s is None or s["kind"] != "question" or s["id"] not in st["asked"] or s["id"] in st["answers"]:
        return None, "no question waits"
    if value not in s["options"]:
        return None, "answer must be one of %s" % s["options"]
    return ("answer-received", {"step": s["id"], "value": value}), None


def check_change(st, new):
    """None when nothing changes, the line to write, or the reason to refuse: a step with a line must stay the same, at the same place."""
    old = st["wf"]
    if new == old or st["ended"]:
        return None, None
    for i, s in enumerate(old["steps"]):
        if s["id"] in st["touched"] and (i >= len(new["steps"]) or new["steps"][i] != s):
            return None, "step %r already has lines in the journal and is not the same in the new workflow" % s["id"]
    return ("workflow-changed", {"workflow": new}), None


FIELDS = {"launch": ["role"], "loop": ["author", "checker", "max_rounds"], "question": ["question", "options"],
          "parallel": ["role", "count", "limit"], "script": [], "noop": []}


def check_workflow(wf):
    if not isinstance(wf, dict) or wf.get("version") != 1 or not isinstance(wf.get("steps"), list):
        return "workflow: version 1 and a list of steps are needed"
    ids = [s.get("id") for s in wf["steps"]]
    if len(set(ids)) != len(ids) or not all(ids):
        return "workflow: a step id is missing or used twice"
    for s in wf["steps"]:
        if s.get("kind") not in FIELDS or any(f not in s for f in FIELDS[s["kind"]]):
            return "workflow: step %r has an unknown kind or a missing field" % s["id"]
    return None
