---
id: SPEC-02
type: specification
status: draft
concern: How a wave goes from a need to its closing
---

# The wave

From a need to a closing page. The reasons are in `docs/ana/ana-20261222-wave-in-detail.md`; the words, the exchange with agents, the loop, the diagnosis and the
escalation are in `spec-01-common.md` (CG-nn) and are not repeated.

## 1. Launch

| Id | Who | Requirement |
| --- | --- | --- |
| WV-01 | H | Gives a need in their own words. May add limits, a profile, a harness |
| WV-02 | S | Checks settings, harness, lock and state of the project (CG-06, CG-20 to CG-26, CG-83), creates the wave, writes the need as given |
| WV-03 | S | With `branch: wave`, creates the branch of the wave from the up-to-date branch of the project. If an earlier wave is not merged, says so at once and goes on |

## 2. States

| State | Meaning |
| --- | --- |
| `analysing` | one of the steps 1 to 5 is moving; the step is part of the state |
| `supervising` | at least one run can move |
| `waiting` | nothing can move without the human |
| `paused` | quota used up |
| `closing` | step 7 is moving |
| `closed` | the end, with `reached`, `partly` or `not-reached` |
| `replaced` | the end: a run alone took over |

| From | Event | To | What is done |
| --- | --- | --- | --- |
| none | launch accepted | `analysing` findings | WV-02, WV-03 |
| `analysing` n | result accepted, no stop | `analysing` n+1 | steps 1 to 4 follow one another; their review comes after step 4 |
| `analysing` 1 to 3 | the step says it must stop | `waiting`, or the same step | a validator confirms the stop, or sends the step back to work |
| `analysing` solution | review passes | `analysing` roadmap | |
| `analysing` solution | review asks for a rework | `analysing`, the earliest step with a serious finding | the steps after it are redone |
| `analysing` roadmap | checks and review pass, several runs | `supervising` | questions on what cannot be undone are sent (WV-44) |
| `analysing` roadmap | one run only | `replaced` | the run alone receives facts, cause, objective and solution |
| `analysing` | loop stopped, diagnosis answers | `analysing`, the step named | |
| `analysing` | block | `waiting` | |
| `supervising` | nothing moving, nothing can start, a run is waiting or blocked | `waiting` | |
| `supervising` | nothing moving, nothing can start, no run is waiting or blocked | `closing` | |
| `waiting` | the human answers | the state named by the option | |
| `waiting` | the human gives up the step | `closing` | |
| `closing` | page written, commit done | `closed` | |
| any but the ends | the human closes the wave | `closing` | moving launches are stopped, their work is set aside; runs not finished are given up |
| any but the ends | quota used up | `paused` | the state left is kept |
| `paused` | quota back | the state left | |

| Id | Who | Requirement |
| --- | --- | --- |
| WV-10 | S | Any event not in this table is refused, and changes nothing |
| WV-11 | S | Before the first run starts, the human may reopen a step; those after it are redone. Afterwards this is refused, and closing the wave is proposed |
| WV-12 | S | A wave never closes because the human did not answer |

## 3. Steps 1 to 4: understand and choose

One author writes the four, one step after another; one review reads them together (S-27).

| Step | The result holds | The script checks | The validator asks | Stops when |
| --- | --- | --- | --- | --- |
| Findings | facts, each with its evidence (file, command and output, quote of a document, words of the human); what could not be observed; other needs met | each fact has evidence; files exist; quotes are found; commands are run again if they are declared harmless to repeat | does the evidence support the fact? is an opinion shown as a fact? | the need is already met, or contradicts the facts |
| Diagnosis | the cause, what shows it, how it was tested; causes ruled out and why. For an opportunity: what prevents the gain; for a target: the gap | the facts named exist; at least one attempt to prove it wrong | does the cause explain the facts? | no cause can be shown |
| Objective | criteria `C1`..`Cn`, each a state with its observation (command, or what to read) and its starting value; exclusions; needs put aside | commands are run on today's project: "not yet", or the reason why it cannot be tried | is it the need, no more, no less? would the observation see a failure? | nothing can observe it, or everything is already true |
| Solution | options, "do nothing" included, each with cost, risk, what cannot be undone; the choice and its reason | two options at least; the fields are there; the decisions of knowledge it goes against are named | does the choice follow from the objective and the facts? was an escalation missed? | the choice must be escalated |

| Id | Who | Requirement |
| --- | --- | --- |
| WV-20 | S | Each step receives the accepted results of the earlier ones, not the conversation that produced them |
| WV-21 | S | A result whose checks fail goes back to the author without calling a validator. It counts as a round |
| WV-22 | V | A stop asked in steps 1 to 3 is judged at once by a fresh agent |
| WV-23 | A | If the need is vague, chooses what to observe and marks it "not confirmed" |
| WV-24 | A | If there are several objectives, keeps the first and files the others as needs |
| WV-25 | S | Once the first run has started, the criteria no longer change (S-22) |
| WV-26 | A | If the choice goes against a confirmed decision of knowledge, says so and why. Changing a decision confirmed by the human is escalated |

**Stops in steps 1 to 3.** The human may correct the need (back to the step named by the option), or close the wave.

## 4. Step 5: roadmap

**The result holds,** for each run: expected result, criteria it declares, runs it depends on and why, lane, form (`full` or `light`), profile if different, sensitive or
not and why, files or parts probably touched, what is shared outside the files (port, database, environment), what cannot be undone and its target. For the whole: estimated cost, with how it was
estimated.

| Id | Who | Requirement |
| --- | --- | --- |
| WV-30 | S | Dependencies exist and form no cycle. Two runs of a lane do not depend on each other, even through others, and name nothing in common, files or not |
| WV-31 | S | Every criterion is declared by at least one run. A run that declares none says what it is for |
| WV-32 | S | A run with something that cannot be undone, or named sensitive, is not `light` |
| WV-33 | V | Do the runs together lead to the objective? Does each have a result that can be checked alone? Does one hold several subjects? Are the dependencies and the lanes real? Is a light run really light? |
| WV-34 | S | If a limit was given and the estimate goes beyond, escalates before the first run |
| WV-35 | S | If only one run is left, the wave ends `replaced`, and the run alone starts with the same settings and profile |

## 5. Step 6: supervision

**States of a run seen by the wave:**

| State | Meaning | End? |
| --- | --- | --- |
| `not-started` | waits for its turn or its dependencies | |
| `running` | one of its phases is moving | |
| `waiting` | needs an answer of the human; its unfinished work is set aside | |
| `blocked` | cannot go on; its unfinished work is set aside | |
| `done` | verified and closed | yes |
| `given-up` | by the human, or because it depends on a run given up | yes |
| `split` | replaced by its parts; what depended on it depends on the last part | yes |

"Skipped" is not a state: a run whose dependency is waiting or blocked stays `not-started`.

| Id | Who | Requirement |
| --- | --- | --- |
| WV-40 | S | A run can start when it is `not-started`, all its dependencies are `done`, and the yes it needs before starting is given |
| WV-41 | S | Among those that can start, takes the first of the roadmap. With `parallel.runs`, takes with it those of its lane that can also start |
| WV-42 | S | Gives the run its line of the roadmap, the advice of the finished runs, and the causes of block of the others |
| WV-43 | S | Reads the state of a run in the journal, never in what an agent says |
| WV-44 | S | As soon as the roadmap is accepted, asks for each action that cannot be undone, naming run and target. Only the runs concerned, and those that depend on them, wait |
| WV-45 | S | Tells the human at once about a block; insists only when the wave is `waiting` |
| WV-46 | S | Shows at any time: the state of each run, the time elapsed, the tokens, the questions open |

**Set aside, put back**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-50 | S | Before a run starts, the files of the project are exactly those of the last commit it starts from |
| WV-51 | S | When a run becomes `waiting` or `blocked`, its unfinished work is kept on a local branch of its own, never pushed, and the project goes back to that state |
| WV-52 | S | When it resumes, the current state of the project is taken in, its work is put back on it, and the checks already passed are run again if files changed |
| WV-53 | S | If its work no longer fits, it is a block `conflict`, whose subject is the files concerned |
| WV-54 | S | Without commits, nothing can be set aside: at the first block or wait, the wave is `waiting` |

**Answers to a blocked run**

| Answer | Effect | Offered |
| --- | --- | --- |
| Unblock | the run resumes at the phase named by the option; its attempts start again from zero | not for `wrong-objective`, nor when the same block comes back |
| Give up the run | it and those that depend on it are `given-up`; the others go on | always |
| Close the wave | `closing` | always |

**Changing the scope of a run (S-22)**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-60 | S | Only a run neither `done` nor `given-up` may change. What may change: expected result, criteria declared, dependencies, lane, form |
| WV-61 | S | After the change, WV-30 to WV-32 still hold. A criterion that no run declares any more is refused, unless it is listed as missing with its reason |
| WV-62 | V | Is it a real correction, and not a way to make a check pass? |
| WV-63 | S | No run is added, except the parts of a split (S-13). What is taken out goes to a run not started, or is listed as missing |
| WV-64 | S | Each change is listed on the final page: before, after, reason |

**Runs in parallel (S-30)**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-70 | S | Each run works in its own copy of the project, on its own branch, from the same commit |
| WV-71 | S | When its verification passes, a run joins alone: it is put on the current state, the full tests and its checks run again there, then come retrospective, closing and commit. The next one waits |
| WV-72 | S | If it does not fit, or its checks fail once joined, it goes back to its code on the current state. This counts as a return from the verification |
| WV-73 | S | Without commit, or on the current branch, the runs of a lane are done one after the other, and this is said once |
| WV-74 | S | The block of a run does not stop those of its lane |

**Branch, push, pull request**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-80 | S | `branch: wave`: each run is one commit on the branch of the wave. The push, if any, follows each run; the pull request, if any, is opened at the closing |
| WV-81 | S | `branch: run`: a run starts from the branch of the project, or from the branch of the run it depends on. If it depends on several, they are joined first. Push and pull request at its closing |
| WV-82 | S | The text of a pull request is the page of the run or of the wave. It says on which other one it depends |
| WV-83 | S | A push or a pull request that fails does not change the state of the run. It is tried again at the closing of the wave, then shown |

## 6. Step 7: closing

In this order:

1. **S** takes in the current state of the branch of the project, and runs the full tests. With `branch: run`, joins the branches of the runs in a separate copy, and works there.
2. **S** runs the observation of each criterion that is a command. **A** answers the others by reading the result, **V** checks these answers.
3. **S** computes the result: `reached` if every criterion is true, `not-reached` if none is, `partly` otherwise.
4. **A** rationalises knowledge as a whole, then adds the decisions and rules proposed by the runs. **V** checks (specification of knowledge).
5. **S** makes the page, archives the wave, commits, then pushes or opens the pull request if the settings say so.

| Id | Who | Requirement |
| --- | --- | --- |
| WV-90 | S | The observation is made again whatever the runs said, including when runs were given up |
| WV-91 | S | A conflict or a red test at point 1 is shown on the page. If no run is involved, it is a block `conflict` |
| WV-92 | S | The wave closes even when the objective is not reached. What is missing is filed as a need, and no run is added |
| WV-93 | S | An update of knowledge refused twice is dropped and noted; the wave closes |
| WV-94 | S | A rule that loosens a protection is not written: it is asked to the human and filed as a need |
| WV-95 | S | The commit of the closing holds only knowledge, measures, and the files of the wave if the settings say so. Without any change there is none |
| WV-96 | S | With `branch: run`, this commit is on a branch of its own, made from the joined state; its pull request says that it is merged last |

**The page,** in this order: objective reached, partly or not, criterion by criterion; what changed; what is not proven; choices "not confirmed", first those on which the most was built; what to try by hand;
runs given up, split or changed; loops stopped at their maximum and why; light runs; knowledge added, removed; needs found; time, waiting, tokens per model, share redone.

| Id | Who | Requirement |
| --- | --- | --- |
| WV-97 | S | Everything on the page comes from the journal and the accepted results. Only "what to try" is written by an agent |

## 7. Four stories to test

| Story | Expected |
| --- | --- |
| Three runs in a row, all good | three commits and one of closing; `reached`; no question |
| r1 blocked, r2 depends on r1, r3 independent | r3 is done; r2 stays `not-started`; the wave is `waiting`; r1 given up: r2 too, the wave closes `partly` |
| r2 too big during its needs | r2 `split` into r2a, r2b; r3, which depended on r2, waits for r2b; all criteria still declared |
| Everything done, but the observation says no | `not-reached`; a need is filed; no run is added |

## 8. Chosen here

Not settled before, open to correction:

- "Skipped" is no longer a state.
- With one branch per run, the closing works on the branches joined in a separate copy, and its own changes are on one more branch, merged last.
- A script check that fails in steps 1 to 5 counts as a round.
- A choice against a decision confirmed by the human is escalated (WV-26).
- A run in parallel that no longer fits counts as a return from the verification.
