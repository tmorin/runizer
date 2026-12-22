"""The scenario on DBOS Transact alone: its SQLite store in D is the only truth, journal.jsonl is an export."""
import fcntl, json, os, signal, sys, threading, time
import export, procs

WID, FOREVER = export.WID, 10 * 365 * 86400
KINDS = {"launch": ["role"], "loop": ["author", "checker", "max_rounds"], "question": ["question", "options"],
         "parallel": ["role", "count", "limit"], "script": [], "noop": []}


class G:
    d = mark = None
    stopping = False
    spawn, wake, parked, result = threading.Lock(), threading.Event(), None, None


def refuse(why):
    sys.stderr.write("refused: %s\n" % why)
    return 30


def client(d):
    """A DBOS client on the store of D, or None when there is no store."""
    path = os.path.join(os.path.realpath(d), "dbos.sqlite")
    if not os.path.exists(path):
        return None
    from dbos import DBOSClient
    from dbos._serialization import WorkflowSerializationFormat
    c = DBOSClient(system_database_url="sqlite:///" + path)
    c.say = lambda value, topic: c.send(WID, value, topic=topic, serialization_type=WorkflowSerializationFormat.PORTABLE)
    return c


def take_lock(d):
    """DBOS has no 'one executor per store' rule: a flock in D, with the pid for `stop`."""
    fd = os.open(os.path.join(d, "lock"), os.O_RDWR | os.O_CREAT, 0o644)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        os.close(fd)
        return None
    os.ftruncate(fd, 0)
    os.write(fd, b"%d" % os.getpid())
    return fd


def read(d):
    """(client, lines, view); lines is None when there is no run. Also refreshes the export."""
    c = client(d)
    try:
        out, v = export.lines(c, d) if c else (None, None)
    except Exception as e:  # the engine was killed while DBOS created its tables: no run yet, DBOS.launch finishes them
        if "no such table" not in str(e):
            raise
        out = v = None
    if out:
        export.write(d, out)
    return c, out, v


def do_status(d, rest):
    c, out, v = read(d)
    if not out:
        return refuse("no run in %s" % d)
    steps = v["wf"]["steps"]
    step = steps[v["done"]]["id"] if v["done"] < len(steps) and (not v["ended"] or v["ended"][0] != "done") else None
    print(json.dumps({"state": v["ended"][0] if v["ended"] else "waiting" if v["waiting"] else "active", "step": step,
                      "reason": v["ended"][1] if v["ended"] else None, "lines": len(out)}))
    return 0


def do_answer(d, rest):
    if len(rest) != 1 or not os.path.isdir(d):
        return refuse("no run, or no value")
    if take_lock(d) is None:
        return refuse("an engine is working")
    c, out, v = read(d)
    if not out or not v["waiting"]:
        return refuse("no question waits")
    if rest[0] not in v["waiting"]["options"]:
        return refuse("not one of %s" % v["waiting"]["options"])
    c.say(rest[0], "answer:" + v["waiting"]["step"])
    export.write(d, export.lines(c, d)[0])
    return 0


def do_stop(d, rest):
    if not os.path.isdir(d):
        return 0
    end, told = time.time() + 8, False
    while True:
        if take_lock(d) is not None:
            procs.kill_marked(os.path.realpath(d))
            return 0
        try:
            pid = int(open(os.path.join(d, "lock")).read() or 0)
            if pid and (not told or time.time() > end):
                os.kill(pid, signal.SIGKILL if told else signal.SIGTERM)
                told = True
        except (OSError, ValueError):
            pass
        time.sleep(0.02)


def check_workflow(wf):
    if not isinstance(wf, dict) or not isinstance(wf.get("steps"), list):
        return "workflow: no steps"
    for s in wf["steps"]:
        if not isinstance(s, dict) or s.get("kind") not in KINDS or not isinstance(s.get("id"), str) or any(k not in s for k in KINDS[s["kind"]]):
            return "workflow: bad step %r" % (s,)
    return None


def build():
    import subprocess
    from dbos import DBOS
    from dbos._serialization import WorkflowSerializationFormat  # values kept as JSON, not pickle: a human can read the store
    PORTABLE = WorkflowSerializationFormat.PORTABLE

    @DBOS.step(retries_allowed=True, max_attempts=3, interval_seconds=0.01)
    def s_launch(step, role, rnd, slot):
        lid = "L-" + os.urandom(8).hex()
        os.makedirs(os.path.join(G.d, "launches"), exist_ok=True)
        out = os.path.join(G.d, "launches", lid + ".json")
        cmd = os.environ.get("RZ_HARNESS", "").split() + ["--launch", lid, "--step", step, "--role", role, "--round", str(rnd), "--slot", str(slot), "--out", out]
        dn = subprocess.DEVNULL
        with G.spawn:
            while G.stopping:  # the main thread is killing the launches and will end the process
                time.sleep(3600)
            p = subprocess.Popen(cmd, env=dict(os.environ, **{procs.VAR: G.mark}), stdin=dn, stdout=dn, stderr=dn, start_new_session=True)
        code = p.wait()
        while G.stopping:
            time.sleep(3600)
        try:
            with open(out) as f:
                res = json.load(f)
        except (OSError, ValueError):
            res = {}
        if code != 0 or res.get("launch") != lid or res.get("verdict") not in ("pass", "fail"):
            raise RuntimeError("launch %s: exit %s" % (lid, code))
        return {"kind": "launch-done", "launch": lid, "data": {"step": step, "role": role, "round": rnd, "slot": slot, "verdict": res["verdict"]}}

    @DBOS.step()
    def note(kind, data):
        return {"kind": kind, "data": data}

    @DBOS.step()
    def s_script(done, answers):
        path = os.path.join(G.d, "result.json")
        with open(path + ".tmp", "w") as f:
            json.dump({"steps": done, "answers": answers}, f)
            f.flush()
            os.fsync(f.fileno())
        os.rename(path + ".tmp", path)

    @DBOS.workflow(max_recovery_attempts=10 ** 6, serialization_type=PORTABLE)
    def launch_wf(step, role, rnd, slot):
        return s_launch(step, role, rnd, slot)

    def launch(*key):
        r = s_launch(*key)
        G.wake.set()
        return r["data"]["verdict"]

    def end(state, reason):
        note("run-ended", {"state": state, "reason": reason})
        return 0 if state == "done" else 20

    @DBOS.workflow(max_recovery_attempts=10 ** 6, serialization_type=PORTABLE)
    def run_wf(wf):
        done, answers = [], {}
        while True:
            while (new := DBOS.recv("workflow", timeout_seconds=0)) is not None:  # a changed definition comes as a message
                wf = new
            G.wake.set()
            if len(done) >= len(wf["steps"]):
                return end("done", None)
            s = wf["steps"][len(done)]
            sid, kind = s["id"], s["kind"]
            try:
                if kind == "launch":
                    launch(sid, s["role"], 0, 0)
                elif kind == "loop":
                    for r in range(1, s["max_rounds"] + 1):
                        launch(sid, s["author"], r, 0)
                        if launch(sid, s["checker"], r, 0) == "pass":
                            break
                    else:
                        return end("blocked", "rounds")
                elif kind == "parallel":
                    q = DBOS.register_queue("fan-" + sid, worker_concurrency=s["limit"], polling_interval_sec=0.02, on_conflict="always_update")
                    for h in [q.enqueue(launch_wf, sid, s["role"], 0, k) for k in range(s["count"])]:
                        h.get_result()
                        G.wake.set()
            except Exception as e:
                if "MaxStepRetries" not in type(e).__name__:
                    raise
                return end("blocked", "launch")
            if kind == "question":
                note("question-asked", {"step": sid, "question": s["question"], "options": s["options"]})
                G.parked = sid
                G.wake.set()
                answers[sid] = DBOS.recv("answer:" + sid, timeout_seconds=FOREVER)  # no suspend without Enterprise: main ends the process
                G.parked = None
                if answers[sid] != "yes":
                    return end("given-up", "answer")
            elif kind == "script":
                s_script(done + [sid], answers)
            done.append(sid)
            note("step-done", {"step": sid})
            G.wake.set()

    return run_wf


def do_start(d, rest):
    new = None
    if rest[:1] == ["--workflow"] and len(rest) == 2:
        try:
            with open(rest[1]) as f:
                new = json.load(f)
        except (OSError, ValueError) as e:
            return refuse("workflow: %s" % e)
        why = check_workflow(new)
        if why:
            return refuse(why)
    elif rest:
        return refuse("usage: start --dir D [--workflow W.json]")
    if not os.path.isdir(d):
        if new is None:
            return refuse("no run in %s" % d)
        os.makedirs(d)
    if take_lock(d) is None:
        return refuse("an engine already works on this run")
    G.d, G.mark = d, os.path.realpath(d)
    c, out, v = read(d)
    if not out and new is None:
        return refuse("no run in %s" % d)
    if out and new is not None and new != v["wf"]:
        old = v["wf"]["steps"][:v["started"]]  # the rule: a step started stays the same, at the same place
        if new["steps"][:len(old)] != old:
            return refuse("the workflow changes a step already started")
        c.say(new, "workflow")
    if out and v["ended"] and v["status"] == "SUCCESS":
        return 0 if v["ended"][0] == "done" else 20
    if out and v["waiting"]:
        return 10
    if c:
        c.destroy()

    def on_stop(*_):
        G.stopping = True
        with G.spawn:
            pass
        procs.kill_marked(G.mark)
        os._exit(40)

    signal.signal(signal.SIGTERM, on_stop)
    signal.signal(signal.SIGINT, on_stop)
    procs.kill_marked(G.mark)  # launches left alive by a dead engine
    from dbos import DBOS, SetWorkflowID
    run_wf = build()
    DBOS(config={"name": "runizer", "system_database_url": "sqlite:///" + os.path.join(G.mark, "dbos.sqlite"), "log_level": os.environ.get("RZ_LOG", "CRITICAL")})
    DBOS.launch()  # recovers the pending workflow and its children
    if out:
        handle = DBOS.retrieve_workflow(WID)
    else:
        with SetWorkflowID(WID):
            handle = DBOS.start_workflow(run_wf, new)

    def waiter():
        try:
            G.result = ("ok", handle.get_result())
        except BaseException as e:
            G.result = ("error", e)
        G.wake.set()

    threading.Thread(target=waiter, daemon=True).start()
    c = client(d)
    while True:
        G.wake.wait(1)
        G.wake.clear()
        res, parked = G.result, G.parked
        out, v = export.lines(c, d)
        export.write(d, out)
        if res:
            if res[0] == "error":
                sys.stderr.write("workflow failed: %r\n" % (res[1],))
            os._exit(res[1] if res[0] == "ok" else 1)
        if parked and v["waiting"]:
            os._exit(10)


def main(argv):
    cmds = {"start": do_start, "answer": do_answer, "status": do_status, "stop": do_stop}
    if len(argv) < 3 or argv[0] not in cmds or argv[1] != "--dir":
        return refuse("usage: engine start|answer|status|stop --dir D ...")
    return cmds[argv[0]](argv[2], argv[3:])


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
