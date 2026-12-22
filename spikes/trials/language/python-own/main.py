"""Command line and the part that does: start, answer, status, stop."""
import json, os, sys
import journal, state

REFUSED, STOPPED = 30, 40
stop_asked = False


def refuse(why):
    sys.stderr.write("refused: %s\n" % why)
    return REFUSED


def do_status(d, rest):
    lines, _ = journal.read(d)
    st = state.fold(lines)
    if st["wf"] is None:
        return refuse("no run in %s" % d)
    s = state.current(st)
    waiting = s is not None and s["kind"] == "question" and s["id"] in st["asked"] and s["id"] not in st["answers"]
    out = {"state": st["ended"][0] if st["ended"] else "waiting" if waiting else "active", "step": s["id"] if s else None,
           "reason": st["ended"][1] if st["ended"] else None, "lines": st["lines"]}
    print(json.dumps(out))
    return 0


def do_answer(d, rest):
    if len(rest) != 1 or not os.path.isdir(d):
        return refuse("no run, or no value")
    if journal.take_lock(d) is None:
        return refuse("an engine is working")
    lines, good = journal.read(d)
    st = state.fold(lines)
    if st["wf"] is None:
        return refuse("no run in %s" % d)
    line, why = state.check_answer(st, rest[0])
    if why:
        return refuse(why)
    journal.Writer(d, st["lines"], good).append(*line)
    return 0


def do_stop(d, rest):
    import procs, signal, time
    if not os.path.isdir(d):
        return 0
    mark, end, told = os.path.realpath(d), time.time() + 8, False
    while True:
        if journal.take_lock(d) is not None:
            procs.kill_marked(mark)
            return 0
        pid = journal.holder(d)
        if pid and (not told or time.time() > end):
            try:
                os.kill(pid, signal.SIGKILL if told else signal.SIGTERM)
            except OSError:
                pass
            told = True
        time.sleep(0.02)


def do_start(d, rest):
    new = None
    if rest[:1] == ["--workflow"] and len(rest) == 2:
        try:
            with open(rest[1]) as f:
                new = json.load(f)
        except (OSError, ValueError) as e:
            return refuse("workflow: %s" % e)
        why = state.check_workflow(new)
        if why:
            return refuse(why)
    elif rest:
        return refuse("usage: start --dir D [--workflow W.json]")
    if not os.path.isdir(d):
        if new is None:
            return refuse("no run in %s" % d)
        os.makedirs(d)
    if journal.take_lock(d) is None:
        return refuse("an engine already works on this run")
    lines, good = journal.read(d)
    st = state.fold(lines)
    first = None
    if st["wf"] is None:
        if new is None:
            return refuse("no run in %s" % d)
        first = ("run-started", {"workflow": new})
    elif new is not None:
        first, why = state.check_change(st, new)
        if why:
            return refuse(why)
    return Doer(d, st, good, first).work()


class Doer:
    def __init__(self, d, st, good, first):
        import procs, select, signal, subprocess
        self.procs, self.select, self.subprocess = procs, select, subprocess
        self.d, self.st, self.mark, self.running = d, st, os.path.realpath(d), {}
        self.rd, wr = os.pipe()
        os.set_blocking(self.rd, False)
        os.set_blocking(wr, False)
        signal.set_wakeup_fd(wr, warn_on_full_buffer=False)
        signal.signal(signal.SIGCHLD, lambda *_: None)
        for sig in (signal.SIGTERM, signal.SIGINT):
            signal.signal(sig, self.on_stop)
        procs.kill_marked(self.mark)  # launches left alive by a dead engine
        self.writer = journal.Writer(d, st["lines"], good)
        if first:
            self.line(*first)

    def on_stop(self, *_):
        global stop_asked
        stop_asked = True

    def line(self, kind, data, launch=None):
        state.apply(self.st, self.writer.append(kind, data, launch))

    def work(self):
        while True:
            if stop_asked:
                self.procs.kill_marked(self.mark)
                for p, _, _ in self.running.values():
                    p.wait()
                return STOPPED
            for act in state.decide(self.st, frozenset(self.running)):
                if act[0] == "line":
                    self.line(act[1], act[2])
                elif act[0] == "launch":
                    self.launch(act[1:])
                elif act[0] == "script":
                    self.script(act[1])
                elif act[0] == "wait":
                    self.wait()
                elif act[0] == "exit":
                    return act[1]

    def launch(self, key):
        lid = "L%d-%s" % (self.writer.n, os.urandom(6).hex())
        os.makedirs(os.path.join(self.d, "launches"), exist_ok=True)
        out = os.path.join(self.d, "launches", lid + ".json")
        step, role, rnd, slot = key
        cmd = os.environ.get("RZ_HARNESS", "").split() + ["--launch", lid, "--step", step, "--role", role, "--round", str(rnd), "--slot", str(slot), "--out", out]
        try:
            dn = self.subprocess.DEVNULL
            p = self.subprocess.Popen(cmd, env=dict(os.environ, **{self.procs.VAR: self.mark}), stdin=dn, stdout=dn, stderr=dn, start_new_session=True)
        except OSError as e:
            return self.line("launch-failed", dict(zip(("step", "role", "round", "slot"), key), why=str(e)), lid)
        self.running[key] = (p, lid, out)

    def wait(self):
        self.select.select([self.rd], [], [])
        try:
            os.read(self.rd, 4096)
        except BlockingIOError:
            pass
        if stop_asked:
            return
        for key, (p, lid, out) in list(self.running.items()):
            code = p.poll()
            if code is None:
                continue
            del self.running[key]
            data = dict(zip(("step", "role", "round", "slot"), key))
            try:
                with open(out) as f:
                    res = json.load(f)
            except (OSError, ValueError):
                res = {}
            if code == 0 and res.get("launch") == lid and res.get("verdict") in ("pass", "fail"):
                self.line("launch-done", dict(data, verdict=res["verdict"]), lid)
            else:
                self.line("launch-failed", dict(data, why="exit %s" % code), lid)

    def script(self, sid):
        steps = [s["id"] for s in self.st["wf"]["steps"][:self.st["pos"] + 1]]
        path = os.path.join(self.d, "result.json")
        with open(path + ".tmp", "w") as f:
            json.dump({"steps": steps, "answers": self.st["answers"]}, f)
            f.flush()
            os.fsync(f.fileno())
        os.rename(path + ".tmp", path)
        self.line("step-done", {"step": sid})


def main(argv):
    cmds = {"start": do_start, "answer": do_answer, "status": do_status, "stop": do_stop}
    if len(argv) < 3 or argv[0] not in cmds or argv[1] != "--dir":
        return refuse("usage: engine start|answer|status|stop --dir D ...")
    return cmds[argv[0]](argv[2], argv[3:])


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
