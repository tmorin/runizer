#!/usr/bin/env python3
"""Benchmarks of the study (plan.md, section 4). Standard library only, Linux only.

  bench.py --engine "/abs/path/to/engine" --name python-own --json results.json [--quick]

Only one bench.py runs at a time on the machine (lock file bench.lock): start it and wait.
Processes of a server the engine starts are counted only if they inherit its environment.
"""
import argparse, fcntl, json, os, re, shlex, shutil, signal, statistics, subprocess, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
TICK = os.sysconf("SC_CLK_TCK")
PAGE = os.sysconf("SC_PAGE_SIZE")


def stats(xs, digits=4):
    xs = sorted(xs)
    return {"median": round(statistics.median(xs), digits), "min": round(xs[0], digits), "max": round(xs[-1], digits), "n": len(xs)}


class Bench:
    def __init__(self, engine, root):
        self.engine, self.root, self.k = shlex.split(engine), root, 0

    def case(self, steps, plan):
        self.k += 1
        base = os.path.join(self.root, "b%03d" % self.k)
        os.makedirs(base)
        json.dump({"version": 1, "steps": steps}, open(base + "/wf.json", "w"))
        json.dump(plan, open(base + "/plan.json", "w"))
        env = dict(os.environ, RZ_HARNESS="python3 %s/fake_harness.py" % HERE, FAKE_PLAN=base + "/plan.json", FAKE_LOG=base + "/harness.log")
        return base, env

    def call(self, base, env, cmd, *more, expect=0, pre=()):
        t0 = time.perf_counter()
        p = subprocess.run(list(pre) + self.engine + [cmd, "--dir", base + "/run"] + list(more), env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        took = time.perf_counter() - t0
        if p.returncode != expect:
            raise SystemExit("bench: %s exits %s, expected %s: %s" % (cmd, p.returncode, expect, p.stderr.decode()[-300:]))
        return took, p

    def timed_run(self, steps, plan, reps):
        wall, cpu = [], []
        for _ in range(reps):
            base, env = self.case(steps, plan)
            c0 = os.times()
            took, _ = self.call(base, env, "start", "--workflow", base + "/wf.json")
            c1 = os.times()
            wall.append(took)
            cpu.append(c1.children_user + c1.children_system - c0.children_user - c0.children_system)
            shutil.rmtree(base)
        return wall, cpu


def procs(log):
    mark = ("FAKE_LOG=" + log).encode()
    out = []
    for pid in os.listdir("/proc"):
        if pid.isdigit():
            try:
                if mark in open("/proc/%s/environ" % pid, "rb").read().split(b"\0") and b"fake_harness.py" not in open("/proc/%s/cmdline" % pid, "rb").read():
                    out.append(pid)
            except OSError:
                pass
    return out


def usage(pids):
    rss = ticks = 0
    for pid in pids:
        try:
            f = open("/proc/%s/stat" % pid).read().rsplit(")", 1)[1].split()
            ticks += int(f[11]) + int(f[12])
            rss += int(open("/proc/%s/statm" % pid).read().split()[1]) * PAGE
        except OSError:
            pass
    return rss, ticks


def calibrate():
    env = dict(os.environ)
    env.pop("FAKE_PLAN", None), env.pop("FAKE_LOG", None)
    xs = []
    for i in range(30):
        t0 = time.perf_counter()
        subprocess.run(["python3", HERE + "/fake_harness.py", "--launch", "c", "--step", "c", "--role", "c", "--out", os.path.join(os.environ.get("TMPDIR", "/tmp"), "calib.out")], env=env, stderr=subprocess.DEVNULL)
        xs.append(time.perf_counter() - t0)
    return statistics.median(xs)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", required=True)
    ap.add_argument("--name", required=True)
    ap.add_argument("--json", required=True)
    ap.add_argument("--quick", action="store_true", help="fewer repetitions, small journal: for a first look only")
    a = ap.parse_args()
    lock = open(os.path.join(HERE, "bench.lock"), "w")
    fcntl.flock(lock, fcntl.LOCK_EX)
    root = tempfile.mkdtemp(prefix="bench-", dir=os.environ.get("CHECK_TMP") or os.path.dirname(HERE))
    b = Bench(a.engine, root)
    q = a.quick
    r = {"name": a.name, "engine": a.engine, "quick": q, "load_before": os.getloadavg()[0], "harness_seconds_before": round(calibrate(), 4)}

    # M1 cold start: status of a finished run
    base, env = b.case([{"id": "finish", "kind": "script"}], {})
    b.call(base, env, "start", "--workflow", base + "/wf.json")
    r["m1_status_seconds"] = stats([b.call(base, env, "status")[0] for _ in range(10 if q else 40)])

    # M2 cost of a step that only writes its line, made safe on disk
    n = 200 if q else 1000
    noops = [{"id": "n%d" % i, "kind": "noop"} for i in range(n)]
    wall, cpu = b.timed_run(noops, {}, 2 if q else 5)
    r["m2_ms_per_line"] = stats([w / n * 1000 for w in wall])
    r["m2_cpu_ms_per_line"] = stats([c / n * 1000 for c in cpu])
    if shutil.which("strace"):
        base, env = b.case(noops[:100], {})
        _, p = b.call(base, env, "start", "--workflow", base + "/wf.json", pre=["strace", "-f", "-c", "-e", "trace=fsync,fdatasync"])
        r["m2_sync_calls_for_100_lines"] = sum(int(m.group(1)) for m in re.finditer(r"^\s*[\d.]+\s+[\d.]+\s+\d+\s+(\d+).*\bf(?:data)?sync$", p.stderr.decode(), re.M))

    # M3 what the engine adds to a launch that lasts nothing
    n = 20 if q else 100
    wall, cpu = b.timed_run([{"id": "many", "kind": "parallel", "role": "w", "count": n, "limit": 1}], {"default": {"ms": 0}}, 2 if q else 5)
    r["m3_ms_per_launch_harness_included"] = stats([w / n * 1000 for w in wall])

    # M4 the engine while it waits for a long launch: memory and processor over 10 s
    rss, cpu = [], []
    for _ in range(1 if q else 3):
        base, env = b.case([{"id": "long", "kind": "launch", "role": "w"}], {"default": {"ms": 60000}})
        p = subprocess.Popen(b.engine + ["start", "--dir", base + "/run", "--workflow", base + "/wf.json"], env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(3)
        pids = procs(env["FAKE_LOG"])
        m0, t0 = usage(pids)
        time.sleep(10)
        m1, t1 = usage(pids)
        rss.append(m1 / 1e6)
        cpu.append((t1 - t0) / TICK / 10 * 100)
        r["m4_processes"] = len(pids)
        b.call(base, env, "stop")
        p.wait(20)
    r["m4_idle_rss_mb"] = stats(rss, 1)
    r["m4_idle_cpu_percent_of_one_core"] = stats(cpu, 2)

    # M5 a long journal: status, and going on after the answer
    for n in ([500] if q else [2000, 20000]):
        base, env = b.case([{"id": "n%d" % i, "kind": "noop"} for i in range(n)] + [{"id": "ask", "kind": "question", "question": "?", "options": ["yes", "no"]}, {"id": "finish", "kind": "script"}], {})
        b.call(base, env, "start", "--workflow", base + "/wf.json", expect=10)
        r["m5_status_seconds_%d_lines" % n] = stats([b.call(base, env, "status")[0] for _ in range(3 if q else 10)])
        r["m5_answer_seconds_%d_lines" % n] = round(b.call(base, env, "answer", "yes")[0], 4)
        r["m5_resume_seconds_%d_lines" % n] = round(b.call(base, env, "start")[0], 4)
        r["m5_journal_bytes_%d_lines" % n] = os.path.getsize(base + "/run/journal.jsonl")
        shutil.rmtree(base)

    # M6 sixteen launches of 0.5 s, eight at a time: the ideal is 1.0 s plus the start of the harness
    wall, cpu = b.timed_run([{"id": "fan", "kind": "parallel", "role": "w", "count": 16, "limit": 8}], {"default": {"ms": 500}}, 2 if q else 5)
    r["m6_fan_seconds"] = stats(wall, 3)

    r["harness_seconds_after"] = round(calibrate(), 4)
    r["load_after"] = os.getloadavg()[0]
    r["disturbed"] = abs(r["harness_seconds_after"] / r["harness_seconds_before"] - 1) > 0.2
    json.dump(r, open(a.json, "w"), indent=1)
    print(json.dumps(r, indent=1))
    shutil.rmtree(root, ignore_errors=True)
    if r["disturbed"]:
        print("DISTURBED: the machine changed speed during the measure; run again", file=sys.stderr)
        sys.exit(2)


if __name__ == "__main__":
    main()
