#!/usr/bin/env python3
"""Fake agent harness for the Runizer language study. Standard library only. Never calls a model.

Called by an engine as:  $RZ_HARNESS --launch ID --step STEP --role ROLE --round N --slot K --out FILE
Environment: FAKE_PLAN (JSON file, behaviour per role), FAKE_LOG (JSONL ground truth, appended).

Plan: {"default": {"ms": 20}, "roles": {"check": {"verdicts": ["fail", "pass"]}, "worker": {"ms": 300},
       "prepare": {"tree": true}}}
  ms        how long the launch works before writing its result (default 20)
  verdicts  verdict by round (round 1 first; the last one repeats); default "pass"
  tree      start a grandchild that leaves the session and ignores TERM, then work for 600 s
The result is written at once (temporary file, then rename): {"launch", "step", "role", "round", "slot", "verdict"}.
On TERM the harness exits 143 without a result; its grandchild survives, as with a real harness.
"""
import argparse, json, os, signal, subprocess, sys, time


def log(**event):
    path = os.environ.get("FAKE_LOG")
    if path:
        event["t"] = time.time()
        event["pid"] = os.getpid()
        fd = os.open(path, os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o644)
        os.write(fd, (json.dumps(event) + "\n").encode())
        os.close(fd)


def main():
    ap = argparse.ArgumentParser()
    for name in ("launch", "step", "role", "out"):
        ap.add_argument("--" + name, required=True)
    ap.add_argument("--round", type=int, default=0)
    ap.add_argument("--slot", type=int, default=0)
    a = ap.parse_args()
    plan = json.load(open(os.environ["FAKE_PLAN"])) if os.environ.get("FAKE_PLAN") else {}
    conf = dict(plan.get("default", {}))
    conf.update(plan.get("roles", {}).get(a.role, {}))
    ident = dict(launch=a.launch, step=a.step, role=a.role, round=a.round, slot=a.slot)
    signal.signal(signal.SIGTERM, lambda *_: (log(e="term", **ident), os._exit(143)))
    log(e="start", **ident)
    if conf.get("tree"):
        child = subprocess.Popen(
            [sys.executable, "-c", "import signal,time\nsignal.signal(signal.SIGTERM, signal.SIG_IGN)\ntime.sleep(600)"],
            start_new_session=True, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        log(e="tree", child=child.pid, **ident)
        time.sleep(600)
    time.sleep(conf.get("ms", 20) / 1000)
    verdicts = conf.get("verdicts") or ["pass"]
    verdict = verdicts[min(max(a.round, 1), len(verdicts)) - 1]
    tmp = a.out + ".tmp%d" % os.getpid()
    with open(tmp, "w") as f:
        json.dump(dict(ident, verdict=verdict), f)
        f.flush()
        os.fsync(f.fileno())
    os.rename(tmp, a.out)
    log(e="end", verdict=verdict, **ident)


if __name__ == "__main__":
    main()
