---
id: SPEC-03
type: specification
status: accepted
concern: How a run goes from an expected result to a verified change
---

# The run

One change, verified. The reasons are in `docs/ana/ana-20261222-run-in-detail.md`. The words, files, exchange with agents, loop, diagnosis, escalation, git and tests are in
`spec-01-common.md` (CG-nn); the states of a run seen by the wave, setting aside, the origin and the changes of the roadmap are in `spec-02-wave.md` (WV-nn). They are not repeated. **[later]** marks what the first
version leaves out.

## 1. States

The states are those of the wave (section 5): `not-started`, `running`, `waiting`, `blocked`, `done`, `given-up`, `split`. A running run is in one of seven phases.

| From | Event | To | What is done |
| --- | --- | --- | --- |
| `not-started` | it can start (WV-40), or a run alone is launched | needs | origin taken in (WV-47), commit of departure recorded |
| needs | result accepted, checks tried | design | RN-10 to RN-14 |
| needs | light run: result accepted, checks tried | code | no design phase of its own (RN-90, RN-91) |
| needs | every check is already true | verification | nothing to do is a valid result |
| needs, design, planning | result refused by the script | the same | one round (CG-47) |
| needs, design, planning | loop stopped, or no approach (RN-22) | diagnosis | |
| needs | two repositories must change | diagnosis | `too-big` expected (CG-8E); for a part, a block `no-answer-left` |
| needs | the expected result contradicts the project or the objective | diagnosis | `wrong-scope` or `wrong-objective` expected |
| design | result accepted | planning | |
| planning | result accepted, script checks pass | the same | review of needs, design and planning together |
| planning | work can only go on after an action (RN-36) | diagnosis | `too-big` expected; for a part, a block `no-answer-left` |
| planning | review passes, and the checks that waited can run | code | the checks are frozen |
| planning | review passes, and every check is already true once those that waited have run | verification | nothing to change (RN-56) |
| planning | an action that `never` forbids (CG-6G) | design | one round |
| planning | review passes, a check cannot run | needs | one round (CG-1A) |
| planning | review asks for a rework | the earliest phase with a serious finding | the phases after it are redone; one count for the three (CG-47) |
| code | a task passes, others remain | code | next task |
| code | every task passed | verification | |
| code | the loop of a task stops, or the task is handed back (AG-21) | diagnosis | |
| needs | what no agent may change is needed (CG-24) | `blocked` | `no-answer-left`, without diagnosis |
| code | light run: a real choice, an action, a contract, a data format, sensitive work, too many files | design | work undone, full form, once (RN-93, RN-94) |
| verification | every check is yes, no action remains | retrospective, or closing if it was already made | RN-04 |
| verification | every other check is yes, an action has its yes or is allowed | the same | the action is executed, then its checks are answered (RN-45) |
| verification | every other check is yes, an action has no yes and is not allowed | `waiting` | the question was asked at the planning (RN-35) |
| verification | an action failed, or a check that depends on it says no | `waiting` | RN-46; comes before "a check is no" |
| verification | a test or a criterion broken by an earlier run | diagnosis | `earlier-run-wrong` expected |
| verification | light run, or run that came straight from its needs: the checks do not say what was asked | needs | full form (RN-52, RN-91) |
| verification | a check is no, and the run came straight from its needs | design | RN-56 |
| verification | a check is no, or a test is red because of the run | code | the tasks concerned are reopened (RN-55) |
| verification | returns used up, or no progress | diagnosis | |
| retrospective | accepted, or dropped | closing | |
| closing | everything is there, commit done | `done` | |
| closing | something is missing | the phase concerned | a missing retrospective is only noted |
| any phase to verification | a confirmed question | `waiting` | WV-51 |
| any phase to verification | diagnosis | the phase given by the cause (`spec-01-common.md`, section 7), `blocked`, `split`, or `waiting` for the repair run | |
| any phase | the harness refuses every launch: login or right missing (CG-B9) | `blocked` | without diagnosis; for the retrospective and the closing, only shown |
| `waiting`, `blocked` | answer, or end of the repair run | the phase named | WV-52 |
| `waiting`, `blocked` | its work no longer fits | `blocked` | cause `conflict` (WV-53) |
| any but the ends | given up | `given-up` | RN-73 |

| Id | Who | Requirement |
| --- | --- | --- |
| RN-01 | S | Any event not in this table is refused, and changes nothing |
| RN-02 | S | Each phase receives the accepted results of the earlier ones, never the conversation that produced them |
| RN-03 | S | From its verification on, a run is not split, and the cause `too-big` is refused |
| RN-04 | S | The retrospective is made once: a run that comes back to its verification then goes straight to its closing. `done` is reached once |

## 2. Needs

**The result holds:** the requirements `FR`, `NFR`, when they say more than the criteria (CG-C0); checks `K1`..`Kn`, each a question answered by yes or no, with a command and the result expected, or what must be read; what each one serves, a requirement or a criterion; what is out of scope; the advice kept, and left out
with its reason. For a run alone, also: the demands `N`, the facts and the cause, briefly; the test command (CG-A0); the form, full or light.

| Id | Who | Requirement |
| --- | --- | --- |
| RN-10 | S | Every criterion declared by the run in the roadmap is served by at least one requirement or check, and every requirement by a check (CG-C1) |
| RN-11 | S | Each check that is a test named through the test command is run at once if the test command comes from the settings or is already accepted; any other command, once the review of the planning has passed (CG-1A); twice if it fails: **not yet** (expected), **already true** (kept: it must not break), or **cannot run** (command not found, stopped, no answer). The last one goes back to the author: a round. If the author names a test or a file that does not exist yet, and the script sees that it is absent, the check is **not yet** |
| RN-12 | S | A command that lasts is declared so by the author, and is not tried now. One that writes outside the project or cannot be repeated is not a check: it is an action. No test runs against the real target |
| RN-13 | A | A check by reading is written only when no command can answer, with the reason |
| RN-14 | S | A run is not light if its needs name a contract, a data format, an action that cannot be undone, or sensitive work, if more than five files are named (RN-92), if the test command is not known yet (a project known to have no test is not concerned), or if a check is a command other than a named test (CG-1A) |

## 3. Design

**The result holds:** the approach; the approaches rejected, and why; for each check, how the approach answers it; the items of knowledge the change will make false; the choices "not confirmed".

| Id | Who | Requirement |
| --- | --- | --- |
| RN-20 | S | Every check is answered by the approach. The items named exist |
| RN-21 | A | If an intention is missing: chooses by the principles (CG-6D) and marks it "not confirmed"; asks for an escalation if a wrong choice is costly (S-32) |
| RN-22 | A | If no approach answers the checks within the limits, says so: it goes to the diagnosis |

## 4. Planning

**The result holds:** tasks `T1`..`Tn`, each with what it changes, the files it may touch, its check, the tasks it waits for, its lane, the kind of work (mechanical, hard, sensitive, other), the knowledge it needs and the skills to follow (AG-33); the **actions**: the exact
command and target of what cannot be undone; the tests that must not be weakened; the partial tests, and whether the effect is wide or unknown (CG-A5); the subject of the commit.

| Id | Who | Requirement |
| --- | --- | --- |
| RN-30 | S | A check that no task serves is shown to the reviewer: the script proves it anyway. Dependencies exist and form no cycle. Two tasks of a lane do not depend on each other and have no file in common. No file is off limits. No task names `docs/knowledge/`, `.runizer/` or a set-up file of a harness |
| RN-31 | S | A task of repair is added for each test of the list (CG-A8) that a check needs. In a run alone, also for those among the partial tests. If the list is learnt only after the review (CG-1A), and a check needs a test on it, the planning is redone: one round |
| RN-32 | V | Do the requirements and the checks say what the roadmap expects? Are the links between statements true? Does a requirement only repeat a criterion? Does the approach hold? Are the checks and the tasks enough, and no more? Is an action hidden in a task? Does each action do what the human accepted, on that target? Do the lanes share something outside the files? Are the partial tests right? Are there several subjects? |
| RN-33 | S | When the review passes and the checks that waited have run (CG-1A), the checks and the requirements are frozen. Only a diagnosis (`wrong-check`, `wrong-scope`) or an answer of the human changes them, and the new list is reviewed |
| RN-34 | S | When a run goes back from its code or later to the needs or the design, its work is kept in `local/` as advice, and the files are put back as at its start. The numbers of tasks go on |
| RN-35 | S | When the review passes, an action neither accepted nor allowed by the settings (CG-6G), or judged different from what was accepted, is asked about at once, with its exact command. The run goes on up to the action |
| RN-36 | A | If work can only go on after an action, the run is cut there: the action ends it, and what follows is another run. The reviews of the roadmap and of the planning check it |

## 5. Code

**States of a task:** `pending`, `running`, `passed`, `failed`. A reopened task is `pending` again.

| Id | Who | Requirement |
| --- | --- | --- |
| RN-40 | S | Takes the first task whose dependencies are `passed`. Takes a restore point, gives the task, its files, its knowledge and the check |
| RN-41 | A | Writes the change and the tests it needs. Does not run all the tests: the script does, when needed |
| RN-42 | S | Runs the check of the task and the tests it wrote or changed. Failure: a round |
| RN-43 | V | Reads at once the result of a task named hard or sensitive. Its serious findings are a round. The other tasks are read at the verification |
| RN-44 | S | An unstable test met under CG-AC gives a task of repair, added to the plan |
| RN-45 | S | **An action is executed by the script,** never by an agent, after everything else has passed and after a complete pass of the tests (CG-A3). It runs the command of the plan, on the target the human accepted (CG-65, CG-6G). Executed, it no longer remains; if the files change afterwards, the human is asked whether to execute it again |
| RN-46 | S | If an action fails, or if a check that depends on it says no, nothing is tried again: the human is asked, with what was observed |
| RN-47 | S | With `parallel.tasks`, the tasks of a lane are launched together in the folder of the run, up to the number allowed (WV-75), from one restore point. Their checks are run when all are finished: the agents are told not to rely on tests meanwhile. A task that fails is then done again alone, its own files only being put back. A changed file that no task planned makes the lane fail, whatever else failed: its tasks are undone and done again one after the other, and this is not a round. After an interruption, only the files planned by the tasks not accepted are put back. The script cannot tell which task wrote a planned file: the verification reads the whole |

## 6. Verification

| Id | Who | Requirement |
| --- | --- | --- |
| RN-50 | S | Runs, without stopping at the first failure: every check that is a command, the criteria (CG-A2), the tests, partial or complete (CG-A3) |
| RN-51 | S | Lists: files changed outside the plan; tests touched, removed, ignored or no longer run; protected tests changed; whether `.runizer/settings.yaml` or a set-up file of a harness was changed (CG-24). A test that proved a check and no longer runs is on it |
| RN-52 | V | One fresh agent reads the change not read yet, answers the checks by reading, and judges the list. For a light run, or one that comes straight from its needs, also: do the checks say what the roadmap, or the human, asked for? For every run: does the change hold something that no check and no task asks for? Does it write again what the project already has? Pieces that look alike but follow different rules stay separate. For a test renamed, gives its new name: the script checks that it exists and passes, and the proof follows it |
| RN-53 | V | Answers `yes`, `no` or `cannot tell`, with the place that shows it. `cannot tell` counts as no |
| RN-54 | S | Each check gets a verdict: "proven by a command" or "judged by an agent", with its evidence: the names of the tests that the script saw pass, the command, or the reading and its place (CG-C2). The verdict is tied to the state of the files (CG-8B), knowledge left out (CG-A4) |
| RN-55 | S | On a failure, each problem is given to the task that owns the file or the check. A problem without a task gives a new one, limited to the files the run planned or changed. Then the whole verification is done again |
| RN-56 | S | A run with nothing to change is verified in the same way. If a check is no, it goes on at the design |

## 7. Retrospective

It never changes the verdict. **The script gives:** the failures and rounds, the gaps between plan and result, what the design said knowledge would lose, the items the run read or touched, the doubtful items, the sizes.

**The result holds:** operations on knowledge (`spec-04-knowledge.md`); advice for the next runs; decisions and rules proposed; needs found. Empty is a valid answer.

| Id | Who | Requirement |
| --- | --- | --- |
| RN-60 | S | Every item that the design named is answered: corrected, removed, still true, or reported when the run may not change it (KN-33) |
| RN-61 | S | The agent changes no file. The script applies the operations accepted: only knowledge, and the documents they name, change |
| RN-62 | V | Only if there is an operation: is each one true, useful, in the right place? Is something useful lost? |
| RN-63 | S | An operation refused is corrected once, then dropped and noted. There is no diagnosis |
| RN-64 | S | The checks that read a file changed here are run again. If one fails, the operations are dropped and the verdict stands |
| RN-65 | S | In a wave, the decisions and rules proposed are kept for its closing. In a run alone, they are written here |

## 8. Closing

By the script alone, in this order:

1. every check has its verdict, and the files have not changed since, those changed by the retrospective left out;
2. the page of the run is made; the measures, and the files of the run if the settings say so, are copied;
3. one commit: the change, knowledge and measures (a second one in the project if the run changed another repository, CG-8I). Its message: the subject of the planning, what is not proven, what knowledge lost and why, `commit_trailer`, the line that names the run (CG-84);
4. push, if the settings say so (WV-81);
5. the state `done`.

| Id | Who | Requirement |
| --- | --- | --- |
| RN-70 | S | The page of the run says: what changed; each check and how it was proven; the tests run, partial or complete; what is not proven; the choices "not confirmed"; form, profile, loops stopped at their maximum; foreign changes met; the files changed, and the commit of departure, where their initial state is (S-96, S-104). With `commit: never`, it says that changes not committed before the start cannot be found again as they were. |
| RN-71 | S | Without change nor knowledge, no commit is made: the measures wait for the next one (CG-07), and the run is `done` |
| RN-72 | S | Hooks of the project are never bypassed. Files changed by a hook are verified again, then the commit is tried once more. A refusal caused by knowledge drops the operations; any other is a failure of the verification: back to the code, with its message, and it counts as a return. A hook that changes files again at the second commit is one too |
| RN-73 | S | **Given up.** Its work is set aside (WV-51). No retrospective is made (S-105). Its measures are kept in `local/` and go with the next commit of the wave; a run alone makes a commit of them |

## 9. Split

| Id | Who | Requirement |
| --- | --- | --- |
| RN-80 | A | The diagnosis proposes two or three parts, in order, and shares the checks among them, with their requirements. Each part names its one repository. More than three repositories: it is a block `no-answer-left` |
| RN-81 | S | Each check is in exactly one part, none is added. The run is not itself a part |
| RN-82 | V | Are there really several subjects, each verifiable alone? A split because of a second repository (RN-A6) or of an action (RN-36) needs only parts that each leave the project working |
| RN-83 | S | The places in the roadmap follow WV-65. Each part receives the limits of the run, its checks with their requirements, and the first design as advice. It starts at the design; its checks are reviewed with its planning |
| RN-84 | S | The last part has all the checks of the run at its verification |
| RN-85 | S | **During the code,** all the work is set aside, and given to the parts as advice (S-105) |
| RN-86 | S | A run alone that is split becomes a wave, in state `supervising`, whose steps 1 to 4 are its needs, whose criteria are its checks and whose roadmap is its parts. The identifier is kept. With `commit: never`, it is not split: it is a block, and the human is asked to cut the need |

## 10. Light run

| Id | Who | Requirement |
| --- | --- | --- |
| RN-90 | S | Two calls of an author. The first gives the needs; the script tries the checks. The second gives design and planning in short, and the code, with one task |
| RN-91 | S | There is no review before the code. The verification is the only one, and does RN-52 in full. The checks and the requirements are frozen once the checks are tried. If the verification finds that they do not say what was asked, the run goes on at the needs, in the full form; so does any diagnosis that leads to the needs or the design, at that phase |
| RN-92 | S | The files the task may touch are named by the first call, with the checks (S-81); what goes beyond is listed for the verification |
| RN-93 | A | If a real choice appears, stops and says so. The script undoes the work, and the run goes on at the design in the full form, once |
| RN-94 | S | A second call that names an action, a contract, a data format, sensitive work, that touches more than five files, or that writes a check of its task that is a command other than a named test is treated in the same way |

## 11. Run alone

| Id | Who | Requirement |
| --- | --- | --- |
| RN-A6 | S | It changes one repository, the project unless the need names another. If its needs show that two must change, it goes on as a wave (RN-86) |
| RN-A0 | S | The launch follows WV-01 to WV-03, with a branch of the run in place of the branch of the wave |
| RN-A2 | V | The facts and the cause are reviewed with needs, design and planning; for a light run, at the verification |
| RN-A3 | S | When every other check is yes, and before any action: its work is set aside, the origin taken in, its work put back (WV-47, WV-51, WV-52), then the tests run with the clock of a closing (CG-A3). If files changed, the verification is done again, which is not a return; a failure there is an ordinary failure. Work that does not fit is repaired as in WV-48; if that fails, the merge is undone and the page says so (WV-49). After an action, the origin is no longer taken in. The page is that of a wave, with the demands in place of the criteria (CG-CB) |
| RN-A4 | S | `waiting` or `blocked`: its work stays in the folder, since nothing else runs. The answers are to unblock or to give up |
| RN-A5 | S | With `commit: never`, everything is left in the folder: change, knowledge, measures, even if the run is given up. The page says so. The origin is not taken in |

## 12. Repair of the tests, repair run

| Id | Who | Requirement |
| --- | --- | --- |
| RN-B0 | S | **The repair of the tests** (WV-36) has one check per test, and one task per test or per group of tests with the same cause. A task that reaches its maximum is undone, and its tests stay on the list: no diagnosis, no block. The verification asks that no test be newly red; if one still is after the returns, the tasks are undone from the last one until none is. Each check cites its test, not a statement; one that stays on the list ends `left-on-list` (CG-C5) |
| RN-B1 | V | Is it the code or the test that was wrong? Was the intention of the test kept? |
| RN-B3 | S | An unstable test is never "already true". Its check is ten passes in a row on the same files, or three if one pass lasts more than ten minutes |
| RN-B2 | S | **The repair run** (WV-66) is a full run. Its needs receive the failures, the run at fault and its page. Its requirements and checks may cite the checks they restore |

## 13. Stories to test

| Story | Expected |
| --- | --- |
| Everything passes at the first try | seven phases, one commit |
| A check already true, another not yet | the first must not break; the run goes on |
| Everything already true | verification, no commit, `done` |
| A task fails, then passes | two rounds; a launch one step up |
| The verification finds a problem in a file no task owns | a new task, then the whole verification again |
| Split during the code, some tasks passed | the work is set aside; the first part starts at the design |
| An action without a yes | everything else verified, `waiting`; after the yes: tests complete, action once, its checks |
| An action allowed in the settings, same command and target | executed without a question, shown on the page |
| The same with one word of the command changed | asked |
| An action on a target under `never` | refused, another approach |
| A check that is a command other than a test | not run before the review of the planning |
| A run changes `.claude/settings.json` | its verification does not pass |
| The action fails | asked again; never executed twice by itself |
| A light run finds a real choice | undone, design, full form |
| The hook of the project refuses the commit | back to the code |
| The hook reformats files | verified again, then committed |
| A check on a test not written yet | not yet; the run goes on |
| `hard`, then `wrong-approach` | the work is kept as advice, the design starts from clean files |
| Two tasks of a lane, one fails | the other is kept; the first is done again alone |
| A task of a lane writes a file nobody planned | the lane is undone, its tasks done one after the other |
| A run alone must change two repositories | it becomes a wave, one part per repository |
| The origin moved during a run alone | taken in before the action, verified again |
| Stop during the retrospective | done again; the verdict stands |
| Knowledge refused twice | dropped, noted, `done` |

## 14. Chosen here

Not settled before, open to correction:

- An action that cannot be undone is a command executed by the script, at the end of its run, after the rest is verified (RN-45).
- `cannot tell` counts as no (RN-53).
- A hook that refuses the commit sends the run back to its code (RN-72).
- A run alone that is split keeps its identifier and becomes a wave (RN-86).
- A run alone blocked leaves its work in the folder (RN-A4).
- The tasks of a lane that wrote a file nobody planned are done again one after the other (RN-47).
- A light run touches five files at most (RN-14, RN-94).
- What a light run may touch is named by its first call; an action, a contract or a data format makes it full (RN-92, RN-94).
- Ten passes in a row prove the repair of an unstable test (RN-B3).
- Files changed by a hook are accepted after a new verification (RN-72). A run alone without commits that is too big is blocked, not split (RN-86); given up, its changes stay in the folder (RN-A5). Accepted (S-53, S-54).
