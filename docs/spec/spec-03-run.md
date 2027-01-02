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

The states are those of the wave (section 5): `not-started`, `running`, `waiting`, `done`, `given-up`, `split`. A running run is in one of seven phases. A run that waits for a run added is `waiting`. Until 0.7, when other runs go on beside it, one that waits for the human is written `running` in the journal, with its question open: `waiting` is then only a mark (`spec-02`, section 2).

| From | Event | To | What is done |
| --- | --- | --- | --- |
| `not-started` | it can start (WV-40), or a run alone is launched | needs | origin taken in (WV-47), commit of departure recorded |
| needs | result accepted, checks known | design | RN-10 to RN-14 |
| needs | light run: result accepted, checks known | code | no design phase of its own (RN-90, RN-91) |
| needs | every check is already true | verification | nothing to do is a valid result |
| needs, design, planning | result refused by the script for its form, its links or its quotes | the same | once more (CG-15) |
| needs, design, planning, code | loop stopped, or handed back (AG-21), a light run that is not light after all included (RN-94) | diagnosis | |
| design | a technical analysis is asked | the same | it is made and reviewed, then the design is taken up again with it (AG-27) |
| design | result accepted | planning | |
| planning | result accepted, script checks pass | the same | review of needs, design and planning together |
| planning | review passes, and the checks that waited can run | code | the checks are frozen |
| planning | review passes, and every check is already true once those that waited have run | verification | nothing to change (RN-56) |
| planning | review passes, and an action is one that `never` forbids (CG-6G) | design | one round |
| planning | review passes, a check cannot run | needs | one round (CG-1A) |
| planning | review asks for a rework | the earliest phase with a serious finding | the phases after it are redone; one count for the three (CG-47) |
| code | a task passes, others remain | code | next task |
| code | every task passed | verification | |
| needs | what no agent may change is needed (CG-24) | `waiting` | the human is asked, without diagnosis |
| verification | every check is yes, no action remains | retrospective, or closing if it was already made | RN-04 |
| verification | every other check is yes, an action has its yes or is allowed | the same | the action is executed, then its checks and the others are answered (RN-46). "Every other": all but those that wait for an action still to come |
| verification | every other check is yes, an action has no yes and is not allowed | the same | asked then (RN-35): its plan changed since, or it was thought already done |
| verification | an action failed, was cut, or a check that is a command says no after it | the same | asked (RN-46); comes before "a check is no" |
| verification | a test or a criterion broken by an earlier run | diagnosis | CG-A9, WV-66 |
| verification | a check is no, and the run came straight from its needs | diagnosis | RN-56 |
| verification | a check is no, or a test is red because of the run | code | one task more, for all that was refused (RN-55); its author hands back if a check itself is wrong, and this goes to the diagnosis |
| verification | returns used up | diagnosis | |
| retrospective | accepted, or dropped | closing | |
| closing | everything is there, commit done | `done` | |
| closing | something is missing | the phase concerned | a missing retrospective is only noted |
| closing | a hook reformats files of the change | verification | then the commit is tried once more (RN-72) |
| closing | the project refuses the commit | diagnosis | RN-72 |
| any phase to verification | a confirmed question | `waiting` | WV-51 |
| `needs` | several results, and another agent agrees | `split` | RN-80 to RN-83 |
| any phase to verification | diagnosis | the phase given by `retry` or the change of the plan, or `waiting` for an answer or a run added | CG-50 to CG-56 |
| any phase | a right to write or to run is missing (CG-B9) | the same, paused | said, without diagnosis; for the retrospective and the closing, only shown |
| `waiting` | answer, or end of the run added | the phase named | WV-52 |
| `waiting` | its work no longer fits | diagnosis | WV-53 |
| any but the ends | given up | `given-up` | RN-73 |

| Id | Who | Requirement |
| --- | --- | --- |
| RN-01 | S | Any event not in this table is refused, and changes nothing |
| RN-02 | S | Each phase receives the accepted results of the earlier ones, never the conversation that produced them |
| RN-04 | S | The retrospective is made once: a run that comes back to its verification then goes straight to its closing. `done` stands once the commit is made: it is written again after a return from there (RN-72) |

## 2. Needs

**The result holds:** the requirements `FR`, `NFR`, when they say more than the criteria (CG-C0); checks `K1`..`Kn`, each a question answered by yes or no, with a command and the result expected, or what must be read; what each one serves, a requirement or a criterion; what is out of scope, with its reason. For a run alone, also: the demands `N`, the facts and the cause, briefly; what was found around the change (CG-C9); the form, full or light.

| Id | Who | Requirement |
| --- | --- | --- |
| RN-10 | S | Every criterion declared by the run in the roadmap is served by at least one requirement or check, and every requirement by a check (CG-C1). A criterion seen by a test has one check with this very test, as the closing looks for it (WV-90): owed by the last run of the roadmap that promises this criterion |
| RN-11 | S | Each check that is a named test is looked for in the complete pass made on the same files, as soon as there is one: **already true** if this name passed (kept: it must not break), **not yet** otherwise (expected). No test is run for it. Without a complete pass on these files, as at a start that remembers the last one (CG-A3), its test is run alone, by its name; one that cannot be run stops the work. Until the code, what a launch or the tests change in the files that git follows is put back (CG-14, EN-39). Any other command is run once the review of the planning has passed (CG-1A), twice if it fails: **not yet**, **already true**, or **cannot run** (command not found, stopped, no answer, or forbidden by the settings, CG-6G). The last one goes back to the author: a round. A file that the author names and that is absent makes the check **not yet** |
| RN-12 | S | A command that lasts is declared so by the author, and is not tried now; one that the settings forbid goes back all the same, before any yes (RN-11, CG-6G). One that writes outside the project or cannot be repeated is not a check: it is an action. No test runs against the real target |
| RN-13 | A | A check by reading is written only when no command can answer, with the reason |
| RN-14 | S | A run is not light if the roadmap says that it is full, if its needs name a contract, a data format, an action that cannot be undone, or sensitive work, if more than five files are named (RN-92), or if a check is a command other than a named test (CG-1A). A run whose plan was read once stays full: what was refused is read again (CG-45). "All the tests pass" is not a check: the script always sees to it (CG-A2) |

## 3. Design

**The result holds:** the approach, with what it changes in the components, the data, the operation and the technologies, if it does; the approaches rejected, and why; for each check, how the approach answers it; the items of knowledge the change will make false, and the architecture document to change; the choices "not confirmed".

| Id | Who | Requirement |
| --- | --- | --- |
| RN-20 | S | Every check is answered by the approach. The items named exist |
| RN-21 | A | If an intention is missing: chooses by the principles (CG-6D) and marks it "not confirmed"; asks for an escalation if a wrong choice is costly (S-32) |
| RN-24 | A, V | One document, whose parts are there only if the change touches them (S-142). When several components change, data must move or it is hard to come back, it also says today's state, the ways compared, and how to pass to the new state and back: it is then an RFC. The review says if a part is missing, or too many |
| RN-25 | S | The architecture document named by the design, outside `docs/knowledge/`, is changed by a task of the planning (refused by the script if none names it, as a design that names a document that does not exist), in the commit of the run: it says what is, never what is planned |

## 4. Planning

**The result holds:** tasks `T1`..`Tn`, each with what it changes, the files it may touch, its check, the tasks it waits for, the kind of work (mechanical, hard, sensitive, other), the knowledge it needs and the skills to follow (AG-33), or none if the run is only an action; the **actions**: the exact
command, folder and target of what cannot be undone, the checks that only it makes true, and why there is no other way; the tests that must not be weakened; the partial tests, and whether the effect is wide or unknown (CG-A5); the subject of the commit.

| Id | Who | Requirement |
| --- | --- | --- |
| RN-30 | S | A check that no task serves is shown to the reviewer: the script proves it anyway. A task waits only for tasks listed before it: so they exist, and form no cycle. No file is off limits. No task, nor the needs of a light run, names `docs/knowledge/`, `.runizer/` or a set-up file of a harness; what is really changed in the last two is seen after each launch (CG-24) |
| RN-32 | V | Do the requirements and the checks say what the roadmap expects? Are the links between statements true? Does a requirement only repeat a criterion? Does the approach hold? Are the checks and the tasks enough, and no more? Is an action hidden in a task? Does each action do what the human was asked or accepted, on that target? Are the partial tests right? |
| RN-33 | S | When the review passes and the checks that waited have run (CG-1A), the checks and the requirements are frozen. Only a `replan`, an answer of the human or a `retry` at the needs changes them, never weaker: the new list is reviewed, with the one before (CG-52) |
| RN-34 | S | When a run goes back from its code or later to the needs or the design, its work is set aside as advice (WV-51), and the files are put back as at its start: the tasks and what they proved hold no more, and what the tests said at its start holds again. When it goes on in its code, the files and the tasks already passed stay in place; from its verification, the direction is one task more (RN-55). The verification alone is made again only if every finding is closed. A light run then goes on in the full form; one that was too big never goes on at its code. No name of a task is given twice |
| RN-35 | S | When the review passes, an action not allowed yet, by a yes at the roadmap for this run (WV-44) or by the settings (CG-6G), is asked about at once, with its exact command: the script compares, and one letter changed in the command, the folder or the target makes it another one. All waits for its answer, before any code is paid for, until what goes on beside a question is made (0.7, CG-62). A yes that nothing has used holds in another plan, for the same command, folder and target; a plan accepted without that action ends it, and the human is told (RN-70). An action whose checks were all true before the code is not needed, and is not run, even with a yes |
| RN-36 | A | An action ends its run: the roadmap puts what follows in another run, and a run that is cut leaves it to its last part. A planning whose work can only go on after an action hands back. The reviews of the roadmap and of the planning check it |

## 5. Code

**States of a task:** `pending`, `running`, `passed`. One that stops stays `running` while the diagnosis looks at it.

| Id | Who | Requirement |
| --- | --- | --- |
| RN-40 | S | Takes the first task whose dependencies are `passed`. Takes a restore point, gives the task, its files, its knowledge and the check |
| RN-41 | A | Writes the change and the tests it needs (CG-AF). Does not run all the tests: the script does, when needed. Runs one by its name, or those of what it changes (S-220) |
| RN-42 | S | Runs the check of the task, each test alone, by its name; what only a reading can say waits for a reader. Failure: a round. The other tests that it wrote are seen by the tests of the verification (S-169) |
| RN-43 | V | Reads at once the result of a task named sensitive. Its serious findings are a round; what it only notes is given to the tasks that follow, which settle what is small. The other tasks, hard ones included, are read at the verification (S-171) |
| RN-45 | S | **An action is executed by the script,** never by an agent, after everything else has passed and after a complete pass of the tests on the same files, made by this work (CG-A3). It runs the command of the plan, in its folder, on the target the human accepted (CG-65, CG-6G), without any input nor time limit, then looks at its checks. What is done is known by its command, folder and target, in another plan too. If the files of the run change after it, and not others (CG-8B), the human is asked, once all is verified again, whether it stays done or is done again. What it changes of the files of the project is put back (EN-39) |
| RN-46 | S | The checks that depend on an action are those that its `from` names, each seen by a command, and by it alone: no task has them, and nothing looks at them between the code and the action. After each one come its checks, the criteria of the wave that they serve, then every other check and criterion of the run that is a command, before the next action and before any reader; only those that an action still to come makes true wait for it. An action may change more than it says: what was true before it is not kept, and a "no" is put to the last action done, as for its own checks. What is done is never run again for it. **What is begun counts as much, failed or cut:** no answer of a command given before it holds after it. All that waits for no action still to do is then looked at, before the human is asked, who is told what is false: no agent repairs it, and "again" is said knowing it. What was not looked at since is "not answered" on the page. If an action fails (an exit other than 0, or none), is cut, or if one of these checks or criteria says no, nothing is tried again: the human is asked. What the action printed may hold a secret: its last lines are shown under the question in a terminal only, by `start` and `status`, from `local/`, and are in no line of the journal (FM-09); whoever asks from elsewhere, an assistant by its shell or by MCP, is given the place of the file, and told that the human reads it in a terminal; on another machine, it is said that they are not there. After a failure or a cut: "done", "again", which is a new yes (CG-65, CG-67), or give up. After a check that says no: they put it right, say that the check is wrong, which is then corrected where the run wrote it, at the needs or, for the own check of a task, at the planning (CG-52), the action staying done, or give up; a criterion of the wave is corrected by no run |

## 6. Verification

| Id | Who | Requirement |
| --- | --- | --- |
| RN-50 | S | Runs, without stopping at the first failure: every check that is a command, the criteria (CG-A2), the tests, partial or complete (CG-A3). Only what is newly red counts (CG-A9). In a run alone, the clock is that of a closing (CG-A3), as nothing tests after: so its reader is told of the tests that no longer run (RN-51) |
| RN-51 | S | **Puts back, with a copy, what a finished work changed and that nobody names,** neither the plan nor its author: a build or a test left it. The readers and the page are told. Not touched, and left to the reader: what an earlier try left, refused on its form or not finished; a rule of what git ignores. A file that held work of the human is not put back, but one that a pass of the tests had written (EN-39): the work is paused (CG-83, CG-88); a set-up file pauses the work (CG-24). Lists: files changed outside the plan; tests that passed before the code and that no pass shows now, whether removed, renamed or ignored, a test that the runner left aside being said skipped; the tests that the plan protects. After a partial pass (CG-A5), those of them that it looked for and did not see: the names known that a removed line of the change held are among those that it looks for. Of the others it says nothing; the next complete pass is compared with the last one, and with the partial ones of the runs done since, and tells the rest: to the reader of the run, or, at the closing of a wave, that has none, on the page. A name that only the commands for one test showed in such a partial pass, and that is no check of its run, is not told when it is that of a file still in the folder of its suite: asked for one test, some runners show each other file as a test passed. Said skipped, or its file removed, it is told. A test that proved a check and no longer runs is on it. What a changed test is still worth, only the reader can say |
| RN-52 | V | One fresh agent reads the change not read yet, answers the checks by reading, and judges the list. For a light run, or one that comes straight from its needs, also: do the checks say what the roadmap, or the human, asked for? For every run: does the change hold something that no check and no task asks for? Does it write again what the project already has? Pieces that look alike but follow different rules stay separate. For a test changed: was the code or the test wrong, and is its intention kept? Does the test command still run every test, if a file that it runs or reads has changed? Are the tests added as CG-AF says? |
| RN-53 | V | Answers `yes`, `no` or `cannot tell`, with the place that shows it. `cannot tell` counts as no |
| RN-54 | S | Each check gets a verdict: "proven by a command" or "judged by an agent", with its evidence: the names of the tests that the script saw pass, the command, or the reading and its place (CG-C2). The verdict is tied to the state of the files (CG-8B, CG-A4) |
| RN-55 | S | All that the verification refuses makes **one task more**, written by the script, whatever the form of the run: what was refused, and the files that the run planned or changed. It is asked once; then the whole verification is done again: its reader receives that task and the findings of the reading before, and answers each one still open (CG-42, S-170). A light run stays one: over five files changed, the repair stops it as its first code would (RN-14) |
| RN-56 | S | A run with nothing to change is verified in the same way. Its reader looks at the checks and at what their tests do, as nobody else has. Refused, the diagnosis says where to go on (S-170) |

## 7. Retrospective

It never changes the verdict. **The script gives:** the failures and rounds, the gaps between plan and result, what the design said knowledge would lose, the items the run read or touched, the doubtful items, the sizes.

**The result holds:** operations on knowledge (`spec-04-knowledge.md`); advice for the next runs; decisions and rules proposed; needs found. Empty is a valid answer.

| Id | Who | Requirement |
| --- | --- | --- |
| RN-60 | S | Every item that the design named is answered: corrected, removed, still true, or reported when the run may not change it (KN-33) |
| RN-61 | S | The agent changes no file. The script applies the operations accepted: only knowledge, and the documents they name, change |
| RN-62 | V | Only if there is an operation: is each one true, useful, in the right place? Is something useful lost? |
| RN-63 | S | An operation refused is corrected once, then dropped and noted. There is no diagnosis |
| RN-64 | S | The checks whose command names `docs/knowledge` are run again. If one fails, the operations are dropped and the verdict stands |
| RN-65 | S | In a wave, the decisions and rules proposed are kept for its closing. In a run alone, they are written here |

## 8. Closing

By the script alone, in this order:

1. every check has its verdict, and the files have not changed since, those changed by the retrospective left out;
2. the line `done` is written, as the commit holds the journal (CG-03), then the pages of the run are made;
3. one commit: the change, knowledge, and the folder of `waves/` (CG-07) (a second one in the project if the run changed another repository, CG-8I). Its message: the subject of the planning, or the last one that a task gave after a refusal (RN-72); what is not proven, what knowledge lost and why, `commit_trailer`, the line that names the run (CG-84);
4. push, if the settings say so (WV-81). If the project refuses the commit, a line says so after `done` (RN-72).

| Id | Who | Requirement |
| --- | --- | --- |
| RN-70 | S | The pages of the run (section 2 of `spec-01-common.md`) say, `result.md` first: how it ended; what became of each action that cannot be undone, by whom, when and on what, above all if the run is given up; each one that the human allowed by a yes and that was not run, with why. Both are told on the page of the wave, at its run, and at the end of the work too: each action begun, done, failed or cut, whatever its plan became, never what it printed (FM-09). The pages say also: what is not proven; each demand down to its proof; the command of the tests, and how many passed before and after; what changed, in the words of its authors then as the script saw it, each file that the planning names with the tasks it was planned for (CG-C8; which task changed it, nobody saw), and the commit of departure, where the initial state is (S-96, S-104); every refusal and every finding left open by a reader, on whatever it read; foreign changes met. `needs.md` and `design.md` say the choices "not confirmed", those of the tasks included, and the ways set aside; `result.md` says how many. What is of a round refused, and was not done again, is said so. With `commit: never`, it is said that changes not committed before the start cannot be found again as they were |
| RN-71 | S | Without change nor knowledge, no commit is made: what is kept waits for the next one (CG-07), and the run is `done` |
| RN-72 | S | Hooks of the project are never bypassed. Files changed by a hook are verified again, then the commit is tried once more. A refusal caused by knowledge drops the operations; any other goes to the diagnosis, with its message (S-168), as if the run had stopped at its verification. It goes on there again only by an answer of the human, who has put right what refuses; a task made after the refusal may correct the subject of the commit. What was refused once never enters git by another door (WV-51). Only a rewrite of files of the change is verified again: a hook that removes or adds one, or writes elsewhere, even if it refuses too, gives the run up. So does one that changes files again at the second commit, unless a direction came between the two (S-207), and a stop just before the commit that it changed is taken back |
| RN-73 | S | **Given up.** Its work is set aside (WV-51); what an action did is not undone, and its page says it first (RN-70). No retrospective is made (S-105). What is kept of it goes with the next commit (CG-07) |

## 9. Split

| Id | Who | Requirement |
| --- | --- | --- |
| RN-80 | A | **The needs cut (S-231).** When a part could be delivered alone, seen true alone, and kept if the rest were given up, the needs give the parts of the run, in order, one for each such result: what it gives, its checks, and why. No size and no number decides; in doubt, the run is one. The result stays whole, so nothing is lost if the cut is refused. A design that sees several results hands back (AG-21), and names them |
| RN-81 | S | Two parts at least, and each check in exactly one. **These are never cut,** and are told so: a run alone; a part; a run added (WV-66); a run whose code has begun once; one whose cut was refused. Nor is a run that stays light, nor one whose checks are all true already |
| RN-82 | V | With the later parts given up, is the first of use, and safe? Is each check true at the end of its own part? Will a later part show an earlier one wrong, or do it again? Is each part a result, and not a layer, nor one more case of the same result? Refused, the run goes on whole: this is asked once, the human is not, and the page says why. A reader that gives no result is a stop like any other (CG-50) |
| RN-83 | S | The places in the roadmap follow WV-65. Each part receives its checks with their requirements, all the facts, the choices and the exclusions of the needs, what the other parts give, with their tests, what the reader of the cut noted, and what the human had answered to the run. Of two parts that serve one criterion, only the one that has its test owes it (RN-10). It is full, and starts at its design; its needs are read with its plan, and may be sent back as any others (RN-33) |

## 10. Light run

| Id | Who | Requirement |
| --- | --- | --- |
| RN-90 | S | Two calls of an author. The first gives the needs; the script sees what the checks say today (RN-11). The second gives design and planning in short, the code, with one task, then the tests that the change can break and its effect (CG-A5), that the verification judges |
| RN-91 | S | There is no review before the code. The verification is the only one, and does RN-52 in full. The checks and the requirements are frozen once it is known what they say today. If the verification finds that they do not say what was asked, this makes one task more, like the rest (RN-55): its author hands back if a check itself is wrong, and the diagnosis is launched. A direction that leads to the needs or the design goes on there in the full form |
| RN-92 | S | The files the task may touch are named by the first call, with the checks (S-81); what goes beyond is listed for the verification |
| RN-93 | A | If a real choice appears, stops and hands back, with the choice (AG-21) |
| RN-94 | S | A second call that names an action, a contract, a data format, sensitive work, that touches more than five files, or that writes a check of its task that is a command other than a named test counts as handed back |

## 11. Run alone

| Id | Who | Requirement |
| --- | --- | --- |
| RN-A6 | S | It changes one repository, the project unless the need names another. If its needs show that two must change, it hands back (AG-21) |
| RN-A0 | S | The launch follows WV-01 to WV-03, with a branch of the run in place of the branch of the wave |
| RN-A2 | V | The facts and the cause are reviewed with needs, design and planning; for a light run, at the verification |
| RN-A3 | S | When every other check is yes, and before any action: its work is set aside, the origin taken in, its work put back (WV-47, WV-51, WV-52), then the tests run with the clock of a closing (CG-A3). If files changed, the verification is done again, which is not a return; a failure there is an ordinary failure. Work that does not fit is repaired as in WV-48; if that fails, the merge is undone and the page says so (WV-49). After an action, the origin is no longer taken in. The page is that of a wave, with the demands in place of the criteria (CG-CB) |
| RN-A4 | S | `waiting`: its work stays in the folder, since nothing else runs. The same holds in a wave, but beside runs that go on (CG-62) |
| RN-A5 | S | **[later]** With `commit: never`, everything is left in the folder: change, knowledge, the folder of `waves/`, even if the run is given up. The page says so. The origin is not taken in |

## 12. Stories to test

| Story | Expected |
| --- | --- |
| Everything passes at the first try | seven phases, one commit |
| A check already true, another not yet | the first must not break; the run goes on |
| Everything already true | verification, no commit, `done` |
| A task fails, then passes | two rounds |
| The verification finds a problem in a file no task owns | a new task, then the whole verification again |
| The needs give two parts, and another agent agrees; a stop comes after that line | the run is `split`, nothing of it is committed; its first part starts at its design, without a new launch for its needs |
| The reader of a cut refuses it | the run goes on whole; no question, no second cut |
| An action without a yes | asked before the code; after the yes: the code, tests complete, its reader, action once, its checks |
| An action allowed in the settings, same command, folder and target | executed without a question, shown on the page |
| The same with one word changed, or the folder | asked |
| An action on a target under `never` | refused, another approach |
| A check that is a command other than a test | not run before the review of the planning |
| A run changes `.claude/settings.json` | the work is paused, and names it (CG-24) |
| The action fails | asked again; never executed twice by itself |
| A light run finds a real choice | diagnosis: `retry` at the design, in the full form, from clean files |
| The hook of the project refuses the commit | diagnosis: `retry` at the code, with its message |
| The hook reformats files | verified again, then committed |
| A check on a test not written yet | not yet; the run goes on |
| A `retry` that names the design | the work is kept as advice, the design starts from clean files |
| A run alone that must change two repositories | it hands back (RN-A6) |
| The origin moved during a run alone | taken in before the action, verified again |
| Stop during the retrospective | done again; the verdict stands |
| Knowledge refused twice | dropped, noted, `done` |

Identifiers no longer used: RN-23, RN-47, RN-A1; since S-158 to S-160, RN-22 (in AG-21), RN-31, RN-44, RN-B0, RN-B3 (in CG-A7, CG-A8), RN-B1 (in RN-52), RN-B2 (in WV-66); RN-03, RN-84, RN-85, RN-86 (S-231).

## 13. Chosen here

Not settled before, open to correction:

- An action that cannot be undone is a command executed by the script, at the end of its run, after the rest is verified (RN-45).
- `cannot tell` counts as no (RN-53).
- A hook that refuses the commit leads to the diagnosis (RN-72, S-168).
- A run alone that waits leaves its work in the folder (RN-A4).
- A light run touches five files at most (RN-14, RN-94).
- What a light run may touch is named by its first call; an action, a contract or a data format makes it full (RN-92, RN-94).
- Files changed by a hook are accepted after a new verification (RN-72). A run alone without commits that is given up: its changes stay in the folder (RN-A5). Accepted (S-53, S-54).
