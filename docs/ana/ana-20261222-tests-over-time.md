---
id: ANA-20261222-TESTS-OVER-TIME
type: analysis
status: draft
authority: decision-support
concern: Which tests are run, and when, so that a run does not take hours as the project grows?
viewpoint: Business Process Cooperation
---

# Tests that grow

Raised by the operator on 2026-12-22: tests grow run after run and wave after wave. If everything is run every time, a run ends up taking hours, even days. **Settled (S-47): what is
verified, and when, is chosen.** How it is chosen, below, is a recommendation.

## 1. The problem

The design ran all the tests at the start, at each verification, after each merge of the origin and at the closing. With a suite of one hour and a wave of eight runs, that is
at least ten hours of tests, returns to the code not counted. The suite also grows by itself: each run adds its tests.

Running less has a price: an error is seen later. The answer is to run **what concerns the change** at once, and **everything** at chosen moments.

## 2. What is run, and when

| Moment | What is run |
| --- | --- |
| A task | its own check, and the tests it wrote or changed |
| Verification of a run | the checks of the run, and the **related** tests: those the change can break. Among the criteria already met, only those the change can break |
| Origin taken in | the tests related to what came in and to what the wave changed |
| **Full pass** | all the tests and all the criteria already met |

**A full pass takes place:**

1. at the closing of the wave, always;
2. at the verification of a run whose change has a wide effect (a dependency, the build, the configuration of the tests, code used everywhere);
3. before an action that cannot be undone;
4. at the verification of a run, when the work done since the last full pass has lasted **at least four times as long as the pass itself**.

Point 4 adapts by itself: a suite of two minutes runs at almost every run, a suite of five hours about once every twenty hours of work. Full passes of this kind take at most about a fifth of the time,
whatever the size of the project. No threshold in minutes has to be chosen.

**At the start,** the last full pass is reused if it was made on the same files, that of the closing of the previous wave for instance. If the project has moved, only the tests related to
the difference are run. A full pass is made only when none is known.

## 3. Who says which tests are related

In this order:

1. the command of the project, if it gives one in its settings (many tools know how to find the tests related to a list of files);
2. otherwise the planning names them, and the reviewer of the planning judges the list. A script always adds the tests written or changed by the run.

If nobody can say, the change is treated as having a wide effect. The verdict names what was run: "related tests" or "full pass".

## 4. When a full pass finds an error

Several runs may have been done since the last one. Each run is one commit: a script runs **only the failing tests** on these commits, halving each time, and names the run at fault. If it is the run under way,
it goes back to its code. If it is an earlier one, it is the repair run (S-42), which takes all the failures known at that moment.

## 5. Keeping the suite short

- A run writes the tests of its own change, no more (S-43).
- The duration of the suite, its growth and its slowest tests are measured, and shown on the final page.
- When the suite has become much slower, the closing files a need: "make the tests faster". Runizer never removes a test to save time.
- Later: the full pass runs in a copy of the project while the next run moves on. It belongs with parallel work (S-46).

## 6. The risk accepted

Between two full passes, a run may be "done" while it broke a test nobody thought related. It is seen at the next full pass, at the latest at the closing. The page of a run says which tests were run.
A project that pushes after each run may thus push an error for a while.

## 7. Questions for the operator

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| Q-1 | How often everything? | when the work since the last pass has lasted four times its duration, plus the three fixed moments | it adapts to the project without a setting; the cost is bounded |
| Q-2 | A setting for the related tests? | yes, optional: `related`, next to `run` in `test` | a tool of the project does it better than an agent |
