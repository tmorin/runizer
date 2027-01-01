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
| EN-02 | S | **Each change is a line.** When a decision changes several things, a stop between two of its lines leaves a state that the rules expect: the rest is decided again, and the end is the same |
| EN-03 | S | **A result is used once.** An accepted result, a refusal, an answer or a join waits until it is used. That it was is worked out from the lines that follow it |
| EN-04 | S | What does not wait for anything else is started in the same turn. The engine then sleeps until something ends, something is asked, or a time comes (section 5) |
| EN-05 | S | When there is nothing to do, nothing moves, no question is open, there is no pause and the wave is not closed, it is a defect: the work stops with the state in its message. It never waits in silence |

## 2. Order

When several things are possible, in this order:

1. the results that wait, in the order in which they ended;
2. a join under way, then the next one, in the order of the roadmap;
3. the first of the roadmap among the runs that can start or resume (WV-41), with its lane (WV-77);
4. the next task of a run (RN-40).

## 3. What moves at the same time

**Only the runs of a lane,** each in its copy, up to `parallel.runs`. Everything else is done one after the other: the steps of a wave, the tasks of a run (S-134), a run outside a lane. A question open stops only what depends on it.

| Id | Who | Requirement |
| --- | --- | --- |
| EN-20 | S | In one folder, one thing at a time: a launch, tests, a join, an action, a commit |
| EN-21 | S | A run that joins keeps the folder of the wave from its join to its commit, retrospective and closing included (WV-71). The others of its lane go on in their copies. If it becomes `waiting` in the meantime, or goes back to its code (WV-72), its work is set aside and the folder is given back |

## 4. After a stop

A **cut** is a kill, a crash or a machine switched off; a question and a pause stop the work at a line (CG-91). After any of them, before anything new:

1. take the lock (CG-06, CG-8D); read the journal, ending the line that was cut (CG-04);
2. stop what is still alive: git ends what it had begun, or after ten seconds the start is refused and names it, before the lock is taken; every process that bears the mark of a launch of this wave (CG-16), except an action that cannot be undone, which bears a mark of its own: the start waits until it has ended, however long, and nothing else is looked at nor begun before (CG-65);
3. if the work is over, move no file. Otherwise, after a cut, look for the commit or the branch that was being made (EN-35); then, if the project is elsewhere or in a merge, pause (CG-91): nothing of it is moved, its index included;
4. after a cut, put the files back (CG-90); after a line of stop, sort out what the human changed (CG-89). A wait for the harness ends by this last step;
5. write `resumed`, that says if the human closes the work, and go on with section 1: a work closed begins nothing more, gives up its runs, puts aside what is not finished (WV-51), and a wave goes to its closing (WV-13). One that is already closing goes on with its closing. An answer is written before that, just after step 1 (CG-64). A command cut before it is refused or taken says so: it is typed again.

| Id | Who | Requirement |
| --- | --- | --- |
| EN-35 | S | **Two actions only are looked for in git before they are made again.** **The commit,** when the journal ends on the line that ends the run or the wave: by its last line (CG-84), from where the run started to where the branch is. Found, it is compared, and not the folder, with what was verified, and no file is put back; if it differs, a hook changed it (RN-72). Not found, the files are put back as they were verified, and it is made. **The branch,** when the code is about to begin: by its name, at the commit of the start, whether the project is on it yet or not. Found, the project goes on it. A project moved by one of these two is not elsewhere |
| EN-36 | S | **An action that cannot be undone is never guessed:** once it has ended, its line is written before anything else may stop the work, even if it moved the project; its exit, when Runizer ended before it, is said not known, and the human is asked (CG-65), with the place of what it printed, shown in a terminal only (RN-46) |
| EN-37 | S | **Everything else is done again.** A result compared is judged again; a page, a message to the human are simply done once more. So is this section, if it is cut. A push is not, after a stop around the last commit: "not pushed" is said (WV-81) |
| EN-32 | S | With or without stops, even while these rules are applied, the wave ends in the same way: no commit made twice, no action done without its yes, nothing accepted lost. An action may be asked about once more, a message sent twice |
| EN-34 | S | After a defect of Runizer (`defect.txt`), or with a journal that no rule can read, nothing is repaired. `start` says what failed and leaves everything as it is; launched once more, it tries again |

| EN-38 | S | **An agent never writes the state.** The journal is in the folder of the project, so an agent could write there: it is compared before each action with what the working process wrote. If it differs, it is put back first, then the work stops, as after a defect (FM-53): otherwise the next `start` would believe the wrong lines. After a stop, the next program compares it with the mark kept in `local/`: a git that went back to an older journal is refused, by name |
| EN-39 | S | **Nothing is left behind.** When a launch or a pass of tests ends, even well, what still bears its mark is killed, then the files are compared. A file that git follows, or that the work made, and that the tests changed is put back, saved first (CG-8A) and named on the page: it is neither work nor a foreign change. This holds before the code too, and for what an action that cannot be undone changes of these files: what is committed is what was verified. A test command found by an agent, in this work or before, that does so at its try goes back to its author once for these files (CG-1A): the tests may be green on what no commit holds. Given again, it is kept, and the page names these files. The other files that the tests changed may be of the human: they are copied, said, and left (CG-88). One that an agent then writes again and does not name, by running the tests for instance, is put back, with a copy |

## 5. Times

| What | How long | Then |
| --- | --- | --- |
| Launch of an agent without a step | 30 minutes | stopped, as cut; the second time, paused (CG-16) |
| Tests | CG-AG | CG-AG |
| Between asking a silent launch to stop and killing it (CG-16) | 5 seconds; at a pause, and for the tests, none | killed, with all that bears its mark |
| Command that tells the human | 10 seconds (CG-6C) | stopped |
| Harness unavailable | 30 minutes (CG-92) | tried again |

| Id | Who | Requirement |
| --- | --- | --- |
| EN-40 | S | While a harness unavailable is waited for (CG-92), the clock is looked at every minute, never one long timer: the time when the machine slept counts too. That sleep counts neither as work, nor as a launch without a step |

## 6. It always ends

Without the human, the number of launches is bounded: each loop has its maximum (CG-40), and a new count comes only from a direction of the diagnosis, which CG-53 bounds, a run added (three, WV-66), a split, a return or a full form, once each. A rule that adds another new count says why the work still ends. An answer of the human starts the counts again (CG-54): each time is their choice.

## 7. What was tried

`spikes/trials/engine/`: a model of the two tables of states, with agents that answer by chance, a human who answers by chance, and a program killed anywhere. No token.

- **10 000 waves, 435 987 launches, 131 427 stops** (`node play.mjs 5000 10001`, then `20001`): all closed. Never twice the same commit, nor two writers in a folder, nor an action done more often than it was allowed, nor a launch during a pause; the state read again from the lines is always the same. The longest wave without a limit of cost has 257 launches.
- **Does the trial see a fault?** Thirteen were put in one by one, and each was seen, one of them by a crash of the trial. At first, five were not: the trial had to be made harder. A fresh reader then found one more in the model itself, which gave the folder back too early after a join (EN-21); it is corrected, and now looked for.
- **Before S-158:** this model still holds the ten causes and the one repair run; it is played again on the new tables before the third step of the roadmap is coded.
- **What it taught:** the first model wrote a decision in several lines, and waves stayed stuck between two of them: EN-02 comes from it, and Runizer is tried with a stop after every line (DR-12). The rule that a run waits for a run added without *depending* on it (WV-66) was confirmed: a model where they *depended* on it left three waves in ten thousand stuck. Without CG-53, or with a "human" who says "go on" each time, waves never end.
- **Runizer keeps its own engine** (S-89, to be looked at again with waves and parallel runs): on this model, some 170 lines hold the rules of the wave, of the run and of the lanes. The settling is beside them, much simpler than the real one.

**Not in the model:** real files, git and processes (tried apart, for one run, in the other trials); foreign changes; the origin; `pause`; the limits; work set aside; several repositories; the repair of the tests; `close` given as a command; a kill during the settling. Each has a row or a story here, not a proof.

**A whole light run with the real Claude Code** (`spikes/trials/light-run/`, S-136), twice on four needs, 2026-12-23:

| Need | End |
| --- | --- |
| a bug | commit, after 4 launches and 73 s |
| an option; killed in the middle of the code, while the human changes two files | another agent finishes the work; one commit; the file nobody planned is left alone, the planned one is committed and named |
| something already true | 3 launches, 31 s, no commit |
| a new format of data | said to be full by the first launch; the trial stops there |

Three rules proved their use, the last one replaced since (S-187). The verification caught a check held as proved before any code (CG-A0, corrected since). The "once more" of CG-15 repaired a result in the wrong form. The time of the last sign of the launch cut, with the plan, told the work from the changes of the human. **Not seen:** a rework asked by the reviewer for a real defect of the code, a file removed by the human during the stop, a quota, knowledge written (nothing was judged worth it, in the five runs that went that far). The project is very small, and only one model was used.

## 8. Stories to test

| Story | Expected |
| --- | --- |
| Killed at each kind of moment (DR-12), and while the rules of section 4 are applied | EN-32 |
| Killed between the line that ends a run and its commit | one commit |
| Killed during an action that cannot be undone, dead or still moving | never done again without a yes; asked with its output |
| An agent cut in the middle of a task | its files are put back, with a copy that is named; another one does the task |
| The human changes a file after a pause or a question | nothing undone; the file is named on the page |
| The human changes a file while an agent works, then a pause or a cut; or after a cut | put back, with a copy; named by `start` and on the page |
| A hook of the project changes files, then the program is killed | the commit found, and RN-72 if it is not what was verified; not found, the files put back and the commit made |
| A launch that kills the program each time | nothing starts again by itself; the third `start` says that it is the third |
| Two runs of a lane ready to join | one after the other; the second on the state left by the first |
| The run that joins asks a question | its work is set aside, the next one joins |
| The run added is split, then its last part is given up | the runs that waited go on |
| The tests rewrite a file of the project, and leave a server running | the file put back and named; the server killed; no pause |
| The machine sleeps two hours during a launch | the launch is not stopped for this reason |
| `close` is asked while three launches move | nothing new starts; they are stopped, their work set aside; then the closing |

## 9. Identifiers no longer used

EN-10, EN-22, EN-30, EN-31, EN-41, EN-50 (S-132): said elsewhere, or part of EN-35 to EN-37. EN-06, EN-11, EN-33, EN-51 (S-185): one way to stop makes them useless.

## 10. Chosen here

Not settled before, open to correction:

- The order of section 2.
- 5 seconds before a silent launch is killed.
- An agent cut is followed by a new launch, never by the same session continued: one way only, for every harness.
