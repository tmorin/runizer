---
id: ANA-20261222-RUN-IN-DETAIL
type: analysis
status: decided
authority: decision-support
concern: What does each phase of a run receive, do, hand over and decide?
---

# The run, phase by phase

**Decided, and carried by the specifications, which win since then.** What follows is left as it was.

Third step of the restarted design, after `ana-20261222-wave-in-detail.md`. The settled decisions (S-nn) are in `docs/decisions.md`.
This document stays above the application: no command, file format or tool is chosen here. What is not an S-nn is proposed;
(Q-n) marks what section 8 asks the operator.

## 1. The run in short

A run delivers **one change, verified**. Seven phases, always in this order:

```
needs -> design -> planning -> code -> verification -> retrospective -> closing
```

- A program moves the run from one phase to the next. Agents do the work inside a phase. The program reads what is on disk, never
  what an agent says about it.
- Each phase leaves a written result in the run file. After an interruption the run resumes at the first phase, or the first
  task, without a result, from the state of the project before it.
- Work and check form a **loop**, with a maximum and a diagnosis when it stops: the rule is in the wave (section 3).
- A run ends **done**, **given up** or **split** (section 4). Before that it can be **waiting** (a yes is needed for what cannot be undone; it then
  resumes at that very task) or **blocked** (a phase cannot go on). In both cases its unfinished work is set aside and the independent
  runs go on.
- The retrospective and the closing take place **once**, when the run is done or given up. While it is blocked, a script notes the cause
  for the next runs. Closing the wave gives up what is still blocked.

## 2. The phases

### 2.1 Needs: what must this run deliver?

- **Receives:** its line of the roadmap (expected result, limits), the advice of earlier runs, and knowledge. A run alone
  receives the human's words instead.
- **Does:** turns the expected result into a short list of checks that can be answered by yes or no. Looks at the project as it is
  now, since earlier runs have changed it.
- **Hands over:** the checks, what is out of scope, the advice kept and the advice left out.
- **Tried before the code:** a script runs every check that is a command, on the project as it is. One that cannot run is corrected now,
  not at the verification. One that already says yes is kept as something not to break. The list is then frozen, at the end of the
  planning.
- **Done when:** each check says how it will be answered, by a command where possible.
- **Ends early if:** everything is already true. The run goes straight to verification, which proves it. There is then nothing to
  commit, and that is a valid result.
- **If the expected result contradicts** the project or the objective, the scope of the run is corrected (S-22; wave, section 3). It blocks
  only if the objective itself is wrong.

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
- **Done when:** a program has checked that every check names a task and that the tasks form no cycle. Then a fresh agent
  has reviewed needs, design and planning together, against the roadmap and the project.
- It decides nothing about the approach. If the cutting shows that the approach does not hold, the run goes back to design; this
  is a round of the same loop.

### 2.4 Code: do it

- **Receives:** the tasks.
- **Does:** one task after another, or the tasks of a lane together if the project allows it (S-30). Each task writes the change and its tests; its check is
  then run by the program. The result of a hard or sensitive task is read at once by another agent, the others at the verification.
- **Hands over:** the change, and for each task its result.
- **Done when:** every task has passed its check.
- **If a task fails:** it is reworked, given the failure, then checked again (loop of the task).
- **Waits for the human if:** a task is critical and has no yes yet. Writing and testing it need no yes; **executing** it on the real target
  does: a script executes it once everything else is verified (RN-45). The yes is normally asked with the roadmap (wave, sections 3.5 and 4). Tests never run against the real target.

**Lanes of tasks (S-30).** The planning groups the tasks that can be done at the same time: no dependency between them, no file in common, nothing shared
outside the files. A script checks the first two, the reviewer the third. The tasks of a lane work in the folder of the run, so their checks are run
once all of them are finished: otherwise a check would see the half-written work of another task.

### 2.5 Verification: is it really done?

- **Receives:** the change and the list of checks from the needs, not the account of the agents.
- **Does:** the program runs the related tests, or all of them at the moments chosen (S-47), every check that is a command, and again the criteria of the wave already met (S-42). A test that turns red is run
  once more on the same files: if it passes it is unstable, and the run repairs it only if it wrote, changed or needs it (S-50). A script lists the files changed outside the plan and
  the tests touched. A fresh agent answers the other checks by reading the real result, and judges what the script listed. Nobody stops at the first failure: all are listed.
- **Hands over:** a verdict for each check, with its evidence.
- **Done when:** every check is answered yes. The result is tied to the exact state of the files.
- **If it fails:** back to the code of the task concerned, limited to the files of the run, never by weakening a test. Then everything
  is verified again.

### 2.6 Retrospective: is knowledge still useful?

It always takes place, once, whatever the verdict. It comes after the verdict and cannot change it.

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
| A verified fact, or a fact now false | knowledge, now, with its evidence (S-5) |
| Useful to the next runs only | advice, in the wave file |
| A lasting decision, or a rule that would guide the agents | proposed to the closing of the wave, which writes it |
| Something else to do | a need, for the human to choose |

- **Hands over:** knowledge up to date, the advice, the decisions and rules proposed, the needs.
- **Done when:** each point of the design about knowledge is answered (corrected, or still true). Without a design there
  is no point to answer.
- **Validated by another agent:** each item is true, useful, and in the right place, and nothing still useful was lost. A refused
  item is corrected once, then dropped; the verdict of the run does not depend on it.
- **Limits, checked by the program:** it changes only knowledge files. The checks that read these files are
  run again; if one fails, the update is dropped and noted, and the verdict of the run stands.
- **For a run given up:** only facts about the project as it stands may enter knowledge, not what
  the unfinished change would have made true.

### 2.7 Closing: can we move on?

- **Receives:** the verdict and the retrospective.
- **Does:** the program checks that nothing is missing: a verdict for each check, the files unchanged since the verdict except knowledge, the
  retrospective. It then commits the run as the project wants, generally in **one commit**, change and knowledge together, and opens the
  pull request if the project asks for it (S-24; wave, section 4). No agent is needed.
- **Hands over:** the final state and a few lines: what changed, what is not proven.
- **Done when:** the state is written and the project is clean.
- **If something is missing:** the phase concerned is redone. A missing retrospective is only noted.

## 3. Blocked, then resumed

The answers open to the human, and the case of the same block twice, are in the wave (section 3.6). When the run is unblocked:

1. its work is put back on the project as it is now;
2. the run resumes at the phase named by the answer, and its attempts start again from zero;
3. the checks already passed are run again if the files have changed since.

If the answer changes the needs, the run resumes there, and its new list of checks is reviewed and frozen again (S-22). Frozen means that
the agent who writes the code cannot change it, not that it never changes.

## 4. A run too big: the split

When a loop stops because the run holds several subjects, the run is replaced by two or three parts, which follow one another (S-22).

- **How to recognise it:** the findings move from one group of checks to another, and the checks can be shared into groups that can each be
  verified alone. If the findings always come back on the same check, the run is not too big: the split would only copy the problem.
- **Who:** the agent of the diagnosis proposes the parts. A script verifies that each check is in exactly one part and that nothing was
  added; another agent confirms that there really are several subjects.
- **The parts** keep the limits. The last one also replays all the checks of the original run. The runs that
  depended on it wait for the last part. A part is never split.
- **Before the code,** each part starts again at design, with the first design as advice. **During the code,** the tasks already good
  become the first part, only if they answer at least one whole check with no test newly red. **At the verification,** no split: the
  change is wrong, not big.
- A run alone that is split becomes a small wave, without redoing steps 1 to 4. The retrospective takes place in each part.

**Better before than after:** the review of the roadmap, then the end of the planning, ask whether the run holds several subjects. A split
costs least there.

## 5. Two forms of a run

| | Full | Light |
| --- | --- | --- |
| For | a change with a real choice to make, or several tasks | one known defect, a few files, no choice to make |
| Phases | all seven | all seven; two calls (S-31): one agent writes the checks, a script tries them, then an agent does design, planning and code, usually with a single task |
| Validation (S-17) | before the code, then at the verification | at the verification only, which then also compares the checks with the roadmap, or with the human's request for a run alone |
| Verification | the same | the same |

The roadmap chooses the form (Q-2); for a run alone, the needs phase does. A contract, a data format or a critical task is never
light; when in doubt, full. A light run that
discovers a real choice undoes its changes and starts again at design in the full form, once.

## 6. A run alone

Without a wave (S-10), four things change:

- the human's request is the launch;
- the needs phase also states the facts and the cause, briefly, since no wave did;
- the retrospective also writes the lasting decisions and the rules, since no wave closing will;
- its closing gives the human the same final page as a wave (wave, section 3.7), and follows the same setting of the project for its branch.

## 7. What changes

It compared Runizer with a former tool, which is not public: left out.

## 8. Questions for the operator

All four accepted as recommended on 2026-12-22 (S-19). S-21 then replaced Q-1 by the loop, and S-24 replaced Q-3: one commit
per run, and the project decides.

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| Q-1 | How many new attempts? (replaced by S-21, S-23) | one per task, and one repair for the whole run; then blocked | beyond that an agent mostly turns in circles |
| Q-2 | Who chooses between full and light? | the roadmap; when in doubt, full. The final page says which runs were light | the choice removes a review, so it must be visible |
| Q-3 | Does Runizer commit by itself? (replaced by S-24) | yes: one commit for the change and one for knowledge, if any, on a branch of the wave; it never pushes without being asked | without a commit, a blocked run cannot be separated from the work of the others |
| Q-4 | Does an agent work on every retrospective? | yes, a short pass every time; a second agent validates only if something is written | a program can count failures, but cannot see that a document has become wrong |

## 9. Counter-review (2026-12-22)

A fresh agent read the first version, which had six phases: 10 findings (5 high, 4 medium, 1 low), all applied. The main ones: a
run with nothing to do could not close, a crash around the commit had no exit, interruptions had no limit, and nobody compared the
frozen checks with the roadmap. The operator then added the planning phase; the three agents that read the whole design afterwards covered it
(wave, section 7).
