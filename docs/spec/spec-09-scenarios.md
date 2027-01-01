---
id: SPEC-09
type: specification
status: accepted
concern: Do the specifications hold together, from the need of a human to the result?
---

# Scenarios

Each specification has its own stories, small ones, about one rule. Here are **whole stories**, which cross them all. They add no rule: when a story and a rule differ, one of them is wrong, and it is corrected.

They serve three times: to check the specifications before the code; to say in the roadmap what each version can do; as the acceptance tests of the product.

**The project of the stories** is a shop. `web` holds the pages and is the project; `api` is another repository. The human speaks to an assistant in a harness, which drives Runizer. Profile LOW, no settings file, except where a story says so. The human has set the command that tells them on their phone (CG-6A). "Launches" counts the agents started.

| Id | Story | Promise it proves (vision) |
| --- | --- | --- |
| SC-01 | The first use | Autonomy, visible cost |
| SC-02 | A small fix, on another day | Truth |
| SC-03 | A wave where all goes well | Autonomy, truth, proven knowledge |
| SC-04 | An action that cannot be undone | Irreversible actions |
| SC-05 | The work does not advance | Ending |
| SC-06 | A bad night | Resuming |
| SC-07 | The human works in the same folder | Respect for the project |
| SC-08 | An old project, with red tests and a slow suite | Time for tests, truth |
| SC-09 | Two repositories, two runs at once | Truth, respect for the project |
| SC-10 | The human changes their mind | Ending, respect for the project |
| SC-11 | What Runizer refuses | Autonomy, truth |
| SC-12 | What is learnt, wave after wave | Proven knowledge |
| SC-13 | Another harness, without a shell | All, elsewhere |
| SC-14 | A choice that must be measured | Truth, respect for the project |

## SC-01 The first use

Runizer was just installed. The project has a clean folder, on `main`, and a file `notes.txt` unknown to git.

| # | What happens | Rules |
| --- | --- | --- |
| 1 | Human: "with runizer, fix the date in the invoice footer". The assistant reads `--help`, then leaves `runizer start --run "..."` in the background | CG-BA, CG-B1 |
| 2 | Checks: system, Node, branch, author of commits, harness, lock, restore point. All is right | CG-B6, CG-26, CG-87 |
| 3 | It says what it will do: identifier, harness found, LOW, a branch of the run from the origin, one commit, no push, what is written in the project, no limit of cost, test command unknown, `notes.txt` left alone | CG-B7, CG-83, RN-A0 |
| 4 | An agent finds the test command in the automatic build, another judges it; the script runs all the tests, then one by its name, then a name that does not exist | CG-A0, CG-1A, CG-A3 |
| 5 | Needs: demands, facts, cause, checks. The script looks for the checks in the tests that passed: "not yet". One file, no contract: light | RN-11, RN-14, RN-92 |
| 6 | Second call: the change and its test. The script sees the test pass by its name | RN-90, RN-42, CG-A0 |
| 7 | The verification passes; then the origin is taken in, and nothing had moved | RN-50 to RN-54, RN-A3 |
| 8 | The script writes the test command in knowledge | KN-27 |
| 9 | One commit on the branch of the run. `start` ends; the page gives the time, the tokens, and the lines to keep the work or to drop it | RN-70, CG-CB, CG-B8 |

**The human saw** two messages: what will be done, and the end. No question. **Launches:** 5.

**Variant:** the human approves each request of their harness by hand. The first launch that must run the tests is refused: the human is asked at once, with the line to record. They record it, answer "go on", and the run goes on (CG-B9, RN-A4). **Another:** they write `test` in the settings before: 4 launches (CG-A0). **Another:** the project has no test: the work ends after one launch, with what to add (CG-AI).

## SC-02 A small fix, on another day

The branch of SC-01 was merged, so the test command is known (KN-27). "The total shows 0.30000000000000004."

| # | What happens | Rules |
| --- | --- | --- |
| 1 | First call: needs, with four checks that are tests to write, three files named. Light | RN-90, RN-92 |
| 2 | The script looks for the checks in the tests that passed at the start: the names are absent, "not yet" | RN-11 |
| 3 | Second call: design and planning in short, the change, the tests | RN-90 |
| 4 | The script sees each test pass by its name, then runs the partial tests | RN-42, CG-A3 |
| 5 | A fresh agent reads everything: do the checks say what was asked? does the change hold more? | RN-91, RN-52 |
| 6 | Retrospective: nothing. One commit | RN-62, spec-03 §8 |

**Launches:** 4. Played with the real Claude Code (S-136): 73 s.

**Variants:** the second call finds a real choice: the diagnosis sends the run back to the design, in the full form, from clean files (RN-93, RN-34). Everything was already true: verification, no commit, `done` (RN-71). The work fails twice and the diagnosis sees that the run is too big: it becomes a wave, under the same identifier (RN-86).

## SC-03 A wave where all goes well

"Users must export their invoices. It must stay quick with many invoices. We would also like PDF."

| # | What happens | Rules |
| --- | --- | --- |
| 1 | Findings: three demands, each with the words quoted; facts with their evidence | spec-02 §3 |
| 2 | Cause, objective: C1 a CSV file, C2 10 000 invoices in less than 5 s; X1 PDF is another need, filed. Around the change, those who use the keyboard only are found: C3, "not confirmed" | WV-24, CG-C9 |
| 3 | Solution: three options, "do nothing" included. One review of the four steps, then the commands are tried on today's project: "not yet" | spec-02 §3, CG-1A |
| 4 | Roadmap: r01 a list by pages in the service, r02 the export, r03 the button; each after the one before. Read by another agent | WV-30 to WV-33 |
| 5 | Each run: needs, design, planning, one review, its tasks, verification, retrospective, one commit. r02 has two tasks, the others one. No knowledge to write | RN-01 to RN-73 |
| 6 | In r02 the first check of a task fails; the second try, with the failure, passes. This task is `hard`: another agent reads it at once | RN-42, CG-32, RN-43 |
| 7 | r03 receives the advice of r01 and r02 | WV-42 |
| 8 | Closing: origin, tests, observation of each criterion again, knowledge as a whole, page, one commit | WV-90 to WV-97 |

**Result:** `reached`. C1 and C2 "proven by a command", C3 "judged by an agent". The page begins with these; the choices "not confirmed" are further down. The human reads it, tries the button by hand, and merges the branch themselves (CG-81). **Launches:** 35.

**Variant [later], WV-82:** the settings ask for a pull request: it is opened at the end, and never merged by Runizer (CG-82, CG-81).

## SC-04 An action that cannot be undone

A wave replaces the column `old_total`. r01 writes the new one, r02 removes the old one (an action), r03 needs r02, r04 is apart.

| # | What happens | Rules |
| --- | --- | --- |
| 1 | The solution looked for a way that can be undone, and says why the removal is needed at the end | CG-6F |
| 2 | As soon as the roadmap is accepted: question q-1, kind `undo`, for r02 and its target. The human has a message on their phone; `start` ends | WV-44, CG-6A, CG-B1 |
| 3 | Nobody answers. r01 is done, then r02 up to its action: `waiting`, its work set aside. r03 stays `not-started`; r04 is done. The wave is now waiting | CG-62, RN-35, WV-51 |
| 4 | The human says "yes" to the assistant. Its `answer` is refused: this yes is typed by the human in a terminal. They type it | CG-67 |
| 5 | r02 takes its work again; its checks and a complete pass of the tests are run | WV-52, CG-A3 |
| 6 | One line in the journal, then the action, once, then its checks, retrospective and commit. r03 starts | CG-65, RN-45 |

**Variants**

| Then | Expected | Rules |
| --- | --- | --- |
| the planning plans another action than the one asked or accepted | asked again, with the exact one | RN-35 |
| the machine stops during the action | never launched again: asked, with the place of what it printed | EN-36, CG-65 |
| the action fails | nothing is tried again: asked | RN-46 |
| the human says no, through the assistant | accepted; r02 and r03 `given-up`, `partly` | CG-67, WV-44 |
| the exact command, folder and target are under `allow`, in the commit of departure | executed without a question, on the page | CG-6G |
| the target is under `never` | the roadmap is refused: another approach | WV-44, CG-6H |

## SC-05 The work does not advance

r02 must rewrite the calculation of taxes. r03 depends on it, r04 does not.

| # | What happens | Rules |
| --- | --- | --- |
| 1 | The task T2 fails twice, the maximum in LOW. A diagnosis, by an agent that did neither the work nor its review: `replan`, the run is split | CG-40, CG-50 |
| 2 | Two parts, r02a and r02b, read by one more agent. The work done is given to them as advice | RN-80 to RN-85, CG-52, WV-65 |
| 3 | r02a is done. The check K3 of r02b fails: diagnosis `retry`, at its design, with what was learnt, and the large model until the design has passed | CG-32, CG-54, RN-34 |
| 4 | K3 fails again: a part is not split, and nothing in the plan is wrong. The second diagnosis, and the last, says `ask`: the human is told at once | CG-53, WV-45 |
| 5 | r04 goes on and is done. Then the wave is waiting | WV-41, CG-62, WV-45 |
| 6 | The human answers "go on", with an advice. The attempts start from zero | CG-64, spec-02 §5 |
| 7 | K3 stops it again: the question says that it was already answered once at this place | CG-91 |
| 8 | They give up r02b: r03 goes with it. Closing: every criterion is observed again; those of r02b and r03 are `false`. `partly`, a need is filed | WV-61, WV-92, CG-CA |

**It cannot last for ever:** each number above is bounded, and starts again only from an answer of the human.

## SC-06 A bad night

A wave of five runs, started at 6 p.m.

| When | What happens | Rules |
| --- | --- | --- |
| 6.30 p.m. | the human closes the conversation: `start` dies, the work goes on | CG-B2 |
| 9 p.m. | the quota is reached: paused, with the words of the harness; the launch cut is no failure | CG-92, CG-46 |
| 11 p.m. | it tries every 30 minutes; the quota is back, and the work goes on by itself | CG-92 |
| 2.10 a.m. | an agent does nothing for 30 minutes: stopped with all it started, what it wrote put back, and another does it again | CG-16 |
| 3 a.m. | power cut, just after the commit of r03 but before its line | |
| 8 a.m. | new conversation: "where are we?" `status`: r03, nothing works any more. "Go on": `start` | CG-B2 |
| | the commit of r03 is found in git, and not made again: r03 is `done`, r04 starts | EN-35, CG-84 |
| 10 a.m. | the closing: `reached`, the same as without the night | EN-32 |

**Variants:** The power is cut in the middle of a task: what its agent had written is put back, with a copy, and a new one does the task (EN-37, CG-90). `limits.cost` was given and is reached: a question `limit`; one answer, that the assistant may pass on, makes it go on (CG-75). Runizer was updated in the morning: it goes on if it knows the form of the journal, otherwise it names the version that does (CG-90). The third stop in a row on the same launch: `start` says so, and the assistant asks before a fourth (CG-91). The login was lost: paused, `status` gives the words of the harness (CG-92).

## SC-07 The human works in the same folder

The wave is on its own branch, in the folder of the human, who goes on editing.

| What the human does | Expected | Rules |
| --- | --- | --- |
| changes `README.md`, which no run plans | shown at the next `start`, or on the page; never in a commit of Runizer | CG-88 |
| changes `src/tax.js`, planned by the run under way, while it is paused or asks | `start` pauses, and names it: the human puts it back, or types `start` again, which takes it in. The results of tests made before no longer count | CG-89, CG-8B |
| changes any file while an agent works, then the work is paused or cut; or after a cut, before `start` | put back as the last line of the journal left it; what the human wrote is copied and named | CG-90 |
| changes a planned file while an agent works on it | cannot be told apart: it is in the work, and read by the verification | CG-8A |
| edits `docs/knowledge/domain/refund.md` | kept as it is, never committed; the item is doubtful, still given, marked so, and listed on the final page with the command that confirms it | KN-52, KN-53, KN-38, CG-88 |
| needs an urgent fix, elsewhere | another worktree, on the origin; once merged, the wave takes it in before its next run | CG-06, WV-47 |
| merges something in the origin | taken in before the next run; tests; a conflict is repaired by an agent and read by another | WV-47, WV-48 |
| the same, and the agents do not manage | the merge is undone, the wave goes on from its own base, and says so | WV-49 |

## SC-08 An old project, with red tests and a slow suite

The suite lasts one hour. Two tests are red, one is unstable. Four runs.

| # | What happens | Rules |
| --- | --- | --- |
| 1 | No duration is known: one complete pass as soon as the test command is accepted. The three tests go on the list | CG-A3, CG-A7, CG-A8 |
| 2 | A check of r01 names one of the red tests: it repairs it, and the page says so. The other two count against nobody, and are named on the page | CG-A8, CG-A7 |
| 3 | r01, r02: partial tests, no longer than the work itself. The page shows a debt | CG-A5, CG-A6 |
| 4 | At r03 the agents have worked four hours since the last complete pass: a new one. A test is newly red. Run again in a copy made ready, it was green before the wave, and already red before r03 | CG-A3, CG-A9 |
| 5 | Diagnosis: `replan`, r01 is at fault. A run is added and goes first; r03 waits, then goes on at its verification | CG-52, WV-62, WV-66 |
| 6 | At the closing, a defect of r02 makes a criterion false: a second run is added, then the closing is made again | WV-66 |

**Result:** `reached`. The page names the runs added and why, then the test still red, the duration of the suite and its slowest tests (CG-AH). At no time is a test made weaker (CG-AD).

## SC-09 Two repositories, two runs at once

Settings: `repos` names `web` (the project) and `api`; `parallel.runs: 2`; `prepare` for each. The address of the service changes its form.

| # | What happens | Rules |
| --- | --- | --- |
| 1 | Both repositories are checked, clean, and locked | CG-8C, CG-8D |
| 2 | Roadmap: r01 in `api` accepts both forms; r02 in `web` uses the new one; r03 in `api` removes the old one. r04, in `web`, is apart, in the lane of r02 | WV-33, CG-8E |
| 3 | r01: a commit in `api`, on a branch of the same name, then one in `web` for knowledge and what is kept of the run | CG-8G, CG-8I |
| 4 | One copy is made, prepared, and a test passes there: the lane may start. r02 and r04 work at the same time, each in its copy | WV-70, WV-76 |
| 5 | An agent of r02 changes a file of `api`: put back, and its work counts as failed | CG-8E |
| 6 | The verification of r04 passes first, r02 having lost a try: r04 joins; r02 then no longer fits: a task "make it fit", one return, its verification again, and it joins | WV-71, WV-72 |
| 7 | The copies are removed. r03, two commits as r01, then the closing: tests in both repositories, one commit in `web` | WV-78, CG-8I, WV-95 |

**Variants:** the copy cannot be prepared: one after the other, and the page says why (WV-76). r02 waits for an answer: r04 joins all the same, the branch of r02 is kept (WV-74, WV-78). `api` has changes not committed: the start is refused, naming it (CG-8C).

## SC-10 The human changes their mind

| What the human says to the assistant | Expected | Rules |
| --- | --- | --- |
| "stop, I need my machine" | `pause`: agents and tests stopped with all they started, in a few seconds; a commit under way ends first | CG-93 |
| "you can go on" | `start`: the launch that was stopped is done again, no attempt is counted | CG-90, CG-93 |
| "finally the export must hold the tax number", after r01 has started | nothing in the commands takes it, nor takes a run out: the criteria are fixed. The assistant proposes another need after this one, or to close and start again | WV-25 |
| "stop everything" | `close`: nothing new starts, the work under way is set aside (WV-51), the closing says what is reached | CG-B4, WV-13 |
| "I want nothing of it" | the lines of the end: go back to `main`, delete the branch. The human types them, or asks the assistant | CG-B8 |

## SC-11 What Runizer refuses

| Need or situation | Expected | Rules |
| --- | --- | --- |
| the project has no commit, and git does not know its author | both said at once, with what to type; nothing written | CG-B6, CG-87 |
| a second `start` in the same folder | refused by the lock, naming the work under way; in another worktree, accepted | CG-06 |
| for a wave, "the total of an empty invoice must be zero", which is true today | findings show it; another agent confirms; the human is asked: stop there, or say more | CG-61 |
| "make it better" | the agent chooses what to observe by the principles, and marks it "not confirmed": no question | WV-23, CG-6D |
| an agent makes a test weaker so that it passes | the reader of the change refuses it; back to the code | RN-52, CG-AD |
| an agent changes `.claude/settings.json` | the work is paused, and names the file: the human puts it back, or `start` takes it as it is | CG-24, CG-91 |
| an agent types `runizer answer q-1 yes` | refused: an agent does not drive the run it works for | CG-96 |

## SC-12 What is learnt, wave after wave

| Wave | What happens | Rules |
| --- | --- | --- |
| 1 | A run learns that amounts are kept in cents: one item, its evidence, read by another agent, in the commit of the run | spec-04 §4, RN-62 |
| 2 | The planning gives this item to the task concerned. The agent sees its evidence again, then follows it | KN-41, KN-43 |
| 3 | A change makes it false: the design says so, the retrospective corrects it in the same commit | RN-60 |
| 3 | Two runs propose "never call the bank in a test". The closing writes the rule once | RN-65, WV-95 |
| 3 | A run proposes "skip the slow tests on Fridays". It would loosen a protection: not written, filed as a need, the human is told | KN-23, WV-94 |
| 4 | The human removes the rule on the bank by `remove`, and commits it. An agent proposes it again without a new fact: refused | KN-54, KN-25 |
| 5 | A choice would go against a decision that the human confirmed: they are asked, kind `understand` | WV-26 |

## SC-13 Another harness, without a shell

The human uses OpenCode, with `runizer mcp`. OpenCode launches the agents too.

| # | What happens | Rules |
| --- | --- | --- |
| 1 | The assistant calls `start`: the answer comes at once, with what will be done. The work goes on by itself | CG-94, CG-B7 |
| 2 | The human looks at the page of `runizer dashboard`: runs, tasks, criteria and their proof. It only reads | CG-95 |
| 3 | An agent returns its JSON between two lines of three backquotes: read. Another adds a sentence around it: no result, once more | HA-21, CG-15 |
| 4 | The rules of the human ask before a command: nobody can answer, the launch ends there without a result: the human is asked at once, with the right missing | spec-08 §1, CG-B9 |
| 5 | The model is busy and says nothing: after 30 minutes, paused as `unavailable`, tried again later | spec-08 §2, CG-92 |
| 6 | A question comes. Nothing wakes the assistant: the message on the phone does. The human asks "where are we?", the assistant reads `status` | CG-6A, dev-05 §5 |
| 7 | For what cannot be undone, the tool answers with the command to type in a terminal | CG-94, CG-67 |

**The end is the same as in SC-03:** nothing outside the adapter knows that the harness changed (PR-16).

## SC-14 A choice that must be measured

In SC-03, run r02 must also write a real spreadsheet. Two packages could do it, or what the project has.

| # | What happens | Rules |
| --- | --- | --- |
| 1 | The design hands back one question: which way holds 10 000 lines? The choice commands the rest of the run. No round is counted | AG-27 |
| 2 | A copy is made, although nothing runs in parallel. Another agent writes the criteria, then measures three candidates, one of them what exists | AG-28 |
| 3 | The reviewer launches again the measure that decides, and finds the same order. The copy is removed; nothing of it is committed | AG-28 |
| 4 | The design is launched again with the figures. It chooses, says why, and names `docs/architecture.md`, where a component appears | AG-27, RN-24, RN-25 |
| 5 | A task adds the package, another changes the document; one commit | RN-25 |

**Launches:** 3 more than without the analysis. **Variants:** no network, so nothing can be installed: the design chooses by the principles, "not confirmed" (AG-29). The figures do not decide and a wrong choice is costly: the human is asked, with the figures (AG-29, RN-21).

## How they are played

| With | When | Which |
| --- | --- | --- |
| a false harness, that returns prepared results: no token (PR-18) | at every change of the code | all, except SC-13 steps 3 to 5 |
| the real harness, with a simulated model: no token (HA-02) | at every change of an adapter | SC-13 steps 3 to 5, the first variant of SC-01 |
| the real harness, on the machine of the operator | before a version is given | SC-02, SC-03, the first variant of SC-01; SC-13 for OpenCode |

A scenario is held to when its end, its commits, its questions and its number of launches are those written here. With a real model, which may try more or less, the number of launches is only compared. A script does not check what the assistant says nor what the human does by hand. A number of launches that grows is a defect to explain: it is the cost that the human pays.
