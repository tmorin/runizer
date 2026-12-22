---
id: ANA-20261222-RUN-IN-DETAIL
type: analysis
status: draft
authority: decision-support
concern: What does each phase of a run receive, do, hand over and decide?
viewpoint: Business Process Cooperation
---

# The run, phase by phase

Third step of the restarted design, after `ana-20261222-wave-in-detail.md`. The settled decisions (S-nn) are in its section 1.
This document stays above the application: no command, file format or tool is chosen here. What is not an S-nn is proposed;
(Q-n) marks what section 7 asks the operator.

## 1. The run in short

A run delivers **one change, verified**. Seven phases, always in this order:

```
needs -> design -> planning -> code -> verification -> retrospective -> closing
```

- A program moves the run from one phase to the next. Agents do the work inside a phase. The program reads what is on disk, never
  what an agent says about it.
- Each phase leaves a written result in the run file. After an interruption the run resumes at the first phase, or the first
  task, without a result, from the state of the project before it.
- An interruption is not a failed attempt, but two interruptions of the same phase or task block the run.
- A check that could not run (a missing tool, a service down) is not a failure either: it uses up no attempt, and blocks the run
  with that cause.
- A run ends in one of three states: **done**, **blocked** or **given up**. A blocked run can still resume; the other two are
  final. Closing the wave gives up the current run.
- A phase that cannot go on blocks the run. Its unfinished work is set aside, then it goes to the retrospective and the closing.
  A run given up does the same.

## 2. The phases

### 2.1 Needs: what must this run deliver?

- **Receives:** its line of the roadmap (expected result, limits), the advice of earlier runs, and knowledge. A run alone
  receives the human's words instead.
- **Does:** turns the expected result into a short list of checks that can be answered by yes or no. Looks at the project as it is
  now, since earlier runs have changed it.
- **Hands over:** the checks, what is out of scope, the advice kept and the advice left out. The list is frozen once reviewed, at
  the end of the planning.
- **Done when:** each check says how it will be answered, by a command where possible.
- **Ends early if:** everything is already true. The run goes straight to verification, which proves it. There is then nothing to
  commit, and that is a valid result.
- **Blocks if:** the expected result contradicts the project or the objective. The roadmap is then wrong (S-7).

### 2.2 Design: how?

- **Receives:** the checks, and knowledge.
- **Does:** chooses an approach, and says what was rejected and why. Says **what knowledge the change will make false**.
- **Hands over:** the approach, the choices made, the knowledge touched.
- **Done when:** the approach answers each check.
- **Blocks if:** no approach satisfies the checks within the limits, or the choice must be escalated (wave, section 4). Otherwise Runizer
  chooses.

### 2.3 Planning: in which order?

- **Receives:** the checks and the approach.
- **Does:** cuts the work into tasks. For each: what it changes, the files it may touch, its own check, the tasks it waits for, the
  knowledge it needs.
  Names the tests that must not be weakened, and the critical tasks (they cannot be undone, or touch something live).
- **Hands over:** the ordered tasks.
- **Done when:** a program has checked that every check is covered by a task and that the tasks form no cycle. Then a fresh agent
  has reviewed needs, design and planning together, against the roadmap and the project.
- **If the review finds a defect:** the phase concerned is corrected once and reviewed again. A second refusal blocks the run.
- It decides nothing about the approach. If the cutting shows that the approach does not hold, the run goes back to design; this
  counts as that one correction.

### 2.4 Code: do it

- **Receives:** the tasks.
- **Does:** one task after another, or together when they share no file. Each task writes the change and its tests; its check is
  then run by the program and read by an agent that did not write it.
- **Hands over:** the change, and for each task its result.
- **Done when:** every task has passed its check.
- **If a task fails:** one new attempt, given the failure (Q-1). A second failure blocks the run.
- **Waits for the human if:** a task is critical. To the wave, a run that waits is a blocked run: the others go on (S-8). A critical
  task that was interrupted always goes back to the human; it is never replayed alone.

### 2.5 Verification: is it really done?

- **Receives:** the change and the list of checks from the needs, not the account of the agents.
- **Does:** the program runs the full test suite once and every check that is a command. A fresh agent answers the others by reading
  the real result, and looks for changes nobody asked for. Nobody stops at the first failure: all are listed.
- **Hands over:** a verdict for each check, with its evidence.
- **Done when:** every check is answered yes **and** the change is committed, alone, in one commit (Q-3).
- **If it fails:** one repair for the whole run (Q-1), limited to the files of the run, never by weakening a test. Then everything
  is verified again. A second failure blocks the run.

### 2.6 Retrospective: is knowledge still useful?

It always takes place, whatever the verdict. It comes after the commit and cannot change the verdict.

Its purpose is to **maintain** knowledge, not to pile up lessons (S-18). A retrospective that only removes or merges is a good one.

- **Receives:** the facts gathered by the program (failures, new attempts, gaps between design and result, duration) and what the
  design said knowledge would lose; the items the run read; the doubtful items and the sizes, listed by a script.
- **Does**, in this order:
  1. **Rationalise** the part of knowledge the run read or touched: correct what is false, merge what is said twice, shorten, remove
     what no longer helps.
  2. **Sort** what was learnt (table below). "Nothing" is a valid answer.
  3. **Add** only what is still missing: complete an existing item first, create one last.

| What was learnt | Where it goes |
| --- | --- |
| A verified fact, or a fact now false | knowledge, at once, with its evidence (S-5) |
| Useful to the next runs only | advice, in the wave file |
| A lasting decision, or a rule that would guide the agents | proposed to the closing of the wave, which writes it |
| Something else to do | a need, for the human to choose |

- **Hands over:** knowledge up to date, and the advice.
- **Done when:** each point of the design about knowledge is answered (corrected, or still true). Without a design there
  is no point to answer.
- **Validated by another agent:** each item is true, useful, and in the right place, and nothing still useful was lost. A refused item is corrected once, then dropped; the
  verdict of the run does not depend on it.
- **Limits, checked by the program:** it changes only knowledge files, in a commit of its own. The checks that read these files are
  run again; if one fails, the update is dropped and noted, and the verdict of the run stands.
- **For a run blocked or given up:** only facts about the project as it stands may enter knowledge, not what
  the unfinished change would have made true.

### 2.7 Closing: can we move on?

- **Receives:** the verdict and the retrospective.
- **Does:** the program checks that nothing is missing: a verdict for each check, the commit if something changed, the
  retrospective. No agent is needed.
- **Hands over:** the final state and a few lines: what changed, what is not proven, and for a blocked run the question to the
  human.
- **Done when:** the state is written and the project is clean.
- **If something is missing:** the phase concerned is redone once, then the run is blocked. A missing retrospective is only noted.

## 3. Blocked, then resumed

The answers open to the human are those of the wave (unblock, give up the run, close the wave). When the run is unblocked:

1. its work is put back on the project as it is now;
2. the run resumes at the earliest phase the answer changes, design at the earliest, and its attempts start again from zero;
3. the checks already passed are run again, since the project may have changed;
4. it goes through retrospective and closing again, which complete and correct the first ones.

The needs stay frozen. If the answer changes them, it is another run, hence another wave or a run alone (S-7). The same block
twice removes "unblock", for a run alone too.

## 4. Two forms of a run

| | Full | Light |
| --- | --- | --- |
| For | a change with a real choice to make, or several tasks | one known defect, a few files, no choice to make |
| Phases | all seven | all seven; one agent does needs, design, planning and code in one go, usually with a single task |
| Validation (S-17) | before the code, then at the verification | at the verification only, which then also compares the checks with the roadmap |
| Verification | the same | the same |

The roadmap chooses the form (Q-2). A change to a contract or a data format, or a critical task, is never light. A light run that
discovers a real choice undoes its changes and starts again at design in the full form, once.

## 5. A run alone

Without a wave (S-10), three things change:

- the human's request is the launch;
- the needs phase also states the facts and the cause, briefly, since no wave did;
- the retrospective also writes the lasting decisions and the rules, since no wave closing will.

## 6. What changes

It compared Runizer with a former tool, which is not public: left out.

## 7. Questions for the operator

All four accepted as recommended on 2026-12-22 (S-19).

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| Q-1 | How many new attempts? | one per task, and one repair for the whole run; then blocked | beyond that an agent mostly turns in circles |
| Q-2 | Who chooses between full and light? | the roadmap; when in doubt, full. The final page says which runs were light | the choice removes a review, so it must be visible |
| Q-3 | Does Runizer commit by itself? | yes: one commit for the change and one for knowledge, if any, on a branch of the wave; it never pushes without being asked | without a commit, a blocked run cannot be separated from the work of the others |
| Q-4 | Does an agent work on every retrospective? | yes, a short pass every time; a second agent validates only if something is written | a program can count failures, but cannot see that a document has become wrong |

## 8. Counter-review (2026-12-22)

A fresh agent read the first version, which had six phases: 10 findings (5 high, 4 medium, 1 low), all applied. The main ones: a
run with nothing to do could not close, a crash around the commit had no exit, interruptions had no limit, and nobody compared the
frozen checks with the roadmap. The operator then added the planning phase; this version has not been reviewed again.

## 9. Next step

Knowledge: what it holds, how it is read, and how it stays short.
