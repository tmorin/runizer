---
id: LATER
type: plan
status: set aside
concern: What was designed for after version 0.1, and waits for a real need
---

# Later

**Set aside on purpose (S-149).** All this was designed before anyone had used Runizer. It is kept as it was, and **not kept in agreement with the rest**: when use asks for a part, that part is written again, from what use showed, in `spec/`, and leaves this page. The wave remains the goal of the product: it comes after a run alone that serves.

- The scenarios SC-03 to SC-14 and the kinds of line of the journal stay where they are: they cost nothing. The rows that need what is here wait with it.
- The whole design as it stood, with its eleven guides that no program used: `git show design-2026-12-24:docs/`.

## 1. The versions after 0.1

| Version | What the human can do with it | Stories |
| --- | --- | --- |
| **0.2 A wave** | give a need, and get it done in several runs, for hours, alone | SC-03, SC-04, SC-05, SC-06, SC-10, SC-11 |
| **0.3 A living project** | use it on an old project, that others change, whose tests are slow or red; it learns, measures before choosing, and is followed on a screen | SC-07, SC-08, SC-12, SC-14 |
| **0.4 Several at once** | change several repositories; let runs go side by side | SC-09 |
| **0.5 OpenCode** | the same with another harness | SC-13 |
| **1.0 For everybody** | install it without knowing its authors; files that later versions still read | all |
| **1.1 Pull requests** | pull requests, one branch by run, waves without commits | the variant of SC-03 |

After, without a plan: other harnesses, other systems, by the community (S-90).

**Two moments to decide.** After WP-13: does a wave hold for hours, alone, and does its result serve? Does our own engine still suit (S-89)? With need 8 of the comparison, and one real need of the operator. After 0.3: does it serve on real, old projects, before it grows and is opened to others? With the projects of the operator.

**The requirements of the wave** (section 4), by version: **0.2** WV-10, WV-12, WV-13, WV-14, WV-20, WV-21, WV-22, WV-23, WV-24, WV-25, WV-26, WV-27, WV-28, WV-30, WV-31, WV-32, WV-33, WV-34, WV-38, WV-40, WV-41, WV-42, WV-43, WV-44, WV-45, WV-46, WV-52, WV-60, WV-61, WV-63, WV-64, WV-65, WV-68, WV-69, WV-80, WV-90, WV-91, WV-92, WV-93, WV-95, WV-97; **0.3** WV-36, WV-37, WV-47, WV-48, WV-49, WV-53, WV-66, WV-67, WV-81; **0.4** WV-70, WV-71, WV-72, WV-73, WV-74, WV-75, WV-76, WV-77, WV-78, WV-79; **1.1** WV-54, WV-82, WV-83, WV-96.

## 2. The work packages after 0.1

| Id | Package | Holds | Proof |
| --- | --- | --- | --- |
| | **0.2 A wave** | | |
| WP-10 | **All goes well** | the seven steps of a wave, runs one after the other, chain from the need to the proof and `trace`, page | SC-03; the rows of SC-11 about a wave |
| WP-11 | **It waits** | questions while the rest goes on, actions asked at the roadmap, work set aside and taken again, `close` | SC-04, SC-10 |
| WP-12 | **It does not advance** | split, change of the roadmap, partly reached; a run alone that becomes a wave | SC-05, last variant of SC-02 |
| WP-13 | **It lasts for hours** | the bad night on a whole wave, limits given, pause before the end of the quota (S-82; its threshold is chosen here) | SC-06, then a real wave of several hours |
| | **To decide: does a wave hold?** | | |
| WP-14 | **MCP server** | the same commands through another door | SC-03 driven by MCP |
| | **0.3 A living project** | | |
| WP-15 | **The project moves** | origin taken in, conflict repaired, push | SC-07 |
| WP-16 | **Only the tests that serve** | durations, partial or complete, clock, debt, which run broke a test | SC-08, steps 1, 3 and 4 |
| WP-17 | **Red and unstable tests** | list, repair of the tests, repair run | SC-08 |
| WP-18 | **Knowledge as a whole, skills of the project** | rationalise, merge, correct a document, what the human removed; the skills of the project listed | SC-12; the stories of `spec-05`, section 8 |
| WP-19 | **To measure before choosing** | technical analysis, its copy | SC-14 |
| WP-20 | **To see** | dashboard; the figures from one wave to the next | a wave followed on the screen; the figures of our own waves |
| | **0.4 Several at once** | | |
| WP-21 | **Several repositories** | a run changes one; locks, branches and tests of each | SC-09, its runs one after the other |
| WP-22 | **Runs side by side** | lanes, copies, joins | SC-09 |
| | **0.5 OpenCode** | | |
| WP-23 | **OpenCode** | its adapter, and nothing else (PR-16) | SC-13, then SC-02 and SC-03 with the real OpenCode |
| | **1.0 For everybody** | | |
| WP-24 | **For everybody** | forms that later versions still read (DR-24), licences (DR-26), security and contributions (DR-27), README, npm, one file for those without Node | someone who does not know Runizer does SC-01 alone |
| | **1.1 Pull requests** | | |
| WP-25 | **Pull requests and one branch by run** | what the specifications mark [later] | the variant of SC-03 |

## 3. The requirements, but those of the wave

### From `spec-01-common.md`: common ground

| Version | Id | Who | Requirement |
| --- | --- | --- | --- |
| 0.2 | CG-C5 | S | Only the script writes an exception, from a closed list, each lifting one gap: `missing`, gap 4 (WV-61); `left-on-list`, gap 7 (WV-37, RN-B0) |
| 0.2 | CG-C9 | S, V | At the objective of a wave, each of these subjects is answered (S-111): speed, security and private data, reliability, access for all, maintenance, compatibility. "Concerned", with a criterion, which cites a choice "not confirmed" if nobody asked for it; "covered", with an item of knowledge; or "not concerned", with the reason. The script checks that each is answered; the validator, that the answer is right |
| 0.2 | CG-CA | S | **For each criterion, one state, from what the script saw. The first that applies:** `confirmed`, `false` or `not observed`, given by the closing (WV-90); `no run`, when none promises it any more; `seen false`, at the last run that observed it; `waiting`, when a run that promises it waits or is blocked; `not started`, when none of them has started; `under way`, when one is not finished; then, all being `done`, `seen true`, or `checks passed` if it is observed by reading. A run counts once it is `done`. With it: the runs that promise it, and each proof: test, command or reading, its repository, and the run where it was seen last. The run at fault appears once the diagnosis, or the closing, has named it (CG-A9). When the tests cannot be named: "whole suite" (CG-AE) |
| 0.2 | CG-CC | S | `trace` shows the chain of a statement both ways, down to its proofs and up to the words of the need; without a name, the criteria and what is missing. It only reads |
| 0.3 | CG-76 | S | A command shows the figures of the final page from one wave to the next, from the committed files (`docs/ana/ana-20261222-metrics.md`, section 4) |
| 0.2 | CG-75 | S | When a cost or a duration limit was given, it is compared before each launch. Reached, the wave pauses and asks one question, of kind `limit`: raise it for this wave, or close. A launch already moving may go beyond, and the page says by how much. Unknown figures are shown with the comparison. After the answer "close", limits are no longer compared. What the launches still moving have already spent counts |
| 0.3 | CG-82 | S | A push or a pull request needs an explicit setting |
| 0.4 | CG-8C | S | Each repository declared has a name, a path and its own values: branch, commit, exit, test, prepare. At the start, for each: it exists, is a git repository apart from the others, is clean (CG-83) unless it is only read, a restore point can be taken (CG-87). Otherwise the start is refused, naming it. One, and only one, has the path `.`: the project. A repository on `commit: never` may be read, and no run of a wave may name it |
| 0.4 | CG-8D | S | A lock is put in each repository, in the folder git keeps for that working folder, which differs from one worktree to another. A repository only read is not locked. A repository locked by another wave is refused, by its name; the lock of a dead process is taken over, as in CG-06 |
| 0.4 | CG-8E | S | **A run changes one repository,** named by the roadmap. Its agents are launched there; they may read the others. A change they make in another one is undone, and the work counts as failed. Knowledge is not concerned: it is the script that writes it in the project (RN-61) |
| 0.4 | CG-8F | S | A file is named `<repository>:<path>`; without a name, it is in the project |
| 0.4 | CG-8G | S | The branch of the wave has the same name everywhere. In a repository other than the project, it is created just before the first run that changes it |
| 0.4 | CG-8H | S | Origin, foreign changes, restore points, test command, clock and list of tests to repair are kept for each repository. The clock of each counts every launch of the wave once the wave has changed any repository, as a change in one may break another. The complete pass before an action that cannot be undone covers every repository declared |
| 0.4 | CG-8I | S | When a run changed another repository than the project, its knowledge and its measures go in a second commit, in the project, of kind `knowledge`, made just after its own. After a crash between the two, the second is made on resuming |
| 0.2 | CG-94 | S | `runizer mcp` gives an assistant the commands of the command line, with the same refusals. It answers without waiting for the work, which goes on when the server or the harness ends (S-92). The options reserved by CG-67 and the commands of KN-54 are refused there, with the command that the human must type. There, `start` does not stay open: the assistant reads `status` |
| 0.3 | CG-95 | S | `runizer dashboard` shows waves, runs, tasks, rounds, questions, and the criteria with their chain (CG-CA, CG-CC), from the journals, the accepted results and the measures, committed or still in `local/`, and follows them as they change (S-93). It only reads: it has no button, writes nothing, and stopping it changes nothing. It listens on the machine itself only, and refuses a request that names another host |
| 0.3 | CG-A1 | S | **Partial**: the tests the change can break. **Complete**: all the tests, and all the criteria already met that are commands. **Clock**: duration of the launches of agents since the last complete pass, divided by the duration of that pass. It goes on from one wave to the next |
| 0.3 | CG-A3 | S | A complete pass is made: at a verification when the clock has reached 4 (`share`); at a verification of a change of wide or unknown effect, when the origin is taken in without `related`, and at a closing, when it has reached 1; before an action that cannot be undone, always; at the start, or as soon as the test command is accepted (CG-1A), when no duration is known. Otherwise partial, and the debt is shown |
| 0.3 | CG-A4 | S | The result of a complete pass is kept with the state of the files, `.runizer/` and knowledge left out unless a test or a check reads them. The same state is never tested twice |
| 0.3 | CG-A5 | S, V | Partial comes from the command `related`, which receives the files changed; otherwise from the planning, whose reviewer judges the list, plus the command `fast` if there is one. The same two say whether the effect of a change is wide or unknown. The script adds the tests written or changed, and those that failed since the last complete pass |
| 0.3 | CG-A6 | S | Order: the tests that failed lately, those just written, then from the fastest to the slowest. If partial would last longer than the work of the run, its slowest tests are left to the next complete pass, and named (S-65). The tests named by the checks of the run are always run |
| 0.3 | CG-A9 | S | A test red and not on the list is **newly red**. The script runs it on the commit the wave started from: red there too, it joins the list. Otherwise it is run on the commit before the run under way: green there, the run under way is at fault, and repairs it; red there, it does not count against that run (CG-41), and the diagnosis names the run at fault by reading the commits made since the last complete pass. An earlier run leads to the cause `earlier-run-wrong`; a merge of the origin is repaired as in WV-48. These runs are made in a separate copy, made ready (WV-76). If a test that passes in the folder, never on the list nor changed by the wave, fails there, the copy proves nothing: the newly red test counts as passing at that commit. So does a test absent from it. When no run is under way, at the closing, the second one is not made. With several repositories, a commit is here the set of their commits at that moment |
| 0.3 | CG-AB | S | When a complete pass finds an error that partial had missed, it is counted in the measures and on the final page. Nothing is deduced from it for the next runs (S-105) |
| 0.3 | CG-AC | S | The run under way repairs an unstable test only if it wrote or changed it, or if one of its checks depends on it. If this fails, or in every other case, the test joins the list |
| 0.3 | CG-AH | S | The final page gives the duration of the suite, its growth, its slowest tests, the list, the misses and the debt |

### From `spec-03-run.md`: the run

| Version | Id | Who | Requirement |
| --- | --- | --- | --- |
| 0.3 | RN-31 | S | A task of repair is added for each test of the list (CG-A8) that a check needs. In a run alone, also for those among the partial tests. If the list is learnt only after the review (CG-1A), and a check needs a test on it, the planning is redone: one round |
| 0.3 | RN-44 | S | An unstable test met under CG-AC gives a task of repair, added to the plan |
| 0.2 | RN-80 | A | The diagnosis proposes two or three parts, in order, and shares the checks among them, with their requirements. Each part names its one repository. More than three repositories: it is a block `no-answer-left` |
| 0.2 | RN-81 | S | Each check is in exactly one part, none is added. The run is not itself a part |
| 0.2 | RN-82 | V | Are there really several subjects, each verifiable alone? A split because of a second repository (RN-A6) or of an action (RN-36) needs only parts that each leave the project working |
| 0.2 | RN-83 | S | The places in the roadmap follow WV-65. Each part receives the limits of the run, its checks with their requirements, and the first design as advice. It starts at the design; its checks are reviewed with its planning |
| 0.2 | RN-84 | S | The last part has all the checks of the run at its verification |
| 0.2 | RN-85 | S | **During the code,** all the work is set aside, and given to the parts as advice (S-105) |
| 0.2 | RN-86 | S | A run alone that is split becomes a wave, in state `supervising`, whose steps 1 to 4 are its needs, whose criteria are its checks and whose roadmap is its parts. The identifier is kept. With `commit: never`, it is not split: it is a block, and the human is asked to cut the need |
| 0.4 | RN-A6 | S | It changes one repository, the project unless the need names another. If its needs show that two must change, it goes on as a wave (RN-86) |
| 0.3 | RN-A3 | S | When every other check is yes, and before any action: its work is set aside, the origin taken in, its work put back (WV-47, WV-51, WV-52), then the tests run with the clock of a closing (CG-A3). If files changed, the verification is done again, which is not a return; a failure there is an ordinary failure. Work that does not fit is repaired as in WV-48; if that fails, the merge is undone and the page says so (WV-49). After an action, the origin is no longer taken in. The page is that of a wave, with the demands in place of the criteria (CG-CB) |
| 0.3 | RN-B0 | S | **The repair of the tests** (WV-36) has one check per test, and one task per test or per group of tests with the same cause. A task that reaches its maximum is undone, and its tests stay on the list: no diagnosis, no block. The verification asks that no test be newly red; if one still is after the returns, the tasks are undone from the last one until none is. Each check cites its test, not a statement; one that stays on the list ends `left-on-list` (CG-C5) |
| 0.3 | RN-B1 | V | Is it the code or the test that was wrong? Was the intention of the test kept? |
| 0.3 | RN-B3 | S | An unstable test is never "already true". Its check is ten passes in a row on the same files, or three if one pass lasts more than ten minutes |
| 0.3 | RN-B2 | S | **The repair run** (WV-66) is a full run. Its needs receive the failures, the run at fault and its page. Its requirements and checks may cite the checks they restore |

### From `spec-04-knowledge.md`: knowledge

| Version | Id | Who | Requirement |
| --- | --- | --- | --- |
| 0.3 | KN-04 | S | Every link leads somewhere. When an item is renamed or merged, the script corrects the links to it |
| 0.3 | KN-25 | S | The rules and items removed by a human, found in the history of git, are given to the author and the validator. Such a rule is not proposed again without a new fact |
| 0.3 | KN-30 | S | The order asked is: rationalise, complete, then add. The author receives the sizes, the doubtful items and the number of times each item was given to a phase |
| 0.3 | KN-32 | V | Is the meaning of a rule or a decision unchanged by `shorten`, `merge` or `move`? A change of meaning is a `correct`, refused on an item confirmed by the human (KN-33) |
| 0.3 | KN-34 | V | `correct-document`: is it a fact proven false, and not an intention written by a human? Otherwise the gap is only reported. In an instruction file for agents (`CLAUDE.md`, `AGENTS.md`), an instruction is an intention: only a fact is corrected, a command or a path for instance (S-57), and nothing that loosens a protection (KN-23) |
| 0.3 | KN-37 | A | Two items or documents that disagree: corrects one with evidence, otherwise reports it |
| 0.3 | KN-55 | S | If the settings say `index_line: true`, one line pointing to the index is added to the instruction file for agents of the project |

### From `spec-05-agents.md`: agents

| Version | Id | Who | Requirement |
| --- | --- | --- | --- |
| 0.3 | AG-27 | S, A | **A technical analysis (S-142)** is asked by `solution` or `design` when it cannot choose without measuring, and the choice is hard to undo, binds several runs or commands the rest. It hands back with `analysis_asked`: one question, and why. The script launches `tech-analysis`, has it reviewed, then launches again the one that asked; no round is counted. Once accepted, the analysis is an input of every later `solution` or `design` of the wave or run, parts of a split included. Two for a wave, two for each run |
| 0.3 | AG-28 | S | It works in a copy: the repository of the one that asked, at its commit, without a branch; `prepare` is run if known, otherwise the agent makes it ready; other repositories are read in place. In this copy nothing is watched nor put back, for the analysis and its review; outside, CG-14 applies. What it measured with, and the output, are kept in `raw/<launch>/`: its commands are never run again by the script. The copy is removed when the analysis is accepted or dropped, or at the next start if nobody waits for it |
| 0.3 | AG-29 | S | **It never blocks:** no copy, no result, handed back, not accepted at the maximum of its reviews, or none left to ask: the one that asked is launched again with what exists, and chooses by the principles, or asks the human if a wrong guess is costly (RN-21) |
| 0.3 | AG-22 | V | For a test repaired, RN-B1 is answered by `read-task` if the task is hard or sensitive, otherwise by `verification` |
| 0.2 | AG-23 | S | If `review-observation` still asks for a rework at the maximum of the profile, the criterion is "not observed". There is no diagnosis (WV-91) |
| 0.3 | AG-30 | S | The adapter names the folders where its harness keeps the skills of a project, at the root and in the folders below. In the repository of the launch, the script reads the name and the description of each `SKILL.md` that git knows. Without a name, that of the folder; without a description, the first line of the text |
| 0.3 | AG-31 | S | The list is made at the start of each run, from its commit of departure, and does not change during the run. For a `repair` outside a run, it is made from the commit it works on |
| 0.3 | AG-32 | S | It is given to `needs`, `design`, `planning`, `task`, `light-work`, `repair`, `review-plan`, `read-task`, `verification` and `review-repair`: for each skill, its name, the first 200 characters of its description, its folder. Thirty at most, those nearest to the root first, then by name; the number left out is said, with where they are |
| 0.3 | AG-33 | A | The planning may name the skills that a task has to follow |
| 0.3 | AG-38 | S | A skill named there that is not in the list is refused: a round. Those named are given first, as such, to the task and to those who judge it |
| 0.3 | AG-34 | A, V | Reads a skill before a work it covers. Its paths are taken from its own folder. The brief wins over a skill: one that commits, deploys or launches agents does not make the agent do it. A validator holds against a change only the skills it had to follow, or a rule of the project |
| 0.3 | AG-35 | S | A skill that its harness reserves to the human is not listed; the adapter recognises it. Nor are the skills of the account of the human, and those brought by plugins (S-125) |
| 0.3 | AG-37 | S | A skill is a text to read. The list and the text are given as they are: what a harness adds when it opens a skill itself (values put in place, commands run, tools of its own) does not act. The tool that opens them is not in the short list of CG-18 (S-124); a project that adds it by `tools` takes its weight |

### From `spec-07-engine.md`: engine

| Version | Id | Who | Requirement |
| --- | --- | --- | --- |
| 0.4 | EN-21 | S | A run that joins keeps the folder of the wave from its join to its commit, retrospective and closing included (WV-71). The others of its lane go on in their copies. If it becomes `waiting` or `blocked` in the meantime, or goes back to its code (WV-72), its work is set aside and the folder is given back |

### From `spec-08-harness.md`: link with the harness

| Version | Id | Who | Requirement |
| --- | --- | --- | --- |
| 0.5 | HA-21 | S | If the harness cannot impose a form, the result is the last text of the agent, which must be JSON alone; JSON between two lines of three backquotes is accepted. Nothing is looked for inside a sentence |

## 4. The wave

From a need to a final page. The reasons are in `docs/ana/ana-20261222-wave-in-detail.md`; the words, files, exchange with agents, loop, diagnosis,
escalation, git and tests are in `spec-01-common.md` (CG-nn) and are not repeated. **[later]** marks what the first version leaves out.

### 1. Launch

WV-01 to WV-03: `spec/spec-03-run.md`, section 15.


### 2. States

| State | Meaning |
| --- | --- |
| `analysing` n | step n, from 1 to 5, is moving |
| `supervising` | step 6 |
| `closing` | step 7 |
| `closed` | the end, with `reached`, `partly` or `not-reached` |

Two marks are added to a state, and are not states: **paused** (CG-91), and **waiting**, computed: nothing moves, nothing can start, and at least one question is open.

| From | Event | To | What is done |
| --- | --- | --- | --- |
| none | launch accepted | `analysing` 1 | WV-02, WV-03 |
| none | a run alone is split (RN-86) | `supervising` | its needs stand for steps 1 to 4, its parts for the roadmap |
| `analysing` 1 to 3 | result accepted | next step | |
| `analysing` 1 to 4 | the step asks to stop | the same | a validator confirms the stop: a question is sent. Or refuses it: back to the author, one round (CG-47) |
| `analysing` n | result refused by the script, or rework asked at step 5 | the same | one round (CG-47) |
| `analysing` 4 | a technical analysis is asked | the same | it is made and reviewed, then the step is taken up again with it (AG-27) |
| `analysing` 4 | result accepted | the same | the review of the four steps starts |
| `analysing` 4 | review passes, and the commands that waited give what was announced | `analysing` 5 | CG-1A |
| `analysing` 4 | review passes, a command does not give what was announced | the step of that command | one round (CG-1A) |
| `analysing` 4 | review asks for a rework | the earliest step with a serious finding | the steps after it are redone; one count for the four (CG-47) |
| `analysing` 5 | checks and review pass | `supervising` | WV-44 |
| `analysing` n | loop stopped, or the roadmap handed back (AG-21) | the step named by the diagnosis (CG-50) | |
| `analysing` n | block | the same | a question is sent: correct and go on at the step named, or close |
| `supervising` | a run changes state | the same | WV-40 to WV-54 |
| `supervising` | scope changed, run split, repair run added | the same | WV-60 to WV-69 |
| `supervising` | every run is at an end state | `closing` | |
| `closing` | the repair run applies, and the closing was asked neither by the human nor because of a limit | `supervising` | WV-66 |
| `closing` | page written, commit made | `closed` | |
| any but `closed` | the human closes the wave | `closing` | WV-13 |
| any but `closed` | answer to a question | the state named by the option | CG-64; for a question about a run, the state of the wave does not change |
| any but `closed` | pause, resume | the same | CG-91 to CG-93, CG-97 |
| any but `closed` | result of a launch | the same, or the lines above | also accepted while paused; refused if the launch was stopped or its step redone |

| Id | Who | Requirement |
| --- | --- | --- |
| WV-10 | S | Any event not in this table is refused, and changes nothing |
| WV-12 | S | A wave never closes because the human did not answer |
| WV-13 | S | When the human closes the wave, in this order: no new launch of a run; the launches moving are stopped; the unfinished work of each run is set aside (WV-51); the runs not finished are given up; the questions open are closed; then the closing |
| WV-14 | S | If the wave closes because a limit was reached, the closing launches no agent: a criterion that needs reading is "not observed", and the decisions and rules proposed are filed as needs. No complete pass of the tests is made; the page says so |

### 3. Steps 1 to 4: understand and choose

One author writes the four, one step after another; one review reads them together (S-27).

| Step | The result holds | The script checks | The validator asks | Stops when |
| --- | --- | --- | --- | --- |
| Findings | the demands `N`; facts `E`, each with its evidence (file, command and output, quote of a document, words of the human); the test command, if nobody gave it; what could not be observed; other needs met | each fact has evidence; files exist; quotes are found; after the review (CG-1A), commands are run again if they are declared harmless to repeat, and the test command is tried | does the evidence support the fact? is an opinion shown as a fact? is every part of the need in a demand? | the need is already met, contradicts the facts, or asks only for what no agent may change (CG-24) |
| Diagnosis | the cause, what shows it, how it was tested; causes ruled out and why. For an opportunity: what prevents the gain; for a target: the gap | the facts named exist; at least one attempt to prove it wrong | does the cause explain the facts? | no cause can be shown |
| Objective | criteria `C1`..`Cn`, each a state with its observation (command, or what to read) and its starting value; exclusions `X`; needs put aside; the answers on the non-functional subjects (CG-C9) | after the review (CG-1A), commands are run on today's project: "not yet", or the reason why it cannot be tried | is it the need, no more, no less? would the observation see a failure? | nothing can observe it, even by building a means to do so, or everything is already true |
| Solution | options, "do nothing" included, each with cost, risk, what cannot be undone; the choice and its reason | two options at least; the fields are there; the decisions of knowledge it goes against are named | does the choice follow from the objective and the facts? was an escalation missed? | the choice must be escalated |

| Id | Who | Requirement |
| --- | --- | --- |
| WV-20 | S | Each step receives the accepted results of the earlier ones, and cites their statements, not the conversation that produced them |
| WV-21 | S | A result whose checks fail goes back to the author without calling a validator. It counts as a round (CG-47) |
| WV-22 | V | A stop asked in steps 1 to 4 is judged at once by a fresh agent |
| WV-23 | A | If the need is vague, chooses by the principles (CG-6D) what to observe and marks it "not confirmed" |
| WV-24 | A | If there are several objectives, keeps the first and files the others as needs. The demands put aside are answered by exclusions that name the needs filed |
| WV-25 | S | Once the first run has started, the criteria no longer change (S-22). An answer of the human that changes an intention after that gives a demand, written by the script and answered by a requirement or a check of a run not finished, or by an exclusion that names the need filed |
| WV-26 | A | If the choice goes against a confirmed decision of knowledge, says so and why. Changing a decision confirmed by the human is escalated, as `understand`: two intentions of the human disagree |
| WV-28 | A | A choice of technology that binds several runs is made here, not in the runs |
| WV-27 | S | The list of tests to repair (CG-A8) is known before step 5 |

### 4. Step 5: roadmap

**The result holds,** for each run: expected result, criteria it declares, runs it depends on and why, lane, repository (CG-8E), form (`full` or `light`), profile if different, sensitive or
not and why, files or parts probably touched, what is shared outside the files (port, database, environment), what cannot be undone and its target. For the whole: estimated cost, with how it was
estimated.

| Id | Who | Requirement |
| --- | --- | --- |
| WV-30 | S | Dependencies exist and form no cycle. Two runs of a lane do not depend on each other, even through others, and name nothing in common, files or not |
| WV-31 | S | Every criterion is declared by at least one run. A run that declares none says what it is for. A roadmap may hold a single run |
| WV-32 | S | A run with something that cannot be undone, or named sensitive, is not `light` |
| WV-33 | V | Do the runs together lead to the objective? With several repositories, does each run leave the others working, in the order planned? Does each have a result that can be checked alone? Does one hold several subjects? Are the dependencies and the lanes real? Is a light run really light? Do two runs deliver the same thing? |
| WV-34 | S | If a limit was given and the estimate goes beyond, escalates before the first run |
| WV-36 | S | If there are tests to repair, the script puts a run before all the others: **the repair of the tests** (S-41). Nothing depends on it. Each test is one of its checks (RN-B0). A wave made from a run alone that was split has none: only the tests related to its change are repaired (CG-A8). With several repositories, it is made of one run for each repository concerned, one after the other |
| WV-37 | S | The repair of the tests keeps what it repaired and ends `done` even if some tests resist: these stay on the list and are shown on the final page (CG-A8). It never blocks the wave: a block ends it `done`, with what it repaired |
| WV-38 | A | Plans a run to build tests only when several runs need the same means of checking (S-43) |

### 5. Step 6: supervision

**States of a run seen by the wave:**

| State | Meaning | End? |
| --- | --- | --- |
| `not-started` | waits for its turn or its dependencies | |
| `running` | one of its phases is moving | |
| `waiting` | needs an answer of the human, or the repair run; its unfinished work is set aside | |
| `blocked` | cannot go on; its unfinished work is set aside | |
| `done` | verified and closed | yes |
| `given-up` | by the human, or because it depends on a run given up | yes |
| `split` | replaced by its parts | yes |

"Skipped" is not a state: a run whose dependency is waiting or blocked stays `not-started`.

| Id | Who | Requirement |
| --- | --- | --- |
| WV-40 | S | A run can start when it is `not-started`, and all its dependencies are `done` |
| WV-41 | S | Among those that can start or resume, takes the first of the roadmap; the repair of the tests (WV-36), then the repair run (WV-66), go first. With `parallel.runs`, takes with it those of its lane that can also start, up to the number allowed (WV-75) |
| WV-42 | S | Gives the run its line of the roadmap; the criteria it promises, with all the statements they come from; every choice and every exclusion of the steps of the wave (S-109); the advice of the finished runs, and the causes of block of the others. Computed again when the run resumes, or when its scope changes |
| WV-43 | S | Reads the state of a run in the journal, never in what an agent says |
| WV-44 | S | As soon as the roadmap is accepted, asks for each action that cannot be undone, naming run and target, unless the settings allow something on that target (CG-6G): then the exact command is compared at the planning (RN-35). An action that `never` forbids is not asked: the roadmap is refused, one round. Only the action waits (RN-35), and the runs that depend on that run. A no gives up the run and those that depend on it; if the run is moving, its launches are stopped and undone first |
| WV-45 | S | Tells the human at once about a block; insists only when the wave is waiting |
| WV-46 | S | Shows at any time: the state of each run, the time elapsed, the tokens, the questions open. And the state of each criterion (CG-CA) |

**Taking in the origin (S-40)**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-47 | S | With `branch: wave`, before a run starts or resumes and before the closing: fetches, and if the origin moved, merges it in the branch of the wave, then runs the tests (CG-A3). Without network, uses what is known locally and says so |
| WV-48 | A, V | A conflict, or a test newly red, is repaired by an agent and validated by another, in the loop of a task. The agent receives both sides and the results of the runs concerned |
| WV-49 | S | If the loop stops, there is no diagnosis: the merge is undone, the wave goes on from its own base, the human is told, and it is tried again only when the origin moves again, and at the closing |

**Set aside, put back**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-52 | S | When it resumes, its work is put back on the current state of the project, and the checks already passed are run again if files changed |
| WV-53 | S | If its work no longer fits, an agent repairs, as in WV-48. If that fails it is a block `conflict`, whose subject is the first file concerned |
| WV-54 | S | **[later]** Without commits, nothing can be set aside: the wave stops at the first block or wait |

**Answers to a blocked run**

| Answer | Effect | Offered |
| --- | --- | --- |
| Unblock | the run resumes at the phase named by the option; its attempts start again from zero | not for `wrong-objective`, nor when the same block comes back |
| Give up the run | it and those that depend on it are `given-up`; the others go on | always |
| Close the wave | `closing` | always |

**Changing the roadmap (S-22, S-42)**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-60 | S | Only a run that is not at an end state may change. What may change: expected result, criteria declared, dependencies, lane, form |
| WV-61 | S | After any change, WV-30 to WV-32 still hold. A criterion that no run declares any more is refused, unless it is listed as missing with its reason. A run given up no longer declares its criteria: the script lists them as missing. After a change of scope, the validator of WV-62 also reads the lines of the runs that depend on it, and may ask for their correction |
| WV-63 | S | No run is added, except the parts of a split and one repair run. What is taken out of a run goes to a run not started, or is listed as missing |
| WV-64 | S | Each change is listed on the final page: before, after, reason |
| WV-65 | S | **Split.** The parts take the place of the run, in the order given; each depends on the one before, the first on what the run depended on; what depended on the run depends on the last part. A part is never split |
| WV-66 | S | **Repair run.** One per wave at most, when a finished run proves wrong and a criterion, or a test it broke, depends on it. It takes all the failures known at that moment, declares the criteria concerned, and goes before every run not finished. It is a run like any other; it cannot lead to another one. No run depends on it: when it reaches any end state (if split, its last part), the runs waiting for it resume at their verification, and what it did not repair follows WV-68. With several repositories, it is made of one run for each repository concerned, one after the other, named `-fix-<repository>`, and counts as one |
| WV-67 | V | Is the finished run really at fault, and does the objective, or a test the wave broke, depend on it? |
| WV-68 | S | Once it is used, a defect of a finished run is filed as a need, and what is false or red is shown on the final page |
| WV-69 | S | A finished run is never reopened, and its commit never undone |

**Runs in parallel (S-30, S-58)**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-70 | S | Each run of a lane works in its own copy of its repository, made by `git worktree` (tried: the rights recorded for the folder hold there, not in a clone), on its own local branch, from the last commit of the wave. Copies are outside every repository (`spec-01-common.md`, section 2). The other repositories declared are copied beside it, at their last commit of the wave and at the same relative places. The folders of the repositories serve only to join, and to the runs done outside a lane |
| WV-71 | S | When its verification passes, a run joins alone: it is put on the current state, its checks and the related tests run again there, then come its actions that cannot be undone (RN-45), retrospective, closing and commit, on the branch of the wave. The next one waits. In its copy it runs partial tests only; the clock is looked at when it joins |
| WV-72 | S | If it does not fit, or its checks fail once joined, a task "make it fit" is added to its plan, and it goes back to its code on the current state. This counts as a return from the verification. A restore point is taken before each join. If the join fails, waits or is interrupted, the folder is put back, foreign changes excepted, before the next one |
| WV-73 | S | In a repository on `branch: current`, the runs of a lane are done one after the other, and this is said once |
| WV-74 | S | The block of a run does not stop those of its lane |
| WV-75 | S | `parallel.runs` is `false`, or the greatest number of runs at the same time, from 2; `true` means 3. |
| WV-76 | S | A copy holds only what git knows: neither the dependencies installed nor the ignored files. The command `prepare` (CG-A0) makes it ready. Before the first lane, the script makes one copy, prepares it and runs there the tests `fast`, or one that passes in the folder. If this fails, the runs are done one after the other, and the page says why |
| WV-77 | S | The next lane, the repair run or any other run starts or resumes once every run of the lane has joined, or is `waiting`, `blocked` or at an end state. The origin is taken in before a lane, not during it. A run that left its lane resumes alone, in the folder |
| WV-78 | S | A run that leaves its lane unfinished keeps its branch (WV-51) and its copy is removed. The parts of a split run leave the lane. No copy remains after the closing. |
| WV-79 | S | Two runs of a lane that name the same port, database or environment are refused by WV-30. Runs in different repositories may be in the same lane |

**Branch, push, pull request**

| Id | Who | Requirement |
| --- | --- | --- |
| WV-80 | S | With `branch: wave` or `current`, each run is one commit on that branch (and a second one in the project when it changed another repository, CG-8I), and the push, if any, follows each run |
| WV-81 | S | A push refused because someone else pushed on the branch of the wave is a foreign change of its files: the wave pauses and asks (CG-89). A push that fails for another reason changes nothing: it is tried again after the next run and at the closing, then shown |
| WV-82 | S | **[later]** With `exit: pull-request` and `branch: wave`, it is opened at the closing. Its text is the page of the wave |
| WV-83 | S | **[later]** With `branch: run`, a run starts from the origin, or from the branch of the run it depends on. If it depends on several, the script joins their branches in a new one, from which the run starts; its pull request targets the origin and names those that must be merged before |

### 6. Step 7: closing

In this order:

1. **S** takes in the origin (WV-47), then runs the tests, partial or complete (CG-A3), in each repository declared, once the wave has changed one of them.
2. **S** runs the observation of each criterion that is a command. **A** answers the others by reading the result, **V** checks these answers.
3. **S** computes the result: `reached` if every criterion is true, `not-reached` if none is true or none exists, `partly` otherwise. "Not observed" counts as not true. For a criterion that is false, or a test newly red (CG-A9), the validator of point 2 names the finished run at fault, the one that declared the criterion or, for a test, from the commits, or says that none is. If the repair run applies (WV-66), the wave goes back to the supervision here.
4. **A** rationalises knowledge as a whole, then adds the decisions and rules proposed by the runs. **V** checks (specification of knowledge).
5. **S** makes the page, copies the measures, and the files of the wave if the settings say so, commits, then pushes if the settings say so. The commit is made in the project; a document corrected in another repository is committed there.

| Id | Who | Requirement |
| --- | --- | --- |
| WV-90 | S | The observation is made again whatever the runs said, including when runs were given up |
| WV-91 | S | **Nothing blocks a closing.** An origin that does not fit, a test still red, a push that fails are shown on the page. During the closing a foreign change or a refused push is shown, not asked, and a file so changed is left out of the commit |
| WV-92 | S | The wave closes even when the objective is not reached. What is missing is filed as a need |
| WV-93 | S | An update of knowledge still refused at the maximum of the profile is dropped and noted |
| WV-95 | S | The commit of the closing holds only knowledge, the documents changed with it, needs, measures, and the files of the wave if the settings say so. Without any change there is none |
| WV-96 | S | **[later]** With `branch: run`, the closing works on the branches joined in a separate copy, and its commit is on a branch of its own, to be merged last |
| WV-97 | S | Everything on the page comes from the journal and the accepted results. Only "what to try" is written by an agent |

**The page,** in this order: objective reached, partly or not, criterion by criterion, each with its state, its runs and its proof (CG-CA), "proven by a command" or "judged by an agent"; what is missing in the chain (CG-C3); what changed; how to keep or drop the work (CG-B8); what is not proven; tests still red or unstable, and first of all a complete pass still owed; choices
"not confirmed", first those on which the most was built; what to try by hand; runs given up, split, changed or added; foreign changes met; origin not taken in; loops stopped at their maximum and why; light runs; knowledge
added, removed; needs found; time, waiting, time of the tests, tokens per model, share redone.

### 7. Stories to test

| Story | Expected |
| --- | --- |
| Three runs in a row, all good | three commits and one of closing; `reached`; no question |
| r1 blocked, r2 depends on r1, r3 independent | r3 is done; r2 stays `not-started`; the wave is waiting; r1 given up: r2 too, the wave closes `partly` |
| r2 too big during its needs | r2 `split` into r2a, r2b; r3, which depended on r2, waits for r2b; all criteria still declared |
| A roadmap with a single run | the wave goes on as usual: one run, one closing |
| The human says no to an action of a run under way | the run is stopped, undone, given up with those that depend on it; the others go on |
| Everything done, the observation says no, r1 is at fault | the repair run, once; if it is still false, `partly` or `not-reached`, and a need |
| A run alone of 20 minutes, a suite of one hour, complete pass made yesterday | partial at the verification and at the closing; the page says that a complete pass is owed |
| Two tests red at the start, one resists | the repair of the tests comes first, repairs one, ends `done`; the other is on the page and fails no run |
| r2 breaks a test nobody thought related; complete pass at r4 | the diagnosis names r2; the repair run comes before r4 goes on |
| The origin moves and conflicts, the agents fail | the merge is undone, the next run starts, the human is told, the wave closes and says so |
| The human changes a file planned by the run under way | paused, one question, nothing overwritten |
| The human answers about r1 while r3 is running | accepted; r1 resumes after r3 |
| Stop of the machine between the commit of a run and its line in the journal | the commit is recognised, not done twice |
| Two runs of a lane, both good | two copies, joined one after the other, two commits on the branch of the wave |
| The second no longer fits once the first has joined | "make it fit", one return, then joined |
| The copy lacks a dependency and nothing prepares it | one after the other, said on the page |
| One run of a lane blocked, the other good | the good one joins; the copy of the other is removed, its branch kept |
| A contract changed between two repositories | three runs: the service accepts both forms, the client changes, the old form goes; each verified in its repository |
| Crash between the commit in the other repository and the one of knowledge | the second is made on resuming |
| The second repository has changes not committed | the start is refused, naming it |
| Limit of cost reached | paused, one question; "close" gives a page without launching an agent |

Identifiers no longer used: WV-11, WV-35.

### 8. Chosen here

Not settled before, open to correction:

- "Skipped" is no longer a state; "waiting" and "paused" are marks.
- A script check that fails in steps 1 to 5 counts as a round.
- A choice against a decision confirmed by the human is escalated (WV-26).
- The repair of the tests is a run put first by the script, which cannot block the wave (WV-36, WV-37).
- The repair run takes all the failures known, and goes before every run not finished (WV-66).
- A failed merge of the origin calls no diagnosis (WV-49).
- Nothing blocks a closing (WV-91), and a closing at a limit launches no agent (WV-14).
- A sensitive run is never light (WV-32).
- A run in parallel that no longer fits counts as a return from the verification (WV-72).
- At most 3 at the same time when the project only says yes (WV-75); a setting `prepare`, and one after the other if a copy cannot be made ready (WV-76). Accepted (S-60, S-61).
- The repair run may be one run per repository, counted as one (WV-66). Accepted (S-62).
- A wave made from a run alone repairs only the tests related to its change (WV-36).
- Copies are outside the project (WV-70): tried, ESLint and Jest read those placed inside it.
- A lane ends before anything else starts (WV-77): simple, at the price of some waiting.
