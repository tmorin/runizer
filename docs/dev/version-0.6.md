---
id: PLAN-0.6
type: plan
status: accepted
concern: What is the least that Runizer must do about what cannot be undone?
---

# Version 0.6, its third package: what cannot be undone

The plan of WP-07 (`../roadmap.md`, section 4). WP-16 and WP-15 are done in part: their rest waits for a need (S-191, S-192). It is removed once the version is finished.

**At the end:** when the harness refuses an action, Runizer no longer only says to allow it; and the project says where the protection is.

## 1. What was really seen

**The need was never met.** No action that cannot be undone in the 33 real works counted for S-185, nor in the trials told since. This proves little: the trials ran on copies with nothing live behind them.

| Today | |
| --- | --- |
| The briefs of the plan hand back if the work needs such an action; every brief says that a light run has none | Runizer does none itself, but the push of S-193 |
| An agent has the rights of the operator, without a sandbox (`../decisions.md`, end) | **no script of Runizer can stop it.** The deny rules of the harness are the protection, and they do not see what a script run by `node` or `npm` does |
| When the harness refuses, Runizer says to allow it in its settings (CG-B9); it knows the tool and the program only, not what the action does | for an action that cannot be undone, this is bad advice |

## 2. The change

One change, one reading by a fresh agent, one commit (DR-20, DR-21).

| # | Change | Main rules | Seen when |
| --- | --- | --- | --- |
| 1 | **The advice on a refused command says too:** if it cannot be undone, do not allow it: do it yourself, `close` this work, and start again saying that it is done (a paused work takes no answer). The README says in one sentence that the deny rules of the harness are the protection, and what they miss | CG-B9 | a test on the text |

**Put off, until a real work meets such an action:**

| What | Why |
| --- | --- |
| A rule in the brief of the agents that write code; an action left to the human while the work goes on without it (WV-44) | no case to try it on (DR-17); an action found after the objective has no place to be left out yet |
| The question before the action, the yes typed, the action done once by the script, `allow` and `never` (CG-65, CG-67, CG-6G, CG-6H, RN-35, RN-45, RN-46, EN-36) | the dearest part, and it lets the script do harm. To type one command costs the human less |

## 3. The package is finished when

The checks are green with Node 24 and 26. The roadmap says WP-07 in part; SC-04 is not reached. **No real launch, 0 $.**
