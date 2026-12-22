#!/usr/bin/env python3
"""Own kill test, by time and not by the export: KILL the engine at N moments spread over an undisturbed run, restart
until the end, then compare the launches the STORE accepted (read through DBOSClient, not journal.jsonl) with the
expected ones, and look for processes left and for a launch that ended after its replacement started."""
import json, os, shutil, subprocess, sys, tempfile, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "shared"))
import check, export, main
N = int(sys.argv[1]) if len(sys.argv) > 1 else 24
root = tempfile.mkdtemp(prefix="killtest-", dir=HERE)
exp = sorted(x for x in check.expected("v2.json", check.NORMAL) if x[0] == "launch-done")


def drive(c, at):
    t0, killed = time.time(), False
    for _ in range(40):
        p = c.spawn("start", *([] if os.path.exists(c.dir + "/dbos.sqlite") and c.run("status") == 0 else ["--workflow", check.WF + "/v2.json"]))
        while p.poll() is None:
            if at is not None and not killed and time.time() - t0 >= at:
                p.kill(); p.wait(); killed = True
                break
            time.sleep(0.001)
        else:
            if p.returncode == 10:
                assert c.run("answer", "yes") in (0, 30)
            else:
                return p.returncode, killed, time.time() - t0
    return None, killed, 0


ref = check.Case(os.path.join(HERE, "engine"), root, "ref")
code, _, total = drive(ref, None)
assert code == 0, code
bad = 0
for i in range(N):
    at = total * (i + 0.5) / N
    c = check.Case(os.path.join(HERE, "engine"), root, "k%02d" % i)
    code, killed, _ = drive(c, at)
    cl = main.client(c.dir)
    lines, v = export.lines(cl, c.dir)
    cl.destroy()
    got = sorted(("launch-done", d["step"], d["role"], d["round"], d["slot"], d["verdict"]) for k, _, _, d in lines if k == "launch-done")
    ids = [l for k, _, l, _ in lines if k == "launch-done"]
    why = []
    if code != 0 or not killed: why.append("exit %s killed %s" % (code, killed))
    if got != exp: why.append("launches differ: %s" % sorted(set(got) ^ set(exp)))
    if len(set(ids)) != len(ids): why.append("launch id twice")
    if v["ended"] != ("done", None): why.append("ended %s" % (v["ended"],))
    if c.strays(): why.append("processes left %s" % c.strays())
    try:
        c.no_overlap()
    except check.Fail as e:
        why.append(str(e))
    bad += bool(why)
    print("kill at %.2fs of %.2fs: %s" % (at, total, "; ".join(why) or "ok"), flush=True)
    c.cleanup()
print("%d of %d passed" % (N - bad, N))
if not bad:
    shutil.rmtree(root, ignore_errors=True)
sys.exit(1 if bad else 0)
