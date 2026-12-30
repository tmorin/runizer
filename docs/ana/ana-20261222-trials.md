---
id: ANA-20261222-TRIALS
type: analysis
status: decided
authority: decision-support
concern: What do small trials show that paper could not?
---

# Trials before the application

**Decided, and carried by the specifications, which win since then.** What follows is left as it was.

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
| What does a launch cost before any work? | CG-70 | each request to the model carried about 24 000 tokens of context, in one session, mostly read from the cache after the first. See the next table |

**Each case was tried once,** with a small model, in empty folders, far from the limit of the quota. Whether the state of the quota allows a pause before the limit is therefore to be tried. The number of launches counts less than feared, if they look alike.

Counted from the specifications, without rework: 4 to 5 launches for a light run, 9 to 10 for a full run of three tasks, 36 to 41 for a wave of three such runs.

**Before part 1** (no tokens):

| Question | Result | Trial |
| --- | --- | --- |
| Can what an agent did to git itself be undone: commit, staged file, new branch, stash? | yes, on a small repository: branch, branches and staged files put back as before | `git_moved.py` |
| Which library reads the settings without losing a key? | PyYAML reads the key `on` as `true` and accepts a key given twice; `ruamel.yaml` does neither | `yaml_reading.py` |

**Driven from a harness** (S-91; 2026-12-23, no tokens, from Claude Code):

| Question | Result | Trial |
| --- | --- | --- |
| Does the work go on when the command of the assistant ends? | yes, if Runizer starts its working process apart: the command answers in 0.04 s, and the work was still there at the next commands. Started in the ordinary way, it keeps the command of the assistant busy until the harness puts it in the background | `detached.mjs` |
| Can another command reach it, by a file of request? | yes: read in less than 0.1 s, two at once both kept, stop obeyed, nothing left | same |
| Can commands write straight into the journal while the work goes on, without that folder (P-9)? | yes: six writers at once, some killed, 3 rounds: every line said written is kept, in order; a line cut by a crash spoils only itself. Seen by the work in less than 1 ms. **Simpler: preferred** | `journal_writers.mjs` |
| Can Runizer tell an assistant from a human at the terminal (CG-67)? | yes here: no terminal is attached to a command of the assistant. A convention, not a barrier | same |
| Does the real Claude Code drive it by an MCP server (S-92)? | yes: connected, tools seen, `start` called (simulated model). **The work went on after Claude Code had ended** | `mcp.py`, `mcp_server.mjs` |
| Can a dashboard follow the work without a dependency (S-93)? | yes: a change is on the screen in 0.2 s; another host and any writing are refused | `dashboard/`, removed since: there is no server (S-198) |

**The assistant is woken** (Claude Code, cloud session, 2026-12-23): a command left in the background ended about 100 seconds later, after the turn of the assistant was over; the harness called the assistant again, without the human. The simulated work had failed to start (wrong arguments): the command ended by its limit of time, so only the waking is shown, not the whole chain from the work to the assistant. Not tried in a terminal, nor with OpenCode.

**The whole chain** (S-95; 2026-12-23, no tokens; `chain/`: `runizer.mjs`, `check.mjs`, `harness.py`):

| Question | Result |
| --- | --- |
| Is the assistant woken by the work, without the human? | yes, with the real Claude Code and a simulated model: the human speaks once; the question ends `start`, which wakes the assistant; it answers, launches `start` again; the end wakes it again |
| Does the work survive a `start` killed with its group? | yes; a question opened meanwhile is said at once by the next `start` |
| And if the work itself is killed? | `start` ends and says so; launched again, it goes on from the journal |
| Is an answer lost when it comes as the work ends? | no, 15 times out of 15, and no task was done twice |
| Does a pause for the quota wake the assistant? | no: `start` stays, to the end |

**What it corrected:** an end that nobody was following was never said, `start` being refused; of a question and a pause at the same moment, only one was said; an exit code other than 0 on a question was shown by Claude Code as "failed" (CG-B1, CG-B2). **Not tried:** a `start` stopped by the time limit of the harness, a session in a terminal, OpenCode.

The harness killed with all its group, then its terminal closed: the work started apart goes on. A plain child, even with `nohup`, dies. In a group of processes that ends as a container does, the work dies too.

**The base cost of a launch** (`cost.py`, each case once, launches close in time):

| First request of a launch | Tokens | Of which new |
| --- | --- | --- |
| a launch, with 37 tools | 24 128 | 24 128 |
| the same again, in the same folder | 24 128 | **2** |
| the same in another folder | 24 127 | 7 814 |
| the same folder, **another form of result** | 24 125 | **24 125** |
| the session continued, same form | 24 229 | 103 |
| without the skills | 24 313 | 24 313 |
| six tools only (read, edit, write, shell, two searches) | **8 148** | 8 148 |
| no tool | 3 559 | 2 488 |

The list of tools makes two thirds of the base. The cache serves the next launch only if the tools **and the form of the result** are the same. The model used and the time between two launches count too; not tried.

## 3. Still open

- The restore point on a large repository, and its time; the trial puts back every file, not only those changed.
- A process that clears its environment loses the mark of the launch.
- The machine of the operator, and macOS: the same script can be run there.
- The message of a quota really used up: to be kept the first time it happens.
- OpenCode with a real model. Its stop, result and refusals were tried with a simulated one: `../spec/spec-08-harness.md`.
- Long real launches, and what happens when the context is compacted: with the first part delivered.
