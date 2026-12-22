#!/usr/bin/env python3
"""Checker of the reference scenario (SCENARIO.md). Standard library only, Linux only (reads /proc).

  check.py --engine "/abs/path/to/engine" [--only straight,rounds,answer,change,stop,kill,random] [--json FILE] [--keep]

The engine is a command prefix; the checker appends `start|answer|status|stop --dir D ...`.
It kills only the engine processes it started itself, and the fake harness processes of its own folders.
Exit 0 when every test passes.
"""
import argparse, json, os, random, re, shlex, shutil, signal, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
WF = os.path.join(HERE, "workflows")
KEYS = ["v", "n", "t", "kind", "wave", "run", "task", "launch", "repo", "data"]


class Fail(Exception):
    pass


def need(cond, msg):
    if not cond:
        raise Fail(msg)


class Case:
    def __init__(self, engine, root, name, plan="plan-normal.json"):
        self.engine = shlex.split(engine)
        self.base = tempfile.mkdtemp(prefix=name + "-", dir=root)
        self.dir = os.path.join(self.base, "run")
        self.log = os.path.join(self.base, "harness.log")
        self.set_plan(plan)

    def set_plan(self, plan):
        self.env = dict(os.environ, RZ_HARNESS="python3 %s/fake_harness.py" % HERE, FAKE_PLAN=os.path.join(WF, plan), FAKE_LOG=self.log)

    def args(self, cmd, *more):
        return self.engine + [cmd, "--dir", self.dir] + list(more)

    def run(self, cmd, *more, timeout=60):
        p = subprocess.run(self.args(cmd, *more), env=self.env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=timeout)
        self.out = p.stdout.decode()
        return p.returncode

    def spawn(self, cmd, *more):
        return subprocess.Popen(self.args(cmd, *more), env=self.env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    def raw(self):
        try:
            return open(os.path.join(self.dir, "journal.jsonl"), "rb").read()
        except OSError:
            return b""

    def count(self):
        return self.raw().count(b"\n")

    def journal(self):
        """The complete lines; checks the form of each."""
        lines = []
        for i, part in enumerate(self.raw().split(b"\n")[:-1], 1):
            try:
                line = json.loads(part)
            except ValueError:
                raise Fail("journal line %d is not JSON" % i)
            need(list(line) == KEYS, "journal line %d: keys must be %s in this order, got %s" % (i, KEYS, list(line)))
            need(line["n"] == i, "journal line %d has n=%r" % (i, line["n"]))
            need(line["v"] == 1 and isinstance(line["data"], dict), "journal line %d: v or data" % i)
            need(re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z", str(line["t"])), "journal line %d: time %r" % (i, line["t"]))
            lines.append(line)
        return lines

    def canon(self):
        out, ids, changed = [], [], 0
        for l in self.journal():
            k, d = l["kind"], l["data"]
            if k == "launch-done":
                ids.append(l["launch"])
                out.append((k, d["step"], d["role"], d["round"], d["slot"], d["verdict"]))
            elif k in ("step-done", "question-asked"):
                out.append((k, d["step"]))
            elif k == "answer-received":
                out.append((k, d["step"], d["value"]))
            elif k == "run-ended":
                out.append((k, d["state"], d["reason"] if d["state"] != "done" else ""))
            elif k == "run-started":
                out.append((k,))
            elif k == "workflow-changed":
                changed += 1
        need(len(ids) == len(set(ids)) and all(ids), "a launch id is missing or used twice")
        i = 0
        while i < len(out):  # launches of one parallel step may end in any order
            j = i
            while j < len(out) and out[j][0] == "launch-done" and out[j][1:4] == out[i][1:4] and out[i][0] == "launch-done":
                j += 1
            out[i:j] = sorted(out[i:j])
            i = max(j, i + 1)
        return out, changed

    def harness(self):
        try:
            return [json.loads(x) for x in open(self.log)]
        except OSError:
            return []

    def strays(self):
        mark = ("FAKE_LOG=" + self.log).encode()
        found = []
        for pid in os.listdir("/proc"):
            if pid.isdigit():
                try:
                    if mark in open("/proc/%s/environ" % pid, "rb").read().split(b"\0"):
                        if open("/proc/%s/stat" % pid).read().rsplit(")", 1)[1].split()[0] != "Z":
                            found.append(int(pid))
                except OSError:
                    pass
        return found

    def no_strays(self, when):
        left = self.strays()
        need(not left, "%s: %d process(es) of the run still alive: %s" % (when, len(left), left))

    def no_overlap(self):
        """A launch left alive by a crash must not finish after its replacement started."""
        by_key, ends = {}, {}
        for e in self.harness():
            key = (e["step"], e["role"], e["round"], e["slot"])
            if e["e"] == "start":
                by_key.setdefault(key, []).append((e["t"], e["launch"]))
            elif e["e"] == "end":
                ends[e["launch"]] = e["t"]
        for key, starts in by_key.items():
            starts.sort()
            for (t0, a), (t1, b) in zip(starts, starts[1:]):
                need(not (a in ends and ends[a] > t1), "launch %s was still working when %s replaced it" % (a, b))

    def cleanup(self):
        for pid in self.strays():
            try:
                os.kill(pid, signal.SIGKILL)
            except OSError:
                pass


def expected(workflow, verdicts, answer="yes"):
    steps = json.load(open(os.path.join(WF, workflow)))["steps"]
    out = [("run-started",)]
    for s in steps:
        sid, kind = s["id"], s["kind"]
        if kind == "launch":
            out.append(("launch-done", sid, s["role"], 0, 0, "pass"))
        elif kind == "loop":
            for r in range(1, s["max_rounds"] + 1):
                v = verdicts[min(r, len(verdicts)) - 1]
                out += [("launch-done", sid, s["author"], r, 0, "pass"), ("launch-done", sid, s["checker"], r, 0, v)]
                if v == "pass":
                    break
            else:
                return out + [("run-ended", "blocked", "rounds")]
        elif kind == "question":
            out += [("question-asked", sid), ("answer-received", sid, answer)]
            if answer != "yes":
                return out + [("run-ended", "given-up", "answer")]
        elif kind == "parallel":
            out += [("launch-done", sid, s["role"], 0, k, "pass") for k in range(s["count"])]
        out.append(("step-done", sid))
    return out + [("run-ended", "done", "")]


def same(case, exp, changes=0):
    got, changed = case.canon()
    if got != exp:
        for i, (g, e) in enumerate(zip(got + [None] * len(exp), exp + [None] * len(got))):
            if g != e:
                raise Fail("journal differs at canonical line %d: got %s, expected %s" % (i + 1, g, e))
    need(changed == changes, "%d line(s) workflow-changed, expected %d" % (changed, changes))


NORMAL = ["fail", "fail", "pass"]


def t_straight(c, res):
    need(c.run("start", "--workflow", WF + "/v1.json") == 10, "first start must exit 10 (waiting)")
    c.no_strays("while waiting")
    st = json.loads(c.out) if c.run("status") == 0 else {}
    need(st.get("state") == "waiting" and st.get("step") == "ask", "status while waiting: %s" % st)
    n = c.count()
    need(c.run("start") == 10 and c.count() == n, "start while waiting must exit 10 and write nothing")
    need(c.run("answer", "maybe") == 30 and c.count() == n, "an answer outside the options must be refused (30), nothing written")
    need(c.run("answer", "yes") == 0, "answer yes must exit 0")
    need(c.run("answer", "yes") == 30, "a second answer must be refused (30)")
    t0 = time.time()
    need(c.run("start") == 0, "second start must exit 0 (done)")
    res["fan_seconds"] = round(time.time() - t0, 3)
    same(c, expected("v1.json", NORMAL))
    c.no_strays("at the end")
    n = c.count()
    need(c.run("start") == 0 and c.count() == n, "start after the end must exit 0 and write nothing")
    st = json.loads(c.out) if c.run("status") == 0 else {}
    need(st.get("state") == "done" and st.get("lines") == n, "status at the end: %s" % st)
    need(json.load(open(c.dir + "/result.json")).get("answers") == {"ask": "yes"}, "result.json: answers")
    ev = sorted((e["t"], 1 if e["e"] == "start" else -1) for e in c.harness() if e["role"] == "worker" and e["e"] in ("start", "end"))
    cur = top = 0
    for _, d in ev:
        cur += d
        top = max(top, cur)
    need(top == 2, "the fan must run exactly 2 launches at a time (limit), saw %d" % top)
    res["lines"] = n


def t_rounds(c, res):
    c.set_plan("plan-never.json")
    need(c.run("start", "--workflow", WF + "/v1.json") == 20, "a loop that never passes must exit 20 (blocked)")
    same(c, expected("v1.json", ["fail"]))
    n = c.count()
    need(c.run("start") == 20 and c.count() == n, "start after a block must exit 20 and write nothing")


def t_answer(c, res):
    need(c.run("answer", "yes") == 30, "an answer without a run must be refused (30)")
    need(c.run("start", "--workflow", WF + "/v1.json") == 10, "first start must exit 10")
    time.sleep(1.0)  # the human answers later: nothing runs meanwhile
    c.no_strays("while waiting")
    need(c.run("answer", "no") == 0, "answer no must exit 0")
    need(c.run("start") == 20, "after the answer no, start must exit 20 (given-up)")
    same(c, expected("v1.json", NORMAL, "no"))


def t_change(c, res):
    need(c.run("start", "--workflow", WF + "/v1.json") == 10, "first start must exit 10")
    n = c.count()
    need(c.run("start", "--workflow", WF + "/v3.json") == 30, "a workflow that changes a step already done must be refused (30)")
    need(c.count() == n, "a refused workflow must write nothing")
    need(c.run("answer", "yes") == 0, "answer yes must exit 0")
    need(c.run("start", "--workflow", WF + "/v2.json") == 0, "a workflow that changes only steps not started must go on (0)")
    same(c, expected("v2.json", NORMAL), changes=1)
    c.no_strays("at the end")


def t_stop(c, res):
    c.set_plan("plan-tree.json")
    need(c.run("start", "--workflow", WF + "/v1.json") == 10, "first start must exit 10")
    need(c.run("answer", "yes") == 0, "answer yes must exit 0")
    for way in ("stop", "TERM", "INT"):
        seen = len([e for e in c.harness() if e["e"] == "tree"])
        p = c.spawn("start")
        end = time.time() + 20
        while len([e for e in c.harness() if e["e"] == "tree"]) < seen + 2:
            need(time.time() < end and p.poll() is None, "%s: the two launches of the fan never started" % way)
            time.sleep(0.02)
        time.sleep(0.2)
        need(len(c.strays()) >= 5, "%s: expected the engine, two launches and two grandchildren alive" % way)
        if way == "stop":
            need(c.run("start") == 30, "a second start while one works must be refused (30)")
            need(c.run("answer", "yes") == 30, "an answer while no question waits must be refused (30)")
            need(c.run("status") == 0 and json.loads(c.out).get("state") == "active", "status while working must say active")
        t0 = time.time()
        if way == "stop":
            need(c.run("stop", timeout=30) == 0, "stop must exit 0")
        else:
            p.send_signal(signal.SIGTERM if way == "TERM" else signal.SIGINT)
        try:
            code = p.wait(15)
        except subprocess.TimeoutExpired:
            p.kill()
            raise Fail("%s: the engine did not stop in 15 s" % way)
        took = time.time() - t0
        need(code == 40, "%s: a stopped engine must exit 40, got %s" % (way, code))
        c.no_strays("after %s" % way)
        need(took <= 5, "%s took %.1f s, limit 5" % (way, took))
        res["stop_seconds_" + way] = round(took, 3)
    c.set_plan("plan-normal.json")
    need(c.run("start") == 0, "start after a stop must go on to the end (0)")
    same(c, expected("v1.json", ["pass"]))
    c.no_strays("at the end")


def drive(c, kill_when, torn, workflow="v1.json"):
    """Runs to the end, killing the engine (KILL, the engine alone) each time kill_when(case, seconds) says so."""
    kills, t0 = 0, time.time()
    for _ in range(40):
        # the workflow is given again only when the kill came before the first line
        p = c.spawn("start", *(["--workflow", WF + "/" + workflow] if c.count() == 0 else []))
        killed = False
        while p.poll() is None:
            if kill_when(c, time.time() - t0, kills):
                p.kill()
                p.wait()
                kills += 1
                killed = True
                if torn and c.count():
                    with open(c.dir + "/journal.jsonl", "ab") as f:
                        f.write(b'{"v":1,"n":')
                break
            need(time.time() - t0 < 120, "no end after 120 s")
            time.sleep(0.001)
        if killed:
            continue
        code = p.returncode
        if code == 10:
            code = c.run("answer", "yes")
            need(code in (0, 30), "answer exits %s" % code)  # 30: the answer was already written before a kill
            continue
        need(code == 0, "start exits %s" % code)
        return kills
    raise Fail("no end after 40 starts")


def t_kill(engine, root, res, keep):
    """A kill after each line of the journal; every second time a cut line is left at the end."""
    ref = Case(engine, root, "kill-ref")
    drive(ref, lambda *_: False, False)
    total = ref.count()
    exp = expected("v1.json", NORMAL)
    for k in range(0, total):
        c = Case(engine, root, "kill-%02d" % k)
        try:
            kills = drive(c, lambda case, _, done, k=k: done == 0 and case.count() >= k, torn=(k % 2 == 1))
            need(kills == 1 or k == total - 1, "the kill at line %d did not happen" % k)  # the last line: a fast engine may already have ended
            same(c, exp)
            c.no_strays("at the end")
            c.no_overlap()
        except Fail as e:
            raise Fail("kill after line %d: %s (folder %s)" % (k, e, c.base))
        finally:
            c.cleanup()
            if not keep:
                shutil.rmtree(c.base, ignore_errors=True)
    res["kill_points"] = total


def t_random(engine, root, res, keep):
    """Thirty runs, each killed three times at random moments (seed fixed)."""
    rnd = random.Random(20261222)
    exp = expected("v2.json", NORMAL)
    for i in range(30):
        times = sorted(rnd.uniform(0, 1.6) for _ in range(3))
        c = Case(engine, root, "random-%02d" % i)
        try:
            drive(c, lambda case, t, done: done < 3 and t >= times[done], torn=(i % 3 == 0), workflow="v2.json")
            same(c, exp)
            c.no_strays("at the end")
            c.no_overlap()
        except Fail as e:
            raise Fail("random run %d, kills at %s: %s (folder %s)" % (i, [round(t, 3) for t in times], e, c.base))
        finally:
            c.cleanup()
            if not keep:
                shutil.rmtree(c.base, ignore_errors=True)


SIMPLE = {"straight": t_straight, "rounds": t_rounds, "answer": t_answer, "change": t_change, "stop": t_stop}
HEAVY = {"kill": t_kill, "random": t_random}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", required=True)
    ap.add_argument("--only", default=",".join(list(SIMPLE) + list(HEAVY)))
    ap.add_argument("--json")
    ap.add_argument("--keep", action="store_true")
    a = ap.parse_args()
    root = tempfile.mkdtemp(prefix="check-", dir=os.environ.get("CHECK_TMP") or os.path.dirname(HERE))
    results, bad = {}, 0
    for name in a.only.split(","):
        res, t0 = {}, time.time()
        try:
            if name in SIMPLE:
                c = Case(a.engine, root, name)
                try:
                    SIMPLE[name](c, res)
                finally:
                    c.cleanup()
            else:
                HEAVY[name](a.engine, root, res, a.keep)
            res["pass"] = True
        except (Fail, subprocess.TimeoutExpired, OSError, ValueError, KeyError) as e:
            res.update({"pass": False, "why": "%s: %s" % (type(e).__name__, e)})
            bad += 1
        res["seconds"] = round(time.time() - t0, 2)
        results[name] = res
        print("%-9s %s  %5.1fs  %s" % (name, "PASS" if res["pass"] else "FAIL", res["seconds"], res.get("why", "")), flush=True)
    if a.json:
        json.dump(results, open(a.json, "w"), indent=1)
    if not a.keep and not bad:
        shutil.rmtree(root, ignore_errors=True)
    else:
        print("folders kept in", root)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
