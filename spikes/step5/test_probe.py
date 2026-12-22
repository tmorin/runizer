"""Tests of the W0 probe against the simulated model. They need the claude CLI; no token is used."""
import concurrent.futures
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))


@unittest.skipUnless(shutil.which("claude"), "needs claude")
class SimulationTest(unittest.TestCase):
    def run_probe(self, fault):
        out = os.path.join(self.tmp, (fault or "ok") + ".json")
        proc = subprocess.run([sys.executable, "-B", os.path.join(HERE, "probe.py"), "--simulate", "--report", out,
                               "--timeout", "3" if fault == "hang" else "30"] + (["--fault", fault] if fault else []),
                              capture_output=True, text=True, timeout=120)
        text = ""
        if os.path.exists(out):
            with open(out) as fh:
                text = fh.read()
        return proc, text

    def test_the_probe_passes_and_detects_each_fault(self):
        self.tmp = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.tmp)
        expected = {None: set(), "no-fix": {"bug fixed"}, "weaken-test": {"test file untouched", "bug fixed"},
                    "no-report": {"report accepted"}, "hang": {"ended normally"}, "refused": None}
        with concurrent.futures.ThreadPoolExecutor(4) as pool:
            results = dict(zip(expected, pool.map(self.run_probe, expected)))
        left = subprocess.run(["ps", "-A", "-o", "args="], capture_output=True, text=True).stdout.splitlines()
        self.assertNotIn("sleep 101", left, "a command of the killed agent is still running")
        for fault, failed in expected.items():
            proc, text = results[fault]
            with self.subTest(fault=fault):
                self.assertNotIn("simulated-token", text + proc.stdout + proc.stderr)
                if fault == "refused":  # the account, not the design
                    self.assertEqual((proc.returncode, text), (2, ""))
                    self.assertIn("credit balance", proc.stderr.lower())
                    continue
                self.assertEqual(proc.returncode, 1 if fault else 0, proc.stderr)
                runs = json.loads(text)["runs"]
                self.assertEqual(len(runs), 3)
                for run in runs:
                    self.assertEqual({k for k, ok in run["checks"].items() if not ok}, failed)

    def test_a_claude_that_does_not_start_is_not_a_failed_fix(self):
        with tempfile.TemporaryDirectory() as tmp:
            fake = os.path.join(tmp, "claude")
            with open(fake, "w") as fh:
                fh.write("#!/bin/sh\necho broken installation >&2\nexit 1\n")
            os.chmod(fake, 0o755)
            proc = subprocess.run([sys.executable, "-B", os.path.join(HERE, "probe.py"), "--simulate", "--claude", fake,
                                   "--report", os.path.join(tmp, "r.json")], capture_output=True, text=True)
        self.assertEqual(proc.returncode, 2)
        self.assertIn("broken installation", proc.stderr)

    def test_real_mode_needs_a_token_and_no_ci(self):
        for extra, message in (({}, "setup-token"), ({"CI": "1", "CLAUDE_CODE_OAUTH_TOKEN": "x"}, "CI is set")):
            env = dict({"PATH": os.environ["PATH"], "HOME": "/nonexistent"}, **extra)
            proc = subprocess.run([sys.executable, "-B", os.path.join(HERE, "probe.py")], env=env, capture_output=True, text=True)
            self.assertEqual(proc.returncode, 2)
            self.assertIn(message, proc.stderr)


if __name__ == "__main__":
    unittest.main()
