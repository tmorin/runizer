#!/usr/bin/env python3
"""Headless driver: the core drives a run end to end through an agent-execution port (spikes 2-3).

Loop: ``next_action``; on ``agent``, hand the dispatch to the adapter, then trust only the
progress log (did a valid ``report`` land?). A dispatch that ends without a report is retried
by the reconciler's attempt budget; nothing the harness prints is taken as a result.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import reconciler  # noqa: E402


def drive(run_dir, workdir, adapter, permissions, max_dispatches=10, ledger=None):
    ledger = ledger if ledger is not None else []
    for _ in range(max_dispatches):
        action = reconciler.next_action(run_dir, workdir)
        if action["action"] != "agent":
            return action, ledger
        result = adapter.run(action, workdir, run_dir, permissions)
        _, st = reconciler.state(reconciler.load_plan(run_dir), reconciler.read_log(run_dir))
        reported = st[action["step"]]["status"] == "done"
        ledger.append({"step": action["step"], "attempt": action["attempt"], "harness": adapter.name,
                       "exit": result.exit, "reported": reported, "usage": result.usage, "seconds": result.seconds})
        if not reported:
            # close the dispatch so that the next call opens a new attempt with a new token
            plan = reconciler.load_plan(run_dir)
            step = next(s for s in plan["steps"] if s["id"] == action["step"])
            reconciler.append(run_dir, {"event": "dispatch_lost", "step": action["step"], "attempt": action["attempt"],
                                        "digest": reconciler.plan_digest(plan), "step_hash": reconciler.step_hash(step)})
    return {"action": "stop", "code": "DISPATCH_BUDGET"}, ledger


if __name__ == "__main__":
    print(json.dumps(sys.argv))
