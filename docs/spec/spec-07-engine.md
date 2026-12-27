---
id: SPEC-07
type: specification
status: accepted
concern: How the work moves, stops, starts again and runs in parallel, without losing nor repeating anything
---

# Engine

The tables of states are in `spec-02-wave.md`, section 2, and `spec-03-run.md`, section 1. This page says how one process makes them move, whatever happens. The pieces of the program are in `docs/dev/dev-01-c4.md`.

**In short:** one process reads the journal, computes the state, decides, acts, writes one line, and begins again. It remembers nothing else. Killed at any instant, it starts again from the journal and from what is on disk.

## 1. One turn

| Id | Who | Requirement |
| --- | --- | --- |
| EN-01 | S | A turn: compute the state from the lines; decide what is to be done; do it; write the line. What was decided before is never kept: it is decided again at each line |
| EN-02 | S | **One decision is one line.** When a decision changes several things (a run is `waiting` and its question is open; a run is split and its parts take its place), they are in one line, `decided`. Otherwise a stop between two lines leaves a state that no rule expects |
| EN-03 | S | **A result is used once.** An accepted result, a refusal, an answer or a join waits until a line names it in `uses`. It is not looked at again afterwards |
| EN-04 | S | What does not wait for anything else is started in the same turn. The engine then sleeps until something ends, something is asked, or a time comes (section 5) |
| EN-05 | S | When there is nothing to do, nothing moves, no question is open, there is no pause and the wave is not closed, it is a defect: the work stops with the state in its message. It never waits in silence |
| EN-06 | S | What is asked by a command is treated before any new launch. A `close` or a `give-up` comes before everything else; a run whose commit is already made is `done` |

## 2. Order

When several things are possible, in this order:

1. what is asked by the human, `close` and `give-up` first;
2. the results that wait, in the order in which they ended;
3. a join under way, then the next one, in the order of the roadmap;
4. the first of the roadmap among the runs that can start or resume (WV-41), with its lane (WV-77);
5. the next task of a run (RN-40).

| Id | Who | Requirement |
| --- | --- | --- |
| EN-11 | S | During a pause, results are still taken into account, and the state changes; no launch, test, join, action nor commit starts. A run may then become `waiting`: its question is sent, and its work is set aside at the `resume`, as the human may be working in the folder (CG-93) |

## 3. What moves at the same time

**Only the runs of a lane,** each in its copy, up to `parallel.runs`. Everything else is done one after the other: the steps of a wave, the tasks of a run (S-134), a run outside a lane. A question open stops only what depends on it.

| Id | Who | Requirement |
| --- | --- | --- |
| EN-20 | S | In one folder, one thing at a time: a launch, tests, a join, an action, a commit |
| EN-21 | S | A run that joins keeps the folder of the wave from its join to its commit, retrospective and closing included (WV-71). The others of its lane go on in their copies. If it becomes `waiting` in the meantime, or goes back to its code (WV-72), its work is set aside and the folder is given back |

## 4. After a stop

A **stop** is a kill, a crash or a machine switched off. Before anything new:

1. take the lock (CG-06, CG-8D); read the journal, ignoring a cut line (CG-04);
2. stop what is still alive: every process that bears the mark of a launch of this wave (CG-16), except an action that cannot be undone, which is left to finish;
3. apply the three rules below to what has no line of its end;
4. treat what was asked in the meantime (CG-B5), then go on with section 1.

| Id | Who | Requirement |
| --- | --- | --- |
| EN-35 | S | **A commit is looked for in git,** by its last lines (CG-84): the journal ends on the line that ends the run, and the lock is still there. Found: the folder is freed. Not found: it is made again |
| EN-36 | S | **An action that cannot be undone is never guessed:** the human is asked, with the output already seen (CG-65) |
| EN-37 | S | **Everything else is done again.** A launch goes on with the work begun (CG-90); a result already given is judged again; tests, a push, a file, a message to the human are simply done once more. What moves the files of the project by itself (join, origin taken in, work set aside or taken again, commit with the hooks of the project) takes a restore point first, and starts again from it |
| EN-32 | S | With or without stops, even while these rules are applied, the wave ends in the same way: no commit made twice, no action done without its yes, nothing accepted lost. An action may be asked about once more, a message sent twice |
| EN-33 | S | **Three stops in a row while the same thing moved:** the work is paused, reason `defect`, and the human is told. Otherwise a launch that fills the memory of the machine, for instance, would start again without end |
| EN-34 | S | After a defect of Runizer (`defect.txt`), or with a journal that no rule can read, nothing is repaired. `start` says what failed and leaves everything as it is; launched once more, it tries again |

| EN-38 | S | **An agent never writes the state.** The journal is in the folder of the project, so an agent could write there: it is compared before each action with what the working process wrote. If it differs, it is put back first, then the work stops, reason `defect` (FM-53): otherwise the next `start` would believe the wrong lines |
| EN-39 | S | **Nothing is left behind.** When a launch or a pass of tests ends, even well, what still bears its mark is killed, then the files are compared. A file that git follows and that the tests changed is put back, saved first (CG-8A) and named on the page: it is neither work nor a foreign change. This holds before the code too. A test command found by an agent that does so at its try goes back to its author once for these files (CG-1A): the tests may be green on what no commit holds. Given again, it is kept, and the page names these files. The other files that the tests changed may be of the human: they are copied, said, and left (CG-88). One that an agent then writes again and does not name, by running the tests for instance, is put back, with a copy |

## 5. Times

| What | How long | Then |
| --- | --- | --- |
| Launch of an agent without a step | 30 minutes (CG-16) | stopped, an interruption |
| Tests | CG-AG | CG-AG |
| Between asking a process to stop and killing it | 10 seconds | killed, with all that bears its mark |
| Command that tells the human | 10 seconds (CG-6C) | stopped |
| Harness unavailable, without a time to go on | 30 minutes (CG-92) | tried again |
| `limits.duration` | as set, waiting left out | paused, reason `limit` |

| Id | Who | Requirement |
| --- | --- | --- |
| EN-40 | S | The clock is looked at every minute, never one long timer: a machine that slept does not count the sleep as work, nor as a launch without a step |

## 6. It always ends

Without the human, the number of launches is bounded: each loop has its maximum (CG-40), and a new count comes only from a direction of the diagnosis, which CG-53 bounds, a run added (three, WV-66), a split, a return or a full form, once each. A rule that adds another new count says why the work still ends.

| Id | Who | Requirement |
| --- | --- | --- |
| EN-51 | S | For a run, a question `go-on` that comes back at the same place, the same task, check or document, is not offered "go on" again (`spec-02-wave.md`, section 5): without this, an assistant who always says "go on" makes a wave that never ends. For the steps of the wave, "correct" is always offered: each new turn needs a new answer of the human |

## 7. What was tried

`spikes/trials/engine/`: a model of the two tables of states, with agents that answer by chance, a human who answers by chance, and a program killed anywhere. No token.

- **10 000 waves, 435 987 launches, 131 427 stops** (`node play.mjs 5000 10001`, then `20001`): all closed. Never twice the same commit, nor two writers in a folder, nor an action done more often than it was allowed, nor a launch during a pause; the state read again from the lines is always the same. The longest wave without a limit of cost has 257 launches.
- **Does the trial see a fault?** Thirteen were put in one by one, and each was seen, one of them by a crash of the trial. At first, five were not: the trial had to be made harder. A fresh reader then found one more in the model itself, which gave the folder back too early after a join (EN-21); it is corrected, and now looked for.
- **Before S-158:** this model still holds the ten causes and the one repair run; it is played again on the new tables before the third step of the roadmap is coded.
- **What it taught:** EN-02 comes from it: the first model wrote a decision in several lines, and waves stayed stuck. The rule that a run waits for a run added without *depending* on it (WV-66) was confirmed: a model where they *depended* on it left three waves in ten thousand stuck. Without EN-51, or without CG-53, waves never end.
- **Runizer keeps its own engine** (S-89, to be looked at again with waves and parallel runs): on this model, some 170 lines hold the rules of the wave, of the run and of the lanes. The settling is beside them, much simpler than the real one.

**Not in the model:** real files, git and processes (tried apart, for one run, in the other trials); foreign changes; the origin; `pause --now`; the limits; work set aside; several repositories; the repair of the tests; `close` and `give-up` given as commands; EN-33; a kill during the settling. Each has a row or a story here, not a proof.

**A whole light run with the real Claude Code** (`spikes/trials/light-run/`, S-136), twice on four needs, 2026-12-23:

| Need | End |
| --- | --- |
| a bug | commit, after 4 launches and 73 s |
| an option; killed in the middle of the code, while the human changes two files | another agent finishes the work; one commit; the file nobody planned is left alone, the planned one is committed and named |
| something already true | 3 launches, 31 s, no commit |
| a new format of data | said to be full by the first launch; the trial stops there |

Three rules proved their use. The verification caught a check held as proved before any code (CG-A0, corrected since). The "once more" of CG-15 repaired a result in the wrong form. The time of the last sign of the launch cut, with the plan, told the work from the changes of the human. **Not seen:** a rework asked by the reviewer for a real defect of the code, a file removed by the human during the stop, a quota, knowledge written (nothing was judged worth it, in the five runs that went that far). The project is very small, and only one model was used.

## 8. Stories to test

| Story | Expected |
| --- | --- |
| Killed before and after each line, and while the rules of section 4 are applied | EN-32 |
| Killed between the line that ends a run and its commit | one commit |
| Killed during an action that cannot be undone, dead or still moving | never done again without a yes; asked with its output |
| An agent cut in the middle of a task | another one goes on with the files as they are; what it may not change is put back at the end |
| The human changes a file while the work is stopped | nothing undone; the file is named on the page |
| A hook of the project changes files, then the program is killed | no foreign change; verified again |
| A launch that kills the program each time | paused after the third stop |
| Two runs of a lane ready to join | one after the other; the second on the state left by the first |
| The run that joins asks a question | its work is set aside, the next one joins |
| The run added is split, then its last part is given up | the runs that waited go on |
| The tests rewrite a file of the project, and leave a server running | the file put back and named; the server killed; no pause |
| The machine sleeps two hours during a launch | the launch is not stopped for this reason |
| `close` is asked while three launches move | nothing new starts; they are stopped, their work set aside; then the closing |

## 9. Identifiers no longer used

EN-10, EN-22, EN-30, EN-31, EN-41, EN-50 (S-132): said elsewhere, or part of EN-35 to EN-37.

## 10. Chosen here

Not settled before, open to correction:

- One line per decision, with the parts inside (EN-02).
- The order of section 2.
- A pause after three stops while the same thing moved (EN-33).
- 10 seconds before a process is killed.
- An agent cut is followed by a new launch, never by the same session continued: one way only, for every harness.
