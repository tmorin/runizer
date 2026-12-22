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

## 2. Tried with a real model (S-80)

Claude Code 2.1.356, a small model, Linux, in a cloud session, with the login of the harness. Five short launches, in temporary folders.

| Question | Requirement | Result |
| --- | --- | --- |
| Does a real launch return the form asked? | CG-12 | yes, and the file is written |
| Does the session continue, for a result to correct? | CG-15 | yes, same session, new form. The context was written again in full instead of being read from the cache (tried once, with another form and other tools) |
| Are refusals seen? | CG-19 | as with the simulated model: a rule that refuses is seen, a tool taken away is not |
| Is a launch stopped with all it started? | CG-16 | yes, in under one second, nothing left |
| Is the state of the quota given before the limit is reached? | CG-92 | **yes, at each launch**: allowed or not, the share used of the five-hour and seven-day windows, and the time each one starts again |
| What does a launch cost before any work? | CG-70 | each request to the model carried about 24 000 tokens of context, in one session, mostly read from the cache after the first. What they are made of, and what a second launch reads from the cache, is not known |

**Each case was tried once,** with a small model, in empty folders, far from the limit of the quota. Whether the state of the quota allows a pause before the limit is therefore to be tried. The number of launches counts, but how much is not known.

Counted from the specifications, without rework: 4 to 5 launches for a light run, 9 to 10 for a full run of three tasks, 36 to 41 for a wave of three such runs.

## 3. Still open

- What the 24 000 tokens are made of, and what the cache keeps from one launch to the next.
- The restore point on a large repository, and its time; the trial puts back every file, not only those changed.
- A process that clears its environment loses the mark of the launch.
- The machine of the operator, and macOS: the same script can be run there.
- The message of a quota really used up: to be kept the first time it happens.
- OpenCode (S-76): stop, result, refusals, continued session.
- Long real launches, and what happens when the context is compacted: with the first part delivered.
