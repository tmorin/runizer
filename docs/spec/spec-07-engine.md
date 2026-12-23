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
| EN-06 | S | What is asked by a command is treated before any new launch. A `close` or a `give-up` comes before everything else; a run whose commit is already made is first written `done` |

## 2. Order

When several things are possible, in this order:

1. what is asked by the human, `close` and `give-up` first;
2. the results that wait, in the order in which they ended;
3. a join under way, then the next one, in the order of the roadmap;
4. the first of the roadmap among the runs that can start or resume (WV-41), with its lane (WV-77);
5. the tasks of a run (RN-40, RN-47).

| Id | Who | Requirement |
| --- | --- | --- |
| EN-10 | S | The order depends only on the journal: the same journal gives the same decision |
| EN-11 | S | During a pause, results are still taken into account, and the state changes; no launch, test, join, action nor commit starts. A run may then become `waiting`: its question is sent, and its work is set aside at the `resume`, as the human may be working in the folder (CG-93) |

## 3. What moves at the same time

| | At the same time as |
| --- | --- |
| The steps of a wave, the closing | nothing |
| A run outside a lane | nothing: one run at a time in the folder |
| Runs of a lane, each in its copy | each other, up to `parallel.runs` |
| Tasks of a lane, in the folder of their run | each other, up to `parallel.tasks` for the whole wave. Each run moving always has one task; the number bounds the others, given in the order of the roadmap |
| A join, an action, a commit, taking in the origin | nothing that writes or tests in the same folder |
| A question open | everything that does not depend on it |

| Id | Who | Requirement |
| --- | --- | --- |
| EN-20 | S | In one folder, only one thing writes, except the tasks of a lane, which share no file (RN-30). Tests and reviews of a folder count as reading it: nothing writes there meanwhile |
| EN-21 | S | A run that joins keeps the folder of the wave from its join to its commit, retrospective and closing included (WV-71). The others of its lane go on in their copies. If it becomes `waiting` or `blocked` in the meantime, or goes back to its code (WV-72), its work is set aside and the folder is given back |
| EN-22 | S | A run that waits for the repair run does not depend on it (WV-66): it goes on when the repair run, or the last of its parts, reaches any end state, `given-up` included |

## 4. After a stop

A **stop** is a kill, a crash or a machine switched off. In this order, before anything new:

1. take the lock; a dead process loses it (CG-06, CG-8D);
2. read the journal; a cut line is ignored and named (CG-04);
3. **stop what is still alive:** every process that bears the mark of a launch of this wave (CG-16), except an action that cannot be undone: it is left to finish, and its output goes with the question (CG-65);
4. settle each effect that may have been made without its line, with the table below;
5. compare the files with those of the last line (CG-88);
6. treat what was asked in the meantime (CG-B5), then go on with section 1.

**How each effect is found again.** "Before" and "after" say where its lines are written.

| Effect | Lines | Was it done? Look at | If not, or only half |
| --- | --- | --- | --- |
| Launch of an agent, tests | before and after | the line of its end; for one that is `lost`, the line `undone` | `lost`, then files saved, put back, `undone`, done again (CG-90). Not a round, nor an interruption |
| Result accepted | after | `results/<launch>.json`, with its hash | judged again, from what `raw/<launch>/` holds |
| Restore point | with the launch | its files, complete | taken again |
| Branch made | after | the branch, and the commit where it starts | made again; elsewhere, the start is refused (FM-31) |
| Commit | after | the last lines of the commits since the last one known (CG-84) | made again. A restore point is taken before a commit: files that differ from it were changed by the hooks of the project, not by the human, and are verified again (RN-72) |
| Push | after | the branch on the server | pushed again; refused: WV-81 |
| Work set aside, put back | after | the tip of `runizer-local/<run>`, against the one of its last line `set-aside` | set aside, the tip has moved: the work is safe, only the folder is put back; it has not: from the beginning. Put back: the folder goes back to the last commit, then again |
| Copy made, removed | after | the list of the worktrees of git | half made: removed, then made again |
| Join | before and after | nothing: without its line `joined`, it was not done. A join makes no commit: that of the run comes later | the folder is put back, foreign changes excepted, then done again |
| Origin taken in | after | a commit of kind `merge` whose second parent is the origin | the folder is put back, then done again. The same to undo it (WV-49) |
| Operation of knowledge, need filed | after | the file, compared with what the operation gives | written again: the same content twice changes nothing |
| Action that cannot be undone | before and after | **nothing: it is never guessed** | the human is asked (CG-65), with the output already seen |
| Message to the human | after | nothing | sent again: twice is better than never |
| Measures | with a commit | the lines of the file, by wave and launch | the missing ones are added |
| `local/tests/<repository>.json` | none | nothing | made again from the journal |
| `prepare`, trial of two copies (WV-76) | after | nothing | the copies are removed, and it is done again |
| Restore points removed, locks | none | nothing | removed at the next `start`; a dead process loses its locks |
| Page, status | none | nothing | made again from the journal |

| Id | Who | Requirement |
| --- | --- | --- |
| EN-30 | S | Each effect of the program has its row in this table. An effect without a row is not added |
| EN-31 | S | Settling can itself be cut anywhere, and is then done again from the first point |
| EN-32 | S | The same work without a stop and with stops gives the same final state, commits and answers asked, apart from the launches `lost`. An action may be asked about once more |
| EN-33 | S | **Three stops in a row while the same thing moved** (same run, task and activity; or the same join, commit or taking in of the origin), whatever else has ended in between: the work is paused, reason `defect`, and the human is told. Otherwise a launch that kills the machine, by its memory for instance, would be started again without end |
| EN-34 | S | After a working process ended by a defect (`defect.txt`), or with a journal that no rule can read, nothing is settled nor repaired. `start` says what failed and leaves everything as it is; launched once more, it tries again |

## 5. Times

| What | How long | Then |
| --- | --- | --- |
| Launch of an agent without a step | 30 minutes (CG-16) | stopped, an interruption |
| Tests | CG-AG | CG-AG |
| Between asking a process to stop and killing it | 10 seconds | killed, with all that bears its mark |
| Command that tells the human | 10 seconds (CG-6C) | stopped |
| Quota without a time to go on | 30 minutes (CG-92) | tried again |
| `limits.duration` | as set, waiting left out | paused, reason `limit` |

| Id | Who | Requirement |
| --- | --- | --- |
| EN-40 | S | The clock is looked at every minute, never one long timer: a machine that slept does not count the sleep as work, nor as a launch without a step |
| EN-41 | S | A clock that goes back changes nothing: lines are ordered by their number, and a duration is never negative |

## 6. It always ends

Without the human, the number of launches is bounded:

- each loop has its maximum (CG-40), and a new count comes only from an answer to a diagnosis, a split, a return or a full form;
- each cause is answered once per run (CG-53), a run is split once, there is one repair run per wave, and a light run becomes full once.

| Id | Who | Requirement |
| --- | --- | --- |
| EN-50 | S | A new count is given only by these events. A rule that adds another one says why the work still ends |
| EN-51 | S | For a run, a block that comes back with the same cause and the same subject is not offered "unblock" again (`spec-02-wave.md`, section 5): without this, a human or an assistant who always says "go on" makes a wave that never ends. For the steps of the wave, "correct" is always offered: each new turn needs a new answer of the human |

## 7. What was tried

`spikes/trials/engine/`: a model of the two tables of states, with agents that answer by chance, a human who answers by chance, and a program killed anywhere. No token.

- **10 000 waves, 435 987 launches, 131 427 stops** (`node play.mjs 5000 10001`, then `20001`): all closed. Never twice the same commit, nor two writers in a folder, nor an action done more often than it was allowed, nor a launch during a pause; the state read again from the lines is always the same. The longest wave without a limit of cost has 257 launches.
- **Does the trial see a fault?** Thirteen were put in one by one, and each was seen, one of them by a crash of the trial. At first, five were not: the trial had to be made harder. A fresh reader then found one more in the model itself, which gave the folder back too early after a join (EN-21); it is corrected, and now looked for.
- **What it taught:** EN-02 comes from it: the first model wrote a decision in several lines, and waves stayed stuck. EN-22 too: a model where the runs *depended* on the repair run left three waves in ten thousand stuck. Without EN-51, or without CG-53, waves never end.
- **Runizer keeps its own engine** (S-89, to be looked at again with waves and parallel runs): on this model, some 170 lines hold the rules of the wave, of the run and of the lanes. The settling is beside them, much simpler than the real one.

**Not in the model:** real files, git and processes (tried apart, for one run, in the other trials); tasks in parallel; foreign changes; the origin; `pause --now`; the limits; work set aside; several repositories; the repair of the tests; `close` and `give-up` given as commands; EN-33; a kill during the settling. Each has a row or a story here, not a proof.

## 8. Stories to test

| Story | Expected |
| --- | --- |
| Killed before and after each line, and during the settling | the same end (EN-32) |
| Killed between the commit of a run and its line | one commit |
| Killed during an action that cannot be undone | never done again without a yes |
| The program dies, an action that cannot be undone still moves | it finishes; the human is asked, with its output |
| A hook of the project changes files, then the program is killed | no foreign change; verified again |
| Killed while the work of a run is set aside | nothing lost, nothing set aside twice |
| A launch that kills the program each time | paused after the third stop |
| Two runs of a lane ready to join | one after the other; the second on the state left by the first |
| The run that joins asks a question | its work is set aside, the next one joins |
| The repair run is split, then its last part is given up | the runs that waited go on |
| The human answers "go on" each time | the wave ends |
| The machine sleeps two hours during a launch | the launch is not stopped for this reason |
| `close` is asked while three launches move | nothing new starts; they are stopped and undone; then the closing |

## 9. Chosen here

Not settled before, open to correction:

- One line per decision, with the parts inside (EN-02).
- The order of section 2.
- A pause after three stops while the same thing moved (EN-33).
- 10 seconds before a process is killed.
- The message to the human may arrive twice after a stop.
