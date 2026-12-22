"""journal.jsonl as an EXPORT of the DBOS store. The engine never reads the file back."""
import json, os, sqlite3, time

WID = "r1"


def stamp(ms):
    return time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(ms / 1000)) + ".%03dZ" % (ms % 1000)


def answers(d):
    """Answers sent, consumed or not. Not in the public API: one read of DBOS's table `notifications`."""
    con = sqlite3.connect("file:%s?mode=ro" % os.path.join(os.path.realpath(d), "dbos.sqlite"), uri=True, timeout=10)
    try:
        rows = con.execute("select topic, message, created_at_epoch_ms from notifications where destination_uuid=? "
                           "and topic like 'answer:%' order by created_at_epoch_ms", (WID,)).fetchall()
    finally:
        con.close()
    return {t[7:]: (json.loads(m), at) for t, m, at in rows}


def lines(c, d):
    """(lines, view) computed from the store through client c; (None, None) if there is no run."""
    ws = c.list_workflows(workflow_ids=[WID])
    if not ws:
        return None, None
    wf = ws[0].input["args"][0]
    ans = answers(d)
    out = [("run-started", ws[0].created_at, None, {"workflow": wf})]
    v = {"wf": wf, "started": 0, "done": 0, "waiting": None, "ended": None, "status": ws[0].status}
    for s in c.list_workflow_steps(WID):
        o, at = s["output"], s["completed_at_epoch_ms"] or s["started_at_epoch_ms"]
        if s["function_name"] == "DBOS.recv" and not isinstance(o, str):
            if o is None:  # the look for a new definition at the head of a step: the step is started
                if v["started"] < len(wf["steps"]):
                    out.append(("step-started", at, None, {"step": wf["steps"][v["started"]]["id"]}))
                v["started"] += 1
            elif o != wf:
                wf = v["wf"] = o
                out.append(("workflow-changed", at, None, {"workflow": o}))
        elif isinstance(o, dict) and "kind" in o:
            out.append((o["kind"], at, o.get("launch"), o["data"]))
            if o["kind"] == "step-done":
                v["done"] += 1
            elif o["kind"] == "run-ended":
                v["ended"] = (o["data"]["state"], o["data"]["reason"])
            elif o["kind"] == "question-asked":
                sid = o["data"]["step"]
                v["waiting"] = None if sid in ans else o["data"]
                if sid in ans:
                    out.append(("answer-received", ans[sid][1], None, {"step": sid, "value": ans[sid][0]}))
    return out, v


def write(d, out):
    path = os.path.join(d, "journal.jsonl")
    with open(path + ".tmp", "w") as f:
        for n, (kind, at, launch, data) in enumerate(out, 1):
            f.write(json.dumps({"v": 1, "n": n, "t": stamp(at), "kind": kind, "wave": "w1", "run": "r1", "task": None,
                                "launch": launch, "repo": "main", "data": data}) + "\n")
    os.rename(path + ".tmp", path)
