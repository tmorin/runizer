---
id: ANA-20261222-TRIALS
type: analysis
status: draft
authority: decision-support
concern: What do small trials show that paper could not?
---

# Trials before the application

Allowed by S-75. Each trial answers one question; it removes options, it does not choose. The harnesses change often: a fact holds for the version named.

## 1. Tried here, without tokens (Linux, git 2.43, Claude Code 2.1.356, simulated model)

| Question | Requirement | Result | Trial |
| --- | --- | --- | --- |
| Is a launch stopped with all it started? | CG-16 | KILL on the group: **no**, 4 processes of 5 go on. TERM to the harness: yes, in under 2 seconds, even for a process that left the group and ignores TERM. A mark put in the environment of the launch finds every process it started | `stop.py` |
| Can a restore point be invisible and exact? | CG-85, CG-86 | Under a ref: visible, and changes line endings. Private store of objects: invisible, still changes line endings. Private store without the filters of git: **invisible and exact**; what the operator had staged is kept | `restore_point.py` |
| Is a result in a form obtained, then a second one by continuing the session? | CG-12, CG-15 | yes, both, in the same session | `real_claude.py result` |
| Is the cost given usable? | CG-70 | After a continued session, the cost given is that of the **whole session**, while the tokens are those of the launch: the cost is to be computed from the tokens | same |
| Is a refusal by a rule seen? | CG-19 | yes, an event and a list in the result. A tool taken away entirely leaves no trace: the model never sees it | `real_claude.py refusal` |
| What remains of a launch that was stopped? | CG-70 | no final result: the figures are partial | `real_claude.py stop` |

## 2. To be tried by the operator, with a real model (S-76)

`python3 spikes/trials/real_claude.py`, in a plain terminal. Five short launches of a small model, in a temporary folder.

| Question | Requirement |
| --- | --- |
| Does a launch work with the login and the set-up of the human, and return the form asked? | CG-12 |
| Does the session continue, for a result to correct? | CG-15 |
| Are refusals seen in the same way? | CG-19 |
| Is a launch stopped with all it started, on this system? | CG-16 |
| Is the state of the quota given before the limit is reached? | CG-92 |

## 3. Still open

- The message of a quota really used up: to be kept the first time it happens.
- OpenCode (S-76): stop, result, refusals, continued session.
- Long real launches, and what happens when the context is compacted: with the first part delivered.
