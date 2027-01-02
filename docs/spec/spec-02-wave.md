---
id: SPEC-02
type: specification
status: accepted
concern: How a wave goes from a need to its closing
---

# The wave

From a need to a final page. The reasons are in `docs/ana/ana-20261222-wave-in-detail.md`; the words, files, exchange with agents, loop, diagnosis,
escalation, git and tests are in `spec-01-common.md` (CG-nn) and are not repeated. **[later]** marks what the first version leaves out.

## 1. Launch

| Id | Who | Requirement |
| --- | --- | --- |
| WV-01 | H | Gives a need in their own words. May add what CG-22 allows |
| WV-02 | S | Checks settings, harness, lock, state of the project and restore point (CG-06, CG-20 to CG-28, CG-83, CG-87, CG-B6), creates the wave, writes the need as given |
| WV-03 | S | With `branch: wave`, fetches, then creates the branch of the wave from the origin: the branch the project is on. If an earlier wave is not merged in it, says so at once and goes on |

## 2. States

| State | Meaning |
| --- | --- |
| `analysing` n | step n, from 1 to 5, is moving |
| `supervising` | step 6 |
| `closing` | step 7 |
| `closed` | the end, with `reached`, `partly` or `not-reached` |

Two marks are added to a state, and are not states: **paused** (CG-91), and **waiting**: a question is open.

| From | Event | To | What is done |
| --- | --- | --- | --- |
| none | launch accepted | `analysing` 1 | WV-02, WV-03 |
| `analysing` 1 to 3 | result accepted | next step | |
| `analysing` 1 to 4 | the step asks to stop | the same | CG-61 |
| `analysing` n | result refused by the script for its form, its links or its quotes | the same | once more (CG-15) |
| `analysing` 5 | rework asked | the same | one round (CG-47) |
| `analysing` 4 | a technical analysis is asked | the same | it is made and reviewed, then the step is taken up again with it (AG-27) |
| `analysing` 4 | result accepted | the same | the review of the four steps starts |
| `analysing` 4 | review passes, and the commands that waited give what was announced | `analysing` 5 | CG-1A |
| `analysing` 4 | review asks for a rework, or a command does not give what was announced (CG-1A) | the earliest step with a serious finding | the steps after it are redone; one count for the four (CG-47) |
| `analysing` 5 | checks and review pass, and every action of the roadmap has its answer, or is allowed by the settings | `supervising` | WV-44 |
| `analysing` 5 | an action that `never` forbids (CG-6G) | the same | one round (CG-47) |
| `analysing` n | loop stopped, or the roadmap handed back (AG-21) | the step named by `retry`, or the same with a question | CG-50 to CG-56 |
| `supervising` | a run changes state | the same | WV-40 to WV-54 |
| `supervising` | the plan is changed: scope, check, run added | the same | WV-60 to WV-69 |
| `supervising` | every run is at an end state | `closing` | |
| `closing` | a finished run is at fault, a run may still be added, and the closing was not asked by the human | `supervising` | WV-66 |
| `closing` | the review of the observation asks for a rework | the same | it is made again, and read again, up to the maximum (AG-23) |
| `closing` | page written, commit made | `closed` | |
| any but `closed` | the human closes the wave | `closing` | WV-13 |
| any but `closed` | answer to a question | the state named by the option | CG-64; for a question about a run, the state of the wave does not change |
| any but `closed` | pause, or any other stop, then `start` | the same | CG-90 to CG-93 |
| any but `closed` | result of a launch | the same, or the lines above | refused if the launch was stopped or its step redone |

| Id | Who | Requirement |
| --- | --- | --- |
| WV-10 | S | Any event not in this table is refused, and changes nothing |
| WV-12 | S | A wave never closes because the human did not answer |
| WV-13 | S | When the human closes the wave: what moves is stopped (CG-93); the unfinished work of each run is set aside (WV-51); the runs not finished are given up; the question open is closed; then the closing |

## 3. Steps 1 to 4: understand and choose

One author writes the four, one step after another; one review reads them together (S-27).

| Step | The result holds | The script checks | The validator asks | Stops when |
| --- | --- | --- | --- | --- |
| Findings | the demands `N`; facts `E`, each with its evidence (file, command and output, quote of a document, words of the human); what could not be observed; other needs met | each fact has evidence; files exist; quotes are found; the commands of the facts are run again after the review, if they are declared harmless to repeat (CG-1A) | does the evidence support the fact? is an opinion shown as a fact? is every part of the need in a demand? | the need is already met, contradicts the facts, or asks only for what no agent may change (CG-24) |
| Diagnosis | the cause, what shows it, how it was tested; causes ruled out and why. For an opportunity: what prevents the gain; for a target: the gap | the facts named exist; at least one attempt to prove it wrong | does the cause explain the facts? | no cause can be shown |
| Objective | criteria `C1`..`Cn`, each a state with its observation (command, or what to read) and its starting value; exclusions `X`; needs put aside; what was found around the change (CG-C9), with the facts met there | each criterion seen by a test is looked for by its name in the complete pass of the start, as RN-11 does: "not yet" or "already true"; the reader is told of those already true. After the review (CG-1A), commands are run on today's project: "not yet", or the reason why it cannot be tried | is it the need, no more, no less? would the observation see a failure? | nothing can observe it, even by building a means to do so, or everything is already true |
| Solution | options, "do nothing" included, each with cost, risk, what cannot be undone; the choice and its reason | two options at least; the fields are there; the decisions of knowledge it goes against are named | does the choice follow from the objective and the facts? was an escalation missed? | the choice must be escalated |

| Id | Who | Requirement |
| --- | --- | --- |
| WV-20 | S | Each step receives the accepted results of the earlier ones, and cites their statements, not the conversation that produced them |
| WV-21 | S | A result whose checks fail goes back to the author without calling a validator, once (CG-15) |
| WV-23 | A | If the need is vague, chooses by the principles (CG-6D) what to observe and marks it "not confirmed" |
| WV-24 | A | If there are several objectives, keeps the first and files the others as needs. |
| WV-25 | S | Once the first run has started, the criteria no longer change (S-22). What an answer of the human asks anew after that is quoted by a fact (`human:q-1`) in the needs of a run not finished: a requirement or a check may come from it as from a demand, or an exclusion puts it aside. The script cannot tell a new intention from a direction: the answer goes to every launch after it (CG-64), and the reader of the plan of this run is told if nothing there quotes it (CG-C3) |
| WV-26 | A | If the choice goes against a confirmed decision of knowledge, says so and why. Changing a decision confirmed by the human is escalated, as `understand`: two intentions of the human disagree |
| WV-28 | A | A choice of technology that binds several runs is made here, not in the runs |
| WV-27 | S | The list of tests to repair (CG-A8) is known before step 5, from what the last work left or from a pass; it may still grow by what was red where the wave began (CG-A9) |

## 4. Step 5: roadmap

**The result holds,** for each run: expected result, criteria it declares, runs it depends on and why, lane, repository (CG-8E), form (`full` or `light`), sensitive or
not and why, files or parts probably touched, what is shared outside the files (port, database, environment), what cannot be undone and its target. For the whole: estimated cost, with how it was
estimated.

| Id | Who | Requirement |
| --- | --- | --- |
| WV-30 | S | Dependencies exist and form no cycle: at the roadmap, a run waits only for runs listed before it. Two runs of a lane do not depend on each other, even through others, and name nothing in common, files or not |
| WV-31 | S | Every criterion is declared by at least one run, which cites nothing else. A run that declares none says what it is for. A roadmap may hold a single run |
| WV-32 | S | A run with something that cannot be undone, or named sensitive, is not `light`. A full run says why, a light one has no reason not to be |
| WV-33 | V | Do the runs together lead to the objective? With several repositories, does each run leave the others working, in the order planned? Does each have a result that can be checked alone? Does one hold several subjects? Are the dependencies and the lanes real? Is a light run really light? Do two runs deliver the same thing? |
| WV-38 | A | Plans a run to build tests only when several runs need the same means of checking (S-43) |

## 5. Step 6: supervision

**States of a run seen by the wave:**

| State | Meaning | End? |
| --- | --- | --- |
| `not-started` | waits for its turn or its dependencies | |
| `running` | one of its phases is moving | |
| `waiting` | needs an answer of the human, or the end of a run added (WV-66) | |
| `done` | verified and closed | yes |
| `given-up` | by the human, or because it depends on a run given up | yes |
| `split` | replaced by its parts | yes |

"Skipped" is not a state: a run whose dependency is waiting stays `not-started`.

| Id | Who | Requirement |
| --- | --- | --- |
| WV-40 | S | A run can start when it is `not-started`, and all its dependencies are `done` |
| WV-41 | S | Among those that can start or resume, takes the first of the roadmap; a run added (WV-66) goes first. With `parallel.runs`, takes with it those of its lane that can also start, up to the number allowed (WV-75) |
| WV-42 | S | Gives the run its line of the roadmap; the criteria it promises, with all the statements they come from; every choice and every exclusion of the steps of the wave (S-109), and what was found around the change (CG-C9); of the finished runs, what they did, chose and left open, and the tests that prove them, each with its criterion, which nothing may weaken; their advice, marked as neither a fact nor an order (AG-26), which knowledge never holds (KN-26); what stopped the others; of both, each action begun that cannot be undone, and what became of it, whatever the plan became. Computed again when the run resumes, or when its scope changes |
| WV-43 | S | Reads the state of a run in the journal, never in what an agent says |
| WV-44 | S | As soon as the roadmap is accepted, before the first run, asks for each action that cannot be undone, one after the other, in the order of the runs, naming its run, its exact command, its folder and its target, unless the settings allow it (CG-6G). A yes is for that run alone: the script compares it with the plan of the run (RN-35). An action that `never` forbids is not asked: the roadmap is refused, one round. All waits for the answers until what goes on beside a question is made (0.7, CG-62); then, only the action waits, and the runs that depend on that run. A no gives up the run and those that depend on it, whose actions are not asked; the others go on. If the run is moving (0.7), its launches are stopped and undone first |
| WV-45 | S | Tells the human at once about a question; insists only when the wave is waiting |
| WV-46 | S | Shows at any time: the state of each run, the time elapsed, the tokens, the questions open. And the state of each criterion (CG-CA) |

**Taking in the origin (S-40)**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-47 | S | With `branch: wave`, before a run starts or resumes and before the closing: fetches, and if the origin moved, merges it in the branch of the wave, then runs the tests (CG-A3). Without network, uses what is known locally and says so. At the end of a wave or of a run alone, beside the lines of CG-B8, says how many commits of the origin, the local branch and the remote one as last fetched, each once, the branch of the work lacks, as known on this machine, none included; if some, those of the remote one that the local one lacks are named, to be merged too; and, when a test command is known, that the tests ran without them, with each command to run again after the merge |
| WV-48 | A, V | A conflict, or a test newly red, is repaired by an agent and validated by another, in the loop of a task. The agent receives both sides and the results of the runs concerned |
| WV-49 | S | If the loop stops, there is no diagnosis: the merge is undone, the wave goes on from its own base, the human is told, and it is tried again only when the origin moves again, and at the closing |

**Set aside, put back**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-50 | S | Before a run starts, the files of the project are those of the last commit it starts from, foreign changes excepted |
| WV-51 | S | When a run is given up, or waits while others go on (WV-66; CG-62, in 0.7), its unfinished work is kept in git, in one commit made on the last one, under `refs/runizer/<wave>/<run>`, with `-2`, then `-3`, once a direction was given: the next time never takes the place of the one before. It is no branch, so that no ordinary push sends what no hook has read. What somebody else changed in its files since they were last compared is kept there too, and named. Then the project goes back to the last commit. Foreign changes stay where they are. The page of the wave names it. What git ignores or cannot commit, and the work whose commit the project refused, is in `saved/`, under the same name, on the machine only. |
| WV-52 | S | When it resumes, its work is put back on the current state of the project: a file that nobody else changed as it was, another one line by line, as git merges it. It resumes at its verification, and the checks already passed are run again if files changed |
| WV-53 | S | If its work no longer fits, for one file at least, or if one of its files holds changes that nobody committed (CG-88), nothing of it is put back, and the diagnosis is launched (CG-50), with both sides |
| WV-54 | S | **[later]** Without commits, nothing can be set aside: the wave stops at the first wait |

**Answers when a run cannot go on**

| Answer | Effect | Offered |
| --- | --- | --- |
| Go on | the run resumes at the phase named by the option, with what the human said; its attempts start again from zero | always |
| Give up the run | it and those that depend on it are `given-up`; the others go on | always |

To close the wave, the human types `runizer close` (WV-13).

**Changing the roadmap (S-22, S-42)**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-60 | S | Only a run that is not at an end state may change. What may change: expected result, criteria declared, dependencies, lane, form |
| WV-61 | S | After any change, WV-30 to WV-32 still hold. A criterion that no run declares any more is refused, unless it is listed as missing with its reason. A run given up no longer declares its criteria: the script lists them as missing. After a change of scope, its validator also reads the lines of the runs that depend on it, and may ask for their correction |
| WV-62 | V | Is it a real correction, and not a way to make a check pass? For a run added: is the finished run really at fault, and does a criterion, or a test the wave broke, depend on it? |
| WV-63 | S | No run is added, except those of WV-66 and the parts of a run that is cut (WV-65). What is taken out of a run goes to a run not started, or is listed as missing |
| WV-64 | S | Each change is listed on the final page: before, after, reason |
| WV-65 | S | **Split.** The parts take the place of the run, in the order given; each depends on the one before, the first on what the run depended on; what depended on the run depends on the last part, which also takes what cannot be undone, with the yes given for it (WV-44), if no plan has left it out (RN-35). A part promises the criteria that its checks serve: several may promise the same one. A part is never split |
| WV-66 | S | **Run added (S-159).** Three per wave at most, only to repair a finished run at fault, when a criterion, or a test it broke, depends on it. It takes all the failures known at that moment, with the page of that run, declares the criteria concerned, and goes before every run not finished. It is an ordinary full run, but is never split, nor leads to another one: neither for its own defect, nor once it was given up. None is added to a closing that the human asked for. Its checks may cite those they restore. No run depends on it: when it ends, the runs waiting for it resume at their verification. With several repositories, one for each repository concerned, named `-fix1-<repository>`, counts as one. Beyond three, or if nothing depends on it, the defect is filed as a need and shown on the final page: a run under way goes on, unless one of its own checks depends on it: then the human is asked. In 0.6 one run waits at most, for a run added; beside a question, others go on from 0.7 (CG-62) |
| WV-69 | S | A finished run is never reopened, and its commit never undone |

**Runs in parallel (S-30, S-58)**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-70 | S | Each run of a lane works in its own copy of its repository, made by `git worktree` (tried: the rights recorded for the folder hold there, not in a clone), on its own local branch, from the last commit of the wave. Copies are outside every repository (`spec-01-common.md`, section 2). The other repositories declared are copied beside it, at their last commit of the wave and at the same relative places. The folders of the repositories serve only to join, and to the runs done outside a lane |
| WV-71 | S | When its verification passes, a run joins alone: it is put on the current state, its checks and the related tests run again there, then come its actions that cannot be undone (RN-45), retrospective, closing and commit, on the branch of the wave. The next one waits. In its copy it runs partial tests only; the clock is looked at when it joins |
| WV-72 | S | If it does not fit, or its checks fail once joined, a task "make it fit" is added to its plan, and it goes back to its code on the current state. This counts as a return from the verification. A restore point is taken before each join. If the join fails or waits, the folder is put back, foreign changes excepted, before the next one; interrupted, CG-90 |
| WV-73 | S | In a repository on `branch: current`, the runs of a lane are done one after the other, and this is said once |
| WV-74 | S | A run that waits does not stop those of its lane |
| WV-75 | S | `parallel.runs` is `false`, or the greatest number of runs at the same time, from 2; `true` means 3. |
| WV-76 | S | A copy holds only what git knows: neither the dependencies installed nor the ignored files. The command `prepare` (CG-A0) makes it ready. A copy made only to look at tests (CG-A9) is made, prepared and removed one at a time, and comes before the lanes. Before the first lane, the script makes one copy, prepares it and runs there the tests `fast`, or one that passes in the folder. If this fails, the runs are done one after the other, and the page says why |
| WV-77 | S | The next lane, a run added or any other run starts or resumes once every run of the lane has joined, or is `waiting` or at an end state. The origin is taken in before a lane, not during it. A run that left its lane resumes alone, in the folder |
| WV-78 | S | A run that leaves its lane unfinished keeps its work (WV-51) and its copy is removed. No copy remains after the closing. |
| WV-79 | S | Two runs of a lane that name the same port, database or environment are refused by WV-30. Runs in different repositories may be in the same lane |

**Branch, push, pull request**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-80 | S | **[later]** With `branch: wave` or `current`, each run is one commit on that branch (and a second one in the project when it changed another repository, CG-8I) |
| WV-81 | S | With `exit: push`, a wave or a run alone whose objective is reached pushes the branch of its work, and nothing else, no tag and never forced, once it is over, after its last commit (S-193). It goes to the remote of the upstream of the origin branch; without one, it is said that nothing can be pushed. Only the tip of the branch is sent, and only if it is the commit that Runizer made and compared with what was verified, kept by the working process only: none if a hook changed a commit or made one, if `resumed` names a commit of somebody else (CG-91), nor if the push addresses of the remote, as git resolves them, and the config of git that may change a push (`remote`, `url`, `branch` remotes, `http`, `credential`, `ssh`, `protocol`, `push`, `include`, `core.sshCommand`, `core.gitProxy`, `core.hooksPath`) are not, just before the push, those of the start, kept as a hash. The push asks for nothing (no terminal, no window, ssh in batch mode) and is stopped after 2 minutes, with all that it started, and then said not confirmed; the hooks of the project run. Pushed or not, the screen says it, with no login nor token of a URL, and nothing is undone. Neither the journal nor the page says it, as the commit holds them (CG-03). A doubt ends in no push, said, and left to the human: a stop during the very commit, or a config of git changed during the work by a tool of the project. These checks guard against carelessness, not against a hostile agent, which has the rights of the human and can push by itself (accepted risk, `decisions.md`): neither what a `pre-push` hook holds nor the commits under the verified one are compared |
| WV-82 | S | **[later]** With `exit: pull-request` and `branch: wave`, it is opened at the closing. Its text is the page of the wave |
| WV-83 | S | **[later]** With `branch: run`, a run starts from the origin, or from the branch of the run it depends on. If it depends on several, the script joins their branches in a new one, from which the run starts; its pull request targets the origin and names those that must be merged before |

## 6. Step 7: closing

In this order:

1. **S** takes in the origin (WV-47), then runs the tests, all of them or that of each criterion alone (CG-A3), in each repository declared, once the wave has changed one of them.
2. **S** runs the observation of each criterion that is a command. **A** answers the others by reading the result, **V** checks these answers.
3. **S** computes the result: `reached` if every criterion is true, `not-reached` if none is true or none exists, `partly` otherwise. "Not observed" counts as not true. For a criterion that is false, or a test newly red (CG-A9), the validator of point 2 names the finished run at fault, the one that declared the criterion or, for a test, from the commits, or says that none is. If a run can still be added for it (WV-66), the wave goes back to the supervision here.
4. **A** rationalises knowledge as a whole, then adds the decisions and rules proposed by the runs. **V** checks (specification of knowledge).
5. **S** makes the page, writes the last line, commits with the folder of the wave (CG-07), then pushes if the settings say so. The commit is made in the project; a document corrected in another repository is committed there.

| Id | Who | Requirement |
| --- | --- | --- |
| WV-90 | S | The observation is made again whatever the runs said, including when runs were given up. Two cases have nothing to look at, and each criterion left is "not observed", with the reason: the wave stopped before the end of its runs, and what is in the folder is not what it made; no run is done, and only the tests of the start say something. The same for one criterion whose test passes while no run that promises it is done: nobody has accepted this proof |
| WV-91 | S | **Nothing blocks a closing.** A loop that stops there calls no diagnosis: its result is dropped and noted. An origin that does not fit and a test still red are shown on the page, a push that fails on the screen (WV-81). During the closing a foreign change is shown, not asked, and a file so changed is left out of the commit |
| WV-92 | S | The wave closes even when the objective is not reached. What is missing is filed as a need |
| WV-94 | S | A rule that a validator judges to loosen a protection (CG-68) is not written: it is filed as a need, and the human is told. The yes is asked by the run or the wave that takes this need |
| WV-95 | S | The commit of the closing holds only knowledge, the documents changed with it, needs, and the folder of the wave (CG-07). A wave whose runs made no commit makes none: its folder waits for the next one |
| WV-96 | S | **[later]** With `branch: run`, the closing works on the branches joined in a separate copy, and its commit is on a branch of its own, to be merged last |
| WV-97 | S | Everything on the page comes from the journal and the accepted results. Only "what to try" is written by an agent |

**The page,** in this order: objective reached, partly or not; **right under it, what was left out of the need**; criterion by criterion, each with its state, its runs and its proof (CG-CA), "proven by a command" or "judged by an agent"; what is missing in the chain (CG-C3); what changed; how to keep or drop the work (CG-B8); what is not proven; tests still red or unstable, and first of all a complete pass still owed; choices
"not confirmed", with what was set aside for each, first those on which the most was built; what to try by hand; runs given up, cut in parts or not, changed or added, each with the direction and its reason; foreign changes met; loops stopped at their maximum and why; light runs; knowledge
added, removed; needs found, as they were when they were said; the facts that all this cites; time, time of the tests, tokens.

## 7. Stories to test

| Story | Expected |
| --- | --- |
| Three runs in a row, all good | three commits and one of closing; `reached`; no question |
| r1 waits for an answer, r2 depends on r1, r3 independent | r3 is done; r2 stays `not-started`; the wave is waiting; r1 given up: r2 too, the wave closes `partly` |
| r2 holds two results, as its needs say (RN-80) | r2 `split` into r2a, r2b; r3, which depended on r2, waits for r2b; all criteria still declared |
| A roadmap with a single run | the wave goes on as usual: one run, one closing |
| The human says no to an action of a run under way | the run is stopped, undone, given up with those that depend on it; the others go on |
| Everything done, the observation says no, r1 is at fault | a run is added, then the closing again; three at most, then `partly` or `not-reached`, and a need |
| A run alone of 20 minutes, a suite of one hour, complete pass made yesterday | partial at the verification and at the closing; the page says that a complete pass is owed |
| Two tests red at the start, one concerns r2 | r2 repairs it; the other is on the page and fails no run |
| r2 breaks a test nobody thought related; complete pass at r4 | the diagnosis names r2; the run added comes before r4 goes on |
| The origin moves and conflicts, the agents fail | the merge is undone, the next run starts, the human is told, the wave closes and says so |
| The human changes a file planned by the run under way | one question, nothing overwritten |
| Stop of the machine between the commit of a run and its line in the journal | the commit is recognised, not done twice |
| Two runs of a lane, both good | two copies, joined one after the other, two commits on the branch of the wave |
| The second no longer fits once the first has joined | "make it fit", one return, then joined |
| The copy lacks a dependency and nothing prepares it | one after the other, said on the page |
| One run of a lane waits for an answer, the other is good | the good one joins; the copy of the other is removed, its work kept (WV-51) |
| A contract changed between two repositories | three runs: the service accepts both forms, the client changes, the old form goes; each verified in its repository |
| Crash between the commit in the other repository and the one of knowledge | the second is made on resuming |
| The second repository has changes not committed | the start is refused, naming it |
| Limit of cost reached | one question; "give up" closes the wave (CG-75) |

Identifiers no longer used: WV-11, WV-35; WV-14 and WV-34 (S-188); since S-158 to S-160, WV-22 (in CG-61), WV-36, WV-37 (in CG-A8), WV-67 (in WV-62), WV-68 (in WV-66), WV-93 (in WV-91).

## 8. Chosen here

Not settled before, open to correction:

- "Skipped" is no longer a state; "waiting" and "paused" are marks.
- In steps 1 to 5, a form, a link or a quote that the script refuses is not a round (CG-15).
- A choice against a decision confirmed by the human is escalated (WV-26).
- A run added takes all the failures known, and goes before every run not finished (WV-66).
- A failed merge of the origin calls no diagnosis (WV-49).
- Nothing blocks a closing (WV-91).
- A sensitive run is never light (WV-32).
- A run in parallel that no longer fits counts as a return from the verification (WV-72).
- At most 3 at the same time when the project only says yes (WV-75); a setting `prepare`, and one after the other if a copy cannot be made ready (WV-76). Accepted (S-60, S-61).
- A run added may be one run per repository, counted as one (WV-66). Accepted (S-62).
- Copies are outside the project (WV-70): tried, ESLint and Jest read those placed inside it.
- A lane ends before anything else starts (WV-77): simple, at the price of some waiting.
