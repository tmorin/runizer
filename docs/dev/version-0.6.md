---
id: PLAN-0.6
type: plan
status: accepted
concern: In which small changes does Runizer stop running all the tests when less proves as much?
---

# Version 0.6, its first package: only the tests that serve

The plan of WP-16 (`../roadmap.md`, section 4), made first in 0.6 (S-190). The other packages of 0.6 get their plan after it. It is removed once the version is finished.

**At the end:** a state already tested is not tested again, and the page names the slowest tests.

## 1. What was really seen

The wave on ArchiCode (`../../spikes/trials/calm/night.md`), five suites, 6 h 48:

| Where the time went | About |
| --- | --- |
| Agents | 316 min |
| 8 long passes of the tests: the start, one try, five verifications, the closing | 68 min |
| 35 passes of the checks | 20 min |

**The tests are about a fifth of the time.** The closing tested again a state that the last verification had tested: 9 min that change 1 saves. Partial passes would have saved at most about 18 min more, on the two verifications that followed a short repair: the three others came after long work and stay complete (CG-A3).

## 2. The changes, in order

One change, one reading by a fresh agent, one commit (DR-20, DR-21). The program works after each one.

| # | Change | Main rules | Seen when |
| --- | --- | --- | --- |
| 1 | **A state is not tested twice** | CG-A4 | a closing after a verification runs no test |
| 2 | **The page names the slowest tests.** The total times are already said | CG-AH | the page of a wave gives them |

**Put off, until a project with slow tests and short works shows the need:** partial or complete, the clock and the debt, which run broke a test (CG-A1, CG-A3, CG-A5, CG-A6, CG-A9, CG-AB). The last also needs a run added to repair another (WP-29).

## 3. What could go wrong

| Risk | Then |
| --- | --- |
| A test reads a file of `.runizer/` or of knowledge, left out of the state | the settings or the check name it (CG-A4) |

## 4. The package is finished when

The checks are green with Node 24 and 26, each rule above has its test, and a wave with the false harness shows a closing that runs no test. No real launch is needed.
