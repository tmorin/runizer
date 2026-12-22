---
id: ANA-20261222-WAVE-IN-DETAIL
type: analysis
status: draft
authority: decision-support
concern: What does each step of a wave receive, do, hand over and decide?
viewpoint: Business Process Cooperation
---

# The wave, step by step

Second step of the restarted design. It details the seven steps of the wave fixed with the operator on 2026-12-22, starting
from `ana-20261222-human-value-stream.md` (sections 6 and 7). It stays above the application: no command, file format or tool
is chosen here.

## 1. What is settled

The operator's decisions of 2026-12-22. They take precedence over the value stream analysis where the two differ.

| # | Decision |
| --- | --- |
| S-1 | The wave has seven steps: findings, diagnosis, objective, solution, roadmap, supervision of the runs, closing |
| S-2 | A run has seven phases: needs, design, planning, code, verification, retrospective, closing. Runs follow one another; none restarts |
| S-3 | Knowledge is not a step. It is shared: the wave and the runs read it and add to it |
| S-4 | A run writes knowledge in its retrospective, the wave at its closing, and nowhere else |
| S-5 | Verified facts enter knowledge alone, with their evidence. A rule that guides the agents is proposed at the closing, and the human accepts it (end changed by S-16) |
| S-6 | By default Runizer stops before launching the runs. It does not when asked from the start to go to the end |
| S-7 | Once the runs are launched, the roadmap no longer moves. If it proves wrong, the run blocks, says why, and the human decides |
| S-8 | A blocked run stops only the runs that depend on it |
| S-9 | One run at a time (now the default, S-30) |
| S-10 | A small job is a run alone, without a wave |
| S-11 | Two stops before the runs: the human chooses the objective and the solution, then launches |
| S-12 | The human is told at once about a blocked run, and asked to answer only when nothing else can move |
| S-13 | A wave whose objective is not reached closes and says so. The gap is a new need; the wave never adds runs to itself |
| S-14 | "Go to the end" also keeps the recommended solution, and still stops before what cannot be undone |
| S-15 | Runizer is above all an autonomous solution |
| S-16 | Autonomous first: the human is in the loop **on escalation only** |
| S-17 | What a script can do, a script does. What an agent does, another agent validates |
| S-18 | The retrospective keeps knowledge efficient and useful run after run: it rationalises before it adds |
| S-19 | The recommendations of the run document (Q-1 to Q-4) and of the knowledge document (Q-1 to Q-4) are accepted |
| S-20 | An escalation is for what the agents cannot arbitrate. Security belongs to the guardrails of the harness |
| S-21 | Work loops with its check until it passes. A maximum stops the loop, and reaching it does not necessarily call the human: the run may be too big, for instance |
| S-22 | The scope of a run may change during the wave |
| S-23 | The maximum of the loops is a parameter, set by a profile: LOW, MEDIUM or HIGH |
| S-24 | A run may be a branch leading to a pull request; so may a wave. Generally one commit per run. **The project has the last word on what is committed and how** |
| S-25 | No limit of cost per wave: a long wave is not a sign of bad management |
| S-26 | LOW is the default profile |
| S-27 | Q-6, Q-7, Q-10 and Q-11 of section 6 are accepted as recommended: one author for what is reviewed together, nothing leaves the machine unless the project says so, the profile is a ceiling, a run may go up one profile once |
| S-28 | Time spent, tokens consumed and model used are measured, so that the operator can analyse and optimise (`ana-20261222-metrics.md`) |
| S-29 | The settings of the project are in one file apart from knowledge, `.runizer/settings.yaml`, that only the human changes |
| S-30 | On one host and for one project: one wave at a time, n runs, n tasks. Two separate settings allow runs, and tasks, to be done in parallel; both are off by default. The roadmap and the planning say what may be done together: a **lane** is a set of runs, or of tasks, that can be done at the same time. Replaces S-9 |
| S-31 | A light run takes two calls: first the checks, which a script tries, then the rest |
| S-32 | A wrong guess is "costly", hence escalated, when undoing the commit of the run is not enough to undo it |
| S-33 | The diagnosis of a stopped loop is validated by one more agent only when it splits a run or changes a scope. Exception to S-17: it is already the third eye |
| S-34 | The measures are committed with the project, to give one view of the whole, whoever or whatever ran the runs |
| S-35 | Runizer never changes its own settings from the measures: it shows, and may propose |
| S-36 | A wave may change several repositories: the settings file has a place for them from the start; one repository is delivered first |
| S-37 | Knowledge is written in the OKF form, one file per item (`ana-20261222-knowledge-format.md`) |
| S-38 | The settings are those of `ana-20261222-settings.md` |
| S-39 | The wave works in the folder of the project, clean at the start. A change made by someone else is never committed; it pauses the wave only if it touches a file the wave has changed or is about to change |
| S-40 | The branch the wave came from is taken in before each run, only if it moved, then all the tests run. An agent repairs a conflict, another validates. If that fails the merge is undone, the wave goes on from its own base and the human is told |
| S-41 | **The wave repairs the tests already red, or unstable.** All the tests run at the start; the first run repairs those that fail; the run that discovers an unstable test repairs it. A test is never weakened or removed. If the repair fails, the test is shown on the final page and the wave goes on. A run alone repairs only the tests related to its change, and shows the others |
| S-42 | A finished run that proves wrong: each verification tries again the criteria already met; then **one** repair run per wave at most, if the objective depends on it. Exception to S-13. Beyond, it is a new need |
| S-43 | Each run writes the tests of its own change, no more. A first run for tests only when several runs need the same means of checking |
| S-44 | The human is told by a command of their choice, set on their machine and not in the shared settings, when an answer is awaited, when the wave pauses, when it ends. Without it: a status file and the terminal |
| S-45 | The assistant may pass on ordinary answers. For an irreversible action, a loosened protection or a raised limit, the human types the answer in Runizer. A convention, not a barrier |
| S-46 | Everything is specified, each requirement marked "first version" or "later". Later: parallel work, several repositories, waves without commits, pull requests |
| S-47 | Tests grow from run to run and from wave to wave: what is verified, and when, is chosen (`ana-20261222-tests-over-time.md`). Where a document says "all the tests", that one decides |
| S-48 | The tests run partial at once, and complete by a clock: 4 at a verification (20 % of the time), 1 at a closing or for a wide effect, always before an action that cannot be undone |
| S-49 | A wave may close while a complete pass is owed, when the tests last longer than the work done. The page says it first, the next wave inherits it |
| S-50 | Unstable tests are repaired together by the first run of the next wave, unless the run under way wrote, changed or needs them. Makes S-41 precise |
| S-51 | Five optional settings for the tests: `run`, `related`, `fast`, `report`, `share`. Added to S-38 |
| S-52 | The four specifications (`docs/spec/`) are accepted, with S-53 to S-57 |
| S-53 | Files changed by a hook of the project at the commit are accepted after a new verification |
| S-54 | A run alone without commits that is too big is blocked, not split; given up, its changes stay in the folder |
| S-55 | Editing an item of knowledge by hand does not confirm it: a confirmation is explicit |
| S-56 | The words of the human grow old like any evidence without a file: the human can be wrong. Only the human confirms them again |
| S-57 | Agents may correct the instruction files for agents (`CLAUDE.md`, `AGENTS.md`), within the limits of the other documents of the project |

S-16 is the latest and wins. It replaces S-6, S-11 and S-14 (there is no planned stop any more), and changes the end of S-5: a rule no
longer waits for the human, unless it loosens a protection (section 4). The operator confirmed the change to S-5
(S-19; `ana-20261222-knowledge.md`, Q-4).

S-22 replaces S-7: **the objective of the wave is what does not move**; the roadmap may be reworked to reach it. S-13 stays: apart from a
split and one repair run at most (S-42), the wave adds no run to itself, and an objective not reached is a new need. S-39 to S-46 come from
`ana-20261222-board-review.md`.

The operator also accepted sections 2 to 5 as the base of the wave.

## 2. Three places for what is written

| Place | Holds | Lives |
| --- | --- | --- |
| **Wave file** | findings, diagnosis, objective, solution, roadmap, progress, advice to the next runs, decisions and rules proposed by the runs, needs discovered | as long as the wave, then archived |
| **Run file** | what the run needs, designs, does and proves | as long as the run, then archived |
| **Knowledge** | what stays true after the wave: facts, decisions, rules | with the project, in its own files, under git |

A hypothesis of the diagnosis stays in the wave file. It becomes knowledge only once proven, at the closing.

## 3. The steps

Each step starts from the written result of the previous one, never from the memory of a conversation. A wave can therefore
stop after any step and resume at the next.

**What section 1 does not say is proposed here.** (Q-n) marks what section 6 asks the operator.

**Going back.** Before the first run, the human may reopen any step; the steps after it are redone. At any time, they may close the
wave, even while runs are moving: the current run stops, and the closing says what is missing.

**Who does, who validates (S-17).**

| Work | Done by | Validated by |
| --- | --- | --- |
| Order, launches, tests, counting, commits, states, checks of form | script | its own tests, once and for all |
| Findings, diagnosis, objective, solution | agent | a fresh agent, once for the four |
| Roadmap | agent | script (dependencies, coverage), then a fresh agent (is the cut right?) |
| Needs, design, planning of a run | agent | script, then a fresh agent, once for the three |
| Code of a task | agent | script when its check is a command, then another agent (Q-6) |
| A light run, needs to code | agent | another agent, once, at the verification |
| Result of the run | script for every command; agent for the rest | this **is** the validation of the run |
| Knowledge written by a retrospective or a closing | agent | script (form, evidence), then another agent (is it true, is it useful?) |
| Objective reached or not | script when it is a command; otherwise agent | another agent, when an agent judged |

- The validator is another agent, with a fresh memory. It receives the result and the criteria, not the explanations of the author.
- The validator also looks for an escalation the author missed.
- A validator is not validated in turn: the chain stops there.
- A script is preferred for validating too, whenever a yes or a no can be computed. But a script only sees that something is **declared
  and present**, never that it is true: that question always goes to the agent.
- Author and validator can share the same mistake. The full tests, the replay of the objective and the final page are what is left
  against it. Using another model for the validator would help; that choice belongs to the application.

**The loop: work, check, rework (S-21).** When a check fails, the code is reworked; when a review has findings, the document is
reworked; then it is checked again. The loop goes on **as long as it progresses**, up to a maximum:

| Set by the profile (S-23, S-27) | LOW (default) | MEDIUM | HIGH |
| --- | --- | --- | --- |
| Reviews of a document (steps 1 to 4; roadmap; needs, design and planning) | 2 | 3 | 3 |
| Checks of a task | 2 | 3 | 3 |
| Returns from the verification of a run to the code | 1 | 2 | 2 |
| Model for a small / medium / large need | small / medium / medium | small / medium / large | small / large / large |
| Model for hard or sensitive work | medium, high effort | large, high effort | large, high effort |

**What is counted is the check, not the writing.** Two reviews means: write, review, rework, review. Nothing is ever reworked without being
checked again. When a loop is left by the answer of a diagnosis, its count starts again.

**The profile is a ceiling: how much may be spent.** Two things stay out of it, and are the same in every profile:

- **What each activity needs.** One table gives, for each kind of work, the size of model (small, medium, large), the effort, and whether hard
  or sensitive work raises it. A need above the ceiling is brought down to it, and this is noted. The core knows only the sizes; each harness
  says which model that is.
- **The protections.** Another agent validates, all the tests run at the moments chosen (S-47), the escalations are the same. One author writes what is reviewed
  together; the code of a hard or sensitive task is read right after the task, the rest once at the verification (Q-6).

**A second attempt is never the same as the first.** It receives the failure, repairs what exists, and goes one step up in effort, then in
model, within the ceiling.

The profile has a default for the project, and can be chosen with the need or for one run. An unknown value is refused before anything
starts. The final page says which loops stopped at their maximum, and why. Knowledge always gets one correction, then is dropped and noted.

- **It stops earlier when it no longer progresses:** the same failure comes back, or what was right is now wrong. A script sees
  it for a command. For a review, the reviewer says of each earlier finding whether it is still open, and the script compares.
- **A review must be able to end.** Only a serious finding, against the criteria given at the start, causes a rework; the others are noted.
  From the second round, the reviewer looks at what changed and at the findings still open.
- **No loop inside a loop.** A return from the verification reopens the task concerned, for one attempt.
- An interruption or a check that could not run is not a round, but the second one at the same place stops the loop.

**When the loop stops: a diagnosis, not an escalation.** A fresh agent, neither author nor validator, says why, from a closed list. The
answer follows from the cause:

| Cause | Answer | Human? |
| --- | --- | --- |
| Too big: several subjects in one run | the run is split (run document, section 4) | no |
| Wrong scope: the roadmap asks this run for the wrong thing | its scope is corrected, and the runs that depend on it are looked at again | no |
| Wrong approach | back to design, with what was learnt | no |
| Good approach, good check, but hard | the run goes up one profile and tries once more; shown on the final page (Q-11) | no |
| Wrong check | the check is corrected and reviewed, never made weaker | no |
| Author and validator disagree | this fresh agent settles it, against the criteria | no |
| An intention is missing | Runizer chooses and marks it "not confirmed" | only if a wrong guess is costly (S-32) |
| An access is missing, or the objective itself is wrong | the run is blocked | yes |

**Changing the scope of a run (S-22).** The agent of the diagnosis proposes, another agent validates, and a script checks that the runs
together still declare the whole objective. A finished run is never reopened. A scope is not reduced just to make a check pass: what is taken
out goes to another run not yet started, or is shown as missing on the final page, which lists every change of scope with its reason.

**Each answer serves once per run.** If the run stops again for the same cause, or no answer is left, it is blocked. This is what keeps the loop from
starting again one level up. **A silent agent:** no step completed for 30 minutes, it is stopped with all it started, its changes are undone, and it is launched once
more; the second time goes to the diagnosis.

**A wave ends without any limit of cost (S-25).** Its loops have a maximum, each answer serves once, a part is never split again and the
wave adds no other run to itself, except one repair (S-42): its length depends on the work, not on turning in circles. A script measures the cost and shows it, but
stops nothing. When the quota of the harness is used up, the wave pauses and resumes later: it is neither a failure nor an escalation.

**A block has a cause taken from a closed list, and a subject** (which check, which task, which access). A script can therefore see
that the same block comes back.

### 3.1 Findings: what do we see?

- **Receives:** the human's words (a need, an intention, a problem, an opportunity, an architecture to reach), and knowledge.
- **Does:** gathers facts in the code, the documents and the history. Keeps facts apart from opinions.
- **Hands over:** a short list of facts, each with its evidence, and what could not be observed.
- **Done when:** each fact can be checked by someone else.
- **Stops if:** the facts contradict the need (it is already met, or the problem does not show). The human then decides.

### 3.2 Diagnosis: why?

- **Receives:** the facts.
- **Does:** looks for the cause, and tries to prove it wrong. For an opportunity or a target architecture there is no cause to
  find: it shows what prevents the gain today, or the gap to the target.
- **Hands over:** the cause and how it was shown; the causes ruled out.
- **Done when:** the cause explains the facts, and something observable supports it.
- **Stops if:** the cause cannot be shown. Runizer escalates, and recommends an investigation instead of a fix.

### 3.3 Objective: what will be true once it is done?

- **Receives:** the need and the diagnosis.
- **Does:** writes a state, not an activity. Says how it will be observed, and what is left out.
- **Hands over:** the objective, the way to observe it, the starting value where there is one, the exclusions.
- **Done when:** the observation has been tried on today's project, and gives "not yet", or cannot be tried yet for
  a stated reason (the thing to observe does not exist).
- **If the need is vague** ("make it faster"), Runizer chooses what to measure, marks it "not confirmed", and tells the human at once
  without waiting.
- **If there are several objectives,** it keeps the first and files the others as needs.
- **Stops if:** nothing can observe the objective.

### 3.4 Solution: how do we get there?

- **Receives:** the objective, the diagnosis, the decisions already in knowledge.
- **Does:** compares real options, "do nothing" included, with cost, risk and what cannot be undone. Recommends one.
- **Hands over:** the options, the recommendation and its reason, then the choice.
- **Done when:** the choice is made. A fresh agent has reviewed steps 1 to 4 together, within the loop of section 3. A stop in steps 1
  to 3 is confirmed by a fresh agent before the human is called.
- **Decides:** Runizer, which keeps its recommendation and writes why. What cannot be undone is named here, and escalated with the
  roadmap.

### 3.5 Roadmap: in which order?

- **Receives:** the objective and the solution chosen.
- **Does:** cuts the work into runs. Each has a result that can be checked alone. Runs are linked only by real dependencies.
  Where going on blindly would be wasteful or dangerous, it adds a run that only checks. It groups in lanes the runs that can be done at
  the same time (S-30), whether or not the project allows it.
- **Hands over:** the runs, their expected results, their dependencies, their lanes, the limits (cost, what is off limits), the sensitive
  runs with the reason, the decisions still awaited, and the expected cost.
- **Done when:** a program has checked that every dependency exists, that there is no cycle, that no
  run is in the same lane as a run it depends on, and that every
  part of the objective is declared by at least one run; then a fresh agent has agreed that the cut really leads there.
- **Stops if:** only one run is left: no wave is needed, and the run takes over the file (S-10).
- **Decides:** Runizer. It escalates if the roadmap goes beyond a limit. It also asks **now** for what cannot be undone, naming the run
  and the target: that run and those that depend on it wait, the others start.

### 3.6 Supervision of the runs: where are we?

Carried by a program, not by a model. The assistant that started Runizer shows progress and passes questions on.

- **Receives:** the roadmap.
- **Does,** in a loop:
  1. take the first run whose dependencies are done, or all those of its lane if the project allows it;
  2. give it its need, the advice of earlier runs and knowledge;
  3. let it go through its seven phases;
  4. read its result on disk, not in what the agent says;
  5. go on; if the run is blocked or waits for the human, skip the runs that depend on it.
- **Hands over:** the state of each run, with the evidence: not started, skipped, running, waiting, blocked, done, given up or split.
- **Done when:** no run can start any more.
- **Decides:** nobody while it moves. For a blocked run the human has three answers. They may give one as soon as they are
  told; Runizer insists only when nothing else can move (Q-2):

| Answer | Effect |
| --- | --- |
| Unblock | the human answers the question or lifts the obstacle; the run resumes at the phase named by the answer: the agent who asks says, for each option, where it leads |
| Give up the run | the runs that depend on it are given up too; the wave goes on with the others, then closes |
| Close the wave | the closing says what is missing; a new wave can start from there |

"Unblock" is not offered when the objective itself is wrong, nor after the same block
twice: this is what keeps the wave from turning in circles. **A wave blocked before its first run** has the same three answers, on the
step instead of the run.

**Lanes (S-30)**

The roadmap decides what **may** be done together, the setting whether it **is**. With the setting off, the runs of a lane are simply done one after
the other: the roadmap is the same. How it works when runs are done together, to be confirmed by the specification:

- **Each run has its own copy of the project** (a separate folder and branch). Two runs never write in the same folder.
- **They come back one at a time.** A finished run joins the branch of the wave, its tests are run again there, then the next one. The
  retrospective and the closing are also done one at a time, on the joined state: all of them write in the same knowledge.
- **If two runs do not fit together,** the lane was wrong: the second one goes back to its code, on top of the first. That is a round of the loop,
  not a call to the human.
- **A blocked run** does not stop the others of its lane.
- **Not possible** when the project wants no commit, or work on its current branch: the runs are then done one after the other, and Runizer says so.
- **What is shared outside the files** (a port, a database, a test environment) also prevents two runs from being in the same lane.

**Consequences of S-8**

- A blocked run leaves unfinished changes. They must be set aside, and the project put back to its last sound state, before an
  independent run starts. Otherwise the next run inherits the broken work.
- To resume that run, its changes are put back on the current state and its checks replayed. If they no longer fit, that is a new
  block, with its own cause.
- The project may have moved elsewhere. Before a run starts or resumes, and before the closing, the branch of the wave (or of the run) takes in
  the current state of the branch it came from, if it moved, and the tests are run again. A conflict is repaired by an agent, never a block (S-40).

### 3.7 Closing: is the objective reached?

- **Receives:** the runs and their evidence, the objective and its observation, the decisions and rules proposed by the retrospectives.
- **Does:** replays the observation of step 3.3 on the real result, whatever each run said. Rationalises
  knowledge as a whole, where each run only did its own part (S-18), then adds the lasting decisions and rules. Archives the wave
  file.
- **Hands over:** one page: objective reached, partly reached or not reached; what changed; what is not proven; what to try;
  the choices made without the human, first those on which the most was built; the rules added; the knowledge removed; the runs done in
  light form; the cost; the needs discovered.
- **Done when:** the page is written, and each decision or correction it lists is in knowledge. The wave closes even if the
  objective is not reached (Q-3).
- **Decides:** Runizer, after a fresh agent has reviewed what enters knowledge. A rule that loosens a protection is
  escalated and filed as a need: the wave closes, and a later run or wave writes the rule if the answer is yes. The human picks the needs
  whenever they want.

## 4. Escalation: the only time the human is needed

The human gives the need, and that is the launch. Runizer then goes to the closing by itself. It escalates only what
the agents, author and validator, cannot arbitrate (S-20):

| Case | Example |
| --- | --- |
| It cannot understand | the need is already met or contradicts the facts; no cause can be shown; nothing can observe the objective |
| It cannot undo | a critical task or solution: data deleted, something live touched, a push the project has not asked for |
| It cannot know | an intention that no document gives, **and** a wrong guess would be costly: undoing the commit of the run would not be enough (S-32). Otherwise it chooses, and marks the choice "not confirmed" |
| It cannot go on | an access is missing, a run is blocked, the objective proves wrong |
| It would loosen a protection | a rule that weakens a test, widens a right or a limit, or reduces what is escalated |
| It would go beyond a limit | cost, duration, files off limits; only if the human or the project gave one |

- An escalation is **one question**, readable alone, with the options and a recommendation.
- It is sent at once. Everything that does not depend on it goes on; the wave waits only when nothing else can move (S-12).
- Without an answer Runizer never decides in the human's place on these cases. It waits, and what is done stays safe.
- **What cannot be undone:** a yes covers one execution, on the target named. If the action changes, if it fails, or if it was
  interrupted, Runizer asks again. It never retries it alone.
- **Security is not Runizer's job (S-20).** The harness has its own guardrails, set by the operator; Runizer neither copies nor bypasses
  them. If the harness refuses an action, the agent looks for another way; if there is none, the run is blocked like for a missing
  access.
- At any time the human may look, correct or stop. Nothing asks them to.

What makes this acceptable: the work stays on its own branch, a run can be undone except for what the human approved, and the final page lists the choices
Runizer made by itself.

**Branches, commits and pull requests (S-24)**

The project says it once, in its settings (S-29); a script applies it. What it may set:

| Setting | Choices |
| --- | --- |
| Branch | one per wave, one per run, or the current branch |
| Commit | one per run (usual), or none; the form of the message |
| What is committed | the change, knowledge and the measures (S-34); the wave and run files or not |
| Parallel runs | no (default), or yes |
| Parallel tasks | no (default), or yes |
| Exit | nothing, push, or pull request, per run or per wave; who merges |

- What the project has set is a yes given in advance: a push or a pull request it asks for is not an escalation.
- A push or a pull request needs an explicit setting. From the contribution guide and the history, Runizer takes only the form of messages and names.
- **With one pull request per run,** a run that depends on another starts from the branch of that run, without waiting for the merge. An
  independent run starts from the branch of the project. If a review asks for changes once the run is closed, that is a new need.
- A next wave starts from the branch of the project. If the previous wave is not merged yet, Runizer says so at once: its changes and
  its knowledge would be missing.
- If the project wants no commit at all, a blocked run cannot be set aside safely: the wave then stops at the first block.

## 5. What changes

It compared Runizer with a former tool, which is not public: left out.

## 6. Questions for the operator

Q-1 to Q-4 were accepted as recommended on 2026-12-22, then S-16 settled Q-5 and overrode Q-1 and Q-4.

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| Q-1 | One stop or two before the runs? | two: choose the solution, then launch | the roadmap depends on the choice; showing both at once invites a yes to everything |
| Q-2 | When is the human told about a blocked run? | at once, but asked to answer only when nothing else can move | no surprise at the end, no needless interruption |
| Q-3 | What if the objective is not reached although every run is done? | the wave closes and says so; the gap is a new need | a wave that adds runs to itself never ends |
| Q-4 | Does "go to the end" also choose the solution? | yes, except when it cannot be undone | otherwise the request means nothing |
| Q-5 | Given S-15, is "go to the end" the default? | yes, and there is no planned stop at all | the work stays on its own branch and is never pushed unasked, so a wrong choice can be undone. The stops of section 4 remain: no shown cause or objective, nothing that cannot be undone, nothing left that can move |
| Q-6 | May one agent write what one validation reads together? | yes, in every profile; the code is read once per run, and right after the task when it is hard or sensitive | five full runs of four tasks take about 84 agent calls with separate authors and a reader per task, about 50 without. Each piece of work is still validated by another agent |
| Q-7 | What does Runizer do when the project says nothing? | one branch for the wave, one commit per run, no push, no pull request, no merge; the final page says where the branch is | nothing leaves the machine without the project having said so, and the merge stays with whoever reviews |
| Q-8 | Is there a limit of cost when the human gives none? | **No (S-25).** The first recommendation, a limit by default, was rejected | a long wave is not a sign of bad management |
| Q-9 | When a run is too big, is it split inside the wave? | yes, once, into two or three parts which share exactly its checks. **Accepted with S-22** | it is the operator's idea. The number of runs stays bounded, since a part is never split |
| Q-10 | What does a profile hold, and which values? | the table of section 3: loops and models, as a ceiling; the default is LOW (S-26) | a profile is a ceiling of models, with a separate table of needs; the first draft here mixed the two. Nothing shows that five attempts help, so HIGH differs by its models. MEDIUM and HIGH are a judgement |
| Q-11 | May a run go up one profile by itself? | yes, once, only for this run, when the diagnosis says "hard". Never down by itself | otherwise a run that is only hard would be blocked and would call the human. It costs more and loosens nothing |

All are answered (S-22, S-25, S-27). Q-9 and Q-10 detail S-21, which two
fresh agents challenged (the loop, the split).

## 7. Counter-review (2026-12-22)

A fresh agent read the first version: 10 findings (4 high, 5 medium, 1 low), all applied. The main ones: a failed checkpoint had no
exit, a wrong roadmap could loop, resuming ignored the work set aside, and there was no way back before the launch.

After S-15 to S-19, three fresh agents read the wave, the run and the knowledge together, from three angles: coherence, simulated
cases, script or agent. 30 findings, many of them shared. All are dealt with here, except three that change something
accepted (Q-6 to Q-8), and a few repetitions between the documents. These corrections have not been reviewed in turn. The main ones: the question about what cannot
be undone came at an unclear moment, the checks of a run were never tried before the code, and a run alone had no final page.
Simplified on the way: one rule for attempts instead of about eleven (replaced since by the loop, S-21), no more checkpoint as a separate object, one
retrospective per run. One finding was applied, then **rejected by the operator** (S-20): a script that recognises dangerous
commands and forces an escalation.

## 8. Next step

The run, phase by phase: `ana-20261222-run-in-detail.md`. Then knowledge: what it holds and how it stays short.
