"""Protocol and resume tests of the reconciler prototype (spikes 1 and 4: H1, H4, H5)."""
import json
import os
import signal
import subprocess
import sys
import tempfile
import time
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import reconciler as rc  # noqa: E402

SCHEMA = {"type": "object", "required": ["status"], "properties": {"status": {"enum": ["done", "blocked"]}}}


def make_run(steps):
    d = tempfile.mkdtemp(prefix="rc-")
    with open(os.path.join(d, rc.PLAN), "w") as fh:
        json.dump({"run": "R-T", "steps": steps}, fh)
    return d


def approve(d):
    return rc.approve(d, rc.next_action(d)["digest"])


def events(d):
    return [(e["event"], e.get("step")) for e in rc.read_log(d)]


AGENT = {"id": "A", "kind": "agent", "role": "implement", "brief": "do it", "schema": SCHEMA}


class Protocol(unittest.TestCase):
    def test_nothing_runs_before_approval(self):
        d = make_run([{"id": "S", "kind": "script", "run": ["touch", "x"]}])
        self.assertEqual(rc.next_action(d)["action"], "approve")
        self.assertFalse(os.path.exists(os.path.join(d, "x")))

    def test_approval_is_bound_to_the_plan_digest(self):
        d = make_run([AGENT])
        digest = rc.next_action(d)["digest"]
        with open(os.path.join(d, rc.PLAN), "w") as fh:  # the plan is regenerated after it was shown
            json.dump({"run": "R-T", "steps": [dict(AGENT, brief="something else")]}, fh)
        self.assertFalse(rc.approve(d, digest)["ok"])
        self.assertEqual(rc.next_action(d)["action"], "approve")

    def test_script_steps_run_natively_and_are_logged(self):
        d = make_run([{"id": "S", "kind": "script", "run": ["sh", "-c", "echo out; exit 0"]}])
        approve(d)
        self.assertEqual(rc.next_action(d)["action"], "done")
        done = [e for e in rc.read_log(d) if e["event"] == "script_done"][0]
        self.assertEqual((done["cmd"], done["exit"], done["output"]), (["sh", "-c", "echo out; exit 0"], 0, "out\n"))
        with open(os.path.join(d, done["output_file"])) as fh:
            self.assertEqual(fh.read(), "out\n")
        self.assertTrue({"cwd", "seconds", "output_sha256"} <= set(done))

    def test_failed_gate_stops_the_run(self):
        d = make_run([{"id": "G", "kind": "script", "run": ["false"]}, dict(AGENT, after=["G"])])
        approve(d)
        out = rc.next_action(d)
        self.assertEqual((out["action"], out["code"], out["step"]), ("stop", "GATE_FAILED", "G"))
        self.assertNotIn(("dispatched", "A"), events(d))

    def test_next_is_idempotent(self):
        d = make_run([AGENT])
        approve(d)
        first, second = rc.next_action(d), rc.next_action(d)
        self.assertEqual(first["token"], second["token"])
        self.assertEqual(events(d).count(("dispatched", "A")), 1)

    def test_report_requires_the_open_token(self):
        d = make_run([AGENT])
        approve(d)
        rc.next_action(d)
        self.assertFalse(rc.report(d, "A", "forged", {"status": "done"})["ok"])
        self.assertEqual(rc.next_action(d)["action"], "agent")

    def test_core_validates_structured_output(self):
        d = make_run([AGENT])
        approve(d)
        token = rc.next_action(d)["token"]
        bad = rc.report(d, "A", token, {"status": "maybe"})
        self.assertFalse(bad["ok"])
        self.assertIn("$.status: must be one of ['done', 'blocked']", bad["errors"])
        self.assertFalse(rc.report(d, "A", token, "not json")["ok"])
        self.assertTrue(rc.report(d, "A", token, '{"status": "done"}')["ok"])  # JSON text is accepted

    def test_completed_step_is_never_redispatched(self):
        d = make_run([AGENT])
        approve(d)
        token = rc.next_action(d)["token"]
        self.assertTrue(rc.report(d, "A", token, {"status": "done"})["ok"])
        self.assertFalse(rc.report(d, "A", token, {"status": "done"})["ok"])
        self.assertEqual(rc.next_action(d)["action"], "done")
        self.assertEqual(events(d).count(("dispatched", "A")), 1)


class Regeneration(unittest.TestCase):
    def test_regenerated_plan_keeps_completed_steps(self):
        d = make_run([AGENT])
        approve(d)
        self.assertTrue(rc.report(d, "A", rc.next_action(d)["token"], {"status": "done"})["ok"])
        with open(os.path.join(d, rc.PLAN), "w") as fh:  # regenerated on resume, with a new step (PR-03)
            json.dump({"run": "R-T", "steps": [AGENT, dict(AGENT, id="B", after=["A"])]}, fh)
        self.assertEqual(rc.next_action(d)["action"], "approve")  # a new plan needs a new approval
        approve(d)
        self.assertEqual(rc.next_action(d)["step"], "B")  # A is not dispatched again (PR-13)
        self.assertEqual(events(d).count(("dispatched", "A")), 1)

    def test_changed_step_definition_runs_again(self):
        d = make_run([AGENT])
        approve(d)
        rc.report(d, "A", rc.next_action(d)["token"], {"status": "done"})
        with open(os.path.join(d, rc.PLAN), "w") as fh:
            json.dump({"run": "R-T", "steps": [dict(AGENT, brief="a different brief")]}, fh)
        approve(d)
        self.assertEqual(rc.next_action(d)["step"], "A")


class FakeAdapter:
    """In-memory port double: reports only from the given attempt on."""
    name = "fake"

    def __init__(self, report_from=1, output=None):
        self.report_from, self.output, self.calls = report_from, output or {"status": "done"}, 0

    def run(self, dispatch, workdir, run_dir, permissions, timeout=600):
        self.calls += 1
        if dispatch["attempt"] >= self.report_from:
            rc.report(run_dir, dispatch["step"], dispatch["token"], self.output)
        return type("R", (), {"exit": 0, "usage": {}, "seconds": 0.0})()


class Driver(unittest.TestCase):
    def test_lost_dispatch_is_retried_with_a_new_token(self):
        import drive
        d = make_run([AGENT])
        approve(d)
        final, ledger = drive.drive(d, d, FakeAdapter(report_from=2), {})
        self.assertEqual(final["action"], "done")
        self.assertEqual([(x["attempt"], x["reported"]) for x in ledger], [(1, False), (2, True)])

    def test_attempt_budget_stops_the_run(self):
        import drive
        d = make_run([AGENT])
        approve(d)
        final, ledger = drive.drive(d, d, FakeAdapter(report_from=99), {})
        self.assertEqual((final["action"], final["code"]), ("stop", "ATTEMPTS_EXHAUSTED"))
        self.assertEqual(len(ledger), 3)


class Resume(unittest.TestCase):
    """Hard stops: the process dies, then a fresh process recomputes the state from disk."""

    def cli(self, *args, **kw):
        return subprocess.run([sys.executable, os.path.join(HERE, "reconciler.py"), *args], capture_output=True, text=True, **kw)

    def test_kill_during_a_script_step_reruns_only_that_step(self):
        d = make_run([
            {"id": "S1", "kind": "script", "run": ["sh", "-c", "echo one >> trace"]},
            {"id": "S2", "kind": "script", "after": ["S1"], "run": ["sh", "-c", "echo two >> trace; [ -f fast ] || sleep 30"]},
            {"id": "S3", "kind": "script", "after": ["S2"], "run": ["sh", "-c", "echo three >> trace"]}])
        approve(d)
        proc = subprocess.Popen([sys.executable, os.path.join(HERE, "reconciler.py"), "next", d], start_new_session=True)
        trace = os.path.join(d, "trace")
        for _ in range(200):  # wait until S2 is running and has written its line (it then sleeps)
            if os.path.exists(trace) and "two" in open(trace).read():
                break
            time.sleep(0.05)
        os.killpg(proc.pid, signal.SIGKILL)  # hard stop of the core and of the running script
        proc.wait()
        open(os.path.join(d, "fast"), "w").close()  # same plan and digest; the rerun just does not sleep
        out = self.cli("next", d, timeout=60)
        self.assertEqual(json.loads(out.stdout)["action"], "done")
        with open(os.path.join(d, "trace")) as fh:
            self.assertEqual(fh.read().split(), ["one", "two", "two", "three"])
        self.assertEqual(events(d).count(("script_done", "S1")), 1)

    def test_kill_after_report_does_not_replay_the_agent_step(self):
        d = make_run([AGENT, {"id": "S", "kind": "script", "after": ["A"], "run": ["true"]}])
        approve(d)
        token = json.loads(self.cli("next", d).stdout)["token"]
        json.loads(self.cli("report", d, "A", token, '{"status": "done"}').stdout)
        # the process that recorded the report is gone; a new one takes over
        self.assertEqual(json.loads(self.cli("next", d).stdout)["action"], "done")
        self.assertEqual(events(d).count(("dispatched", "A")), 1)

    def test_kill_while_an_agent_works_returns_the_same_dispatch(self):
        d = make_run([AGENT])
        approve(d)
        first = json.loads(self.cli("next", d).stdout)
        again = json.loads(self.cli("next", d).stdout)  # after a restart of the core
        self.assertEqual((again["action"], again["token"], again["attempt"]), ("agent", first["token"], 1))

    def test_complete_json_without_newline_is_torn_too(self):
        d = make_run([AGENT])
        approve(d)
        token = rc.next_action(d)["token"]
        rc.report(d, "A", token, {"status": "done"})
        path = os.path.join(d, rc.LOG)
        with open(path, "rb+") as fh:  # the newline of the last line never reached the disk
            data = fh.read()
            fh.truncate(len(data) - 1)
        self.assertEqual(rc.next_action(d)["token"], token)  # reader and repair agree: the report did not happen
        self.assertTrue(rc.report(d, "A", token, {"status": "done"})["ok"])
        self.assertEqual(rc.next_action(d)["action"], "done")

    def test_torn_last_line_is_ignored(self):
        d = make_run([AGENT])
        approve(d)
        token = rc.next_action(d)["token"]
        with open(os.path.join(d, rc.LOG), "a") as fh:
            fh.write('{"event": "reported", "step": "A", "tok')  # power cut in the middle of a write
        self.assertEqual(rc.next_action(d)["token"], token)
        # the next append cuts the torn line first, so the new event stays readable
        self.assertTrue(rc.report(d, "A", token, {"status": "done"})["ok"])
        self.assertEqual(rc.next_action(d)["action"], "done")


if __name__ == "__main__":
    unittest.main()
