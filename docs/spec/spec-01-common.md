---
id: SPEC-01
type: specification
status: accepted
concern: What the wave, the run and knowledge share
---

# Common ground

What the wave, the run and knowledge all rely on: words, files, the exchange between a script and an agent, settings, profile, loop, escalation,
measures, tests. It turns the settled decisions (S-nn, `docs/decisions.md`) into requirements. Section 15 lists what this document had to
choose by itself.

**Reading a requirement.** Each has an identifier, never reused, and one actor, or two when the work is shared: **S** script, **A** agent, author, **V** agent, validator, **H** human.
A requirement of S is tested by running it. Of A and V only the exchange is tested, never the judgement.

**First version or later (S-46).** `docs/roadmap.md` says up to which number the first version goes, in which order it is made, and what comes meanwhile. A requirement belongs to the first version, unless it is marked **[later]** or parked (S-196; list in the roadmap, section 6). Later: waves without commits, pull requests, one branch per run (S-58).

## 1. Words

| Word | Meaning |
| --- | --- |
| Wave | from a need to an objective reached or not, through several runs |
| Run | one change, verified |
| Task | a part of the code of a run, with its own check |
| Step, phase | a part of a wave, a part of a run |
| Lane | runs that can be done at the same time |
| Launch | one execution of an agent or of a script |
| Harness | the program that runs an agent (Claude Code, OpenCode) |
| Adapter | the only part of Runizer that knows a given harness |
| Check | a question answered by yes or no, by a command or by reading |
| Statement | one numbered item of a result: a criterion, a check, a choice... (section 4) |
| Requirement | in a run, what the software must do (FR) or the rule it must respect (NFR). Elsewhere in these pages, a line of the specifications |
| Finding | a defect seen by a validator (the items of the step Findings are called facts) |
| Final page | the final report of a wave, or of a run alone |
| Round | one check or one review inside a loop |
| Escalation | a question to the human |
| Project, host | the repository where Runizer is launched; the machine it runs on |
| Repository | the project, or another one declared in `repos` |
| Copy | a second working folder of a repository, made by the script: on its own branch for a run done in parallel; without a branch, and thrown away, for a technical analysis |
| Working folder | the top folder of a worktree, where Runizer is launched; a command typed in a folder below acts on it |
| Origin | the branch the wave came from |
| Foreign change | a change of the files of the project, or of another repository declared, made neither by the script nor during a launch |
| Restore point | a private copy of the files, taken by the script before a launch |

## 2. Files

```
.runizer/
  settings.yaml                 written by the human only, committed
  needs/<need>.md               committed; one file per need found on the way
  waves/<wave>/                 committed (S-173)
    journal.jsonl               what happened, in order, and the accepted results: the only source
    wave.md                     the wave, readable, made by the script
    runs/<run>/                 the run, readable, made by the script
      needs.md                  what it must make true: demands, requirements, checks, what is left out
      design.md                 how, the choices, and what was set aside
      plan.md                   its tasks, done or not, if it has any
      result.md                 how it ended, each demand with its proof, what is not proven, how it went
  local/                        never committed
    lock                        who works here
    set-up.json                 the set-up files as they were taken (CG-24)
    restore/                    restore points, apart from the history of the project
    tests/main.json             what the last work knew of the tests, for the next one (FM-55)
    waves/<wave>/
      raw/<launch>/             inputs and raw outputs
      words.txt                 what the last program said, when it did not do well
      push.txt                  what became of the push (WV-81)
      saved/<launch>/           copies of what was put back
docs/knowledge/                 see the specification of knowledge
```

The copies of the runs done in parallel are not here: tools that search the folder of the project (a linter, a test runner) would find them. They are in the folder of the operator's account kept for Runizer, `copies/<wave>/<run>/`. So is the one that serves to look at tests (CG-A9), `copies/<wave>/`, while it serves.

The state of the wave is at the head of `wave.md`, whose last writing is the final page; that of a run, at the head of `result.md`. A run alone has no `wave.md`: its pages are beside its journal, in `waves/<run>/`. A page that would hold nothing is not made.

| Id | Who | Requirement |
| --- | --- | --- |
| CG-01 | S | The state of a wave, a run or a task is computed from the journal alone. No agent writes in the journal. One process, the working process, decides, acts and writes what was done, for all the runs and tasks moving: nobody else writes there. |
| CG-02 | S | The readable files are made from the journal. The working process keeps in memory what it wrote: if the journal differs, it is put back, and the work stops, naming it (FM-53). A page edited by hand has no effect |
| CG-03 | S | A line of the journal is written after the effect it reports. Without its line, it never happened (CG-90). **One exception, a commit:** it holds the journal, so the line that ends the run, or the wave, comes just before it, and the commit is looked for in git (CG-84). If the project refuses it, a line says so; otherwise nothing is written after the last commit |
| CG-04 | S | Each line is one single write at the end of the file, with a line end before and after it. It is known apart before it is written (`local/`): the next program ends the one that a stop has cut. A line that cannot be read is ignored elsewhere, and named |
| CG-05 | S | `.runizer/local/` is hidden from git by its local exclusion file, never by changing the `.gitignore` of the project. The file is the one git names (`git rev-parse --git-path info/exclude`), shared by the worktrees of a project; the line is added once |
| CG-06 | S | One wave, or one run alone, at a time in a working folder; two worktrees of the same project may each have their own (S-97). A lock names its process, by its number and its start; the lock of a dead process is taken over, by one process only. Seen from another container, where its process cannot be looked for, it counts as dead after five minutes without a sign. The lock is removed when the work is over; until then it stays: `start` goes on with it, `close` ends it. Taken away or changed during the work, it is put back. A second start with a need is refused in the same folder, and says that an urgent fix can be made in another working folder of the project (a worktree, for instance), on the origin, from where the wave takes it in |
| CG-07 | S | **The project keeps what a wave, or a run alone, produced** (S-173): its folder in `.runizer/waves/`, written there from the start, never copied, goes in each of its commits. What a run given up, or a wave without a commit, leaves there waits for the next commit of Runizer in this project, or for the human. Only the names of section 2 are taken. A project that ignores `.runizer/waves/` in its `.gitignore` keeps nothing in its commits. This folder is no work of anybody: no restore point holds it, it does not stop a start (CG-83), and only the folder of the work under way may change (CG-24) |
| CG-09 | S | "Filed as a need" means: a file in `needs/` with what is wanted, why, and the run or wave it comes from, listed on the final page. The human launches a wave from it, or deletes it. Runizer never starts one by itself |

## 3. Identifiers

| Thing | Form | Example |
| --- | --- | --- |
| Wave, run alone | date, short name, four random characters | `20261222-faster-login-7f3a` |
| Run of a wave | wave, then number | `20261222-faster-login-7f3a-r02` |
| Part of a split run | run, then letter | `...-r02a` |
| Run added (S-159) | wave, then `fix` and its number, then the repository if there are several | `...-fix1`, `...-fix1-api` |
| Statement | its type and a number, inside its wave or run (section 4) | `C1`, `K3`, `NFR2` |
| The same, seen from outside | the full name | `...-7f3a/C1`, `...-7f3a-r02/K3`; on a screen `r02/K3` |
| Need | date, short name, four random characters: `needs/<need>.md` | `20261222-export-csv-91bd` |
| Launch | `L` and a number, never reset inside a wave | `L17` |

| Id | Who | Requirement |
| --- | --- | --- |
| CG-08 | S | Identifiers are given by the script, never by an agent; the short name is made from the title of the need, which the human may give at the launch. Only the numbers inside a result come from an agent, and the script checks that they are unique; a result corrected keeps them. None is ever reused |

## 4. The exchange with an agent

| Id | Who | Requirement |
| --- | --- | --- |
| CG-10 | S | Each launch receives: its role and its question; the inputs, in its text or as files; the criteria; the allowed answers; the files it may change; the rules in force and the index of knowledge; the previous failure, if any; the place and the form of its result. The activities and their briefs are in `spec-05-agents.md` |
| CG-11 | S | A validator receives the result and the criteria, never the explanations of the author |
| CG-12 | A, V | It returns one result, in JSON, in the form given. Text meant for a human is Markdown inside it |
| CG-13 | S | The script checks: the form, the identifiers, the links between statements (CG-C1), the allowed values, and the files really changed. It believes nothing else that the agent says |
| CG-14 | S | A file changed outside the allowed ones is undone if the launch was to write no code; in the code of a run it is listed for the verification, or put back if nobody names it (RN-51). A file of `off_limits` is always undone, and the work counts as failed. The set-up files follow CG-24. If the project went to another branch or commit meanwhile, nothing is put back, as these files are not those of before, and the work is paused (CG-91). Once the project is back, the launch is compared. If the program died before that pause, it was cut: what it wrote is only in the copy (CG-90) |
| CG-15 | S | No result, or one that the script refuses, for its form or for what the script sees of its content (CG-C1, quotes not found), is not a round: no validator was called. The launch is done once more with the list of errors; the files that it wrote for the code stay, and what is seen afterwards is the work of both. The second time at the same place, the loop stops |
| CG-16 | S | A launch of an agent that completes no step for 30 minutes (no answer and no tool finished; a sign of life is not a step; while a tool runs, the limit is that of CG-AG, never less than the 30 minutes) is stopped with every process it started, and undone as a cut one (S-187): its lines are `launch-ended` (`stopped`), then `changed`, with what was put back and where its copy is, and it is launched again. The second time at the same place since the last `start`, a wait for the harness (CG-92) not starting the count again, even with a `start` typed during it, the work is paused (CG-91), and says so. The stop is asked of the harness first, then every process bearing the mark of the launch is killed: killing the group alone is not enough. The mark tells the folder too, by its number on the disk: renamed, it is the same; a copy of the project is another one, and never ends what works in the first |
| CG-17 | S | The adapter alone knows the command, the names of models and efforts, and the form of the events of its harness (PR-16) |
| CG-18 | S | Agents are launched with the set-up of the operator, except the tools: a short list, the same for every launch, to which the settings (`tools`) may add (S-86), except a tool that launches other agents (AG-07). A tool added is not a tool allowed: agents have the rights that the harness already has in this folder, and Runizer adds none at the launch (S-112), but the reading of a few folders (HA-13). Runizer neither copies nor bypasses the guardrails of the harness, and never reads, stores or writes in a log a credential (PR-17, S-20) |
| CG-19 | A | When the harness refuses an action, may only use another way that the harness allows, never a way around the refusal. Reaching the effect refused by another tool, a script or a changed setting is a way around, and is forbidden (S-63). If there is none, the result says so, with the access missing: it goes to the diagnosis |

**The form of a result** is in `spec-06-formats.md`, section 8. That of an author may hold an escalation, and marks "not confirmed" what it chose where an intention was missing (statements `D`). That of a validator holds a verdict, `pass` or `rework`, findings, and an escalation missed. A finding is `serious` or `noted`, `open` or `closed`.

| Id | Who | Requirement |
| --- | --- | --- |
| CG-29 | S | A verdict `pass` with a serious finding still open, or `rework` without one, is malformed. So is a finding given as closed that no earlier reading had found |

**Statements (S-106 to S-111)**

| Type | What it is | Written by |
| --- | --- | --- |
| **N** demand | a piece of the need, with the words quoted: of the human, or of the document it comes from; **for whom, and what for** (S-140), or "not said" | Findings; needs of a run alone; the script, for an answer that changes an intention |
| **E** fact | what is observed, with its evidence | Findings; cause; objective (CG-C9); needs; design and code, for a choice; technical analysis, numbered by the script after the last one |
| **U** cause | why it is so | Diagnosis; needs of a run alone |
| **C** criterion | the state wanted at the end, and how it is observed | Objective |
| **X** exclusion | what will not be done, and why | Objective; needs |
| **O** option | a way of doing it | Solution |
| **D** choice | what was chosen, and why; a contract is one | Solution; design; any author, for an intention missing |
| **r** run | a line of the roadmap, with the criteria it promises | Roadmap; the script (WV-65, WV-66) |
| **FR** functional requirement | what the software must do | Needs |
| **NFR** non-functional requirement | how well, or the rule to respect; no figure is compulsory | Needs |
| **K** check | how one sees it: a test, a command or a reading | Needs |
| **T** task | a part of the work | Planning; the script (RN-31, RN-55, WV-72) |
| **I** action | what cannot be undone, and its target | Roadmap; planning |
| **F** finding | a defect seen by a validator, on any statement or place in a file | Any review |

```mermaid
flowchart LR
  N["<b>N</b> demand"] ==> C["<b>C</b> criterion"]
  N ==> X["<b>X</b> exclusion"]
  C ==> r["<b>r</b> run"]
  r ==> R["<b>FR</b>, <b>NFR</b><br/>if they say more<br/>than the criterion"]
  r ==> K["<b>K</b> check"]
  R ==> K
  K ==> V(["proof: test, command<br/>or reading"])
  E["<b>E</b> fact"] -.-> U["<b>U</b> cause"] -.-> O["<b>O</b> option"] -.-> D["<b>D</b> choice"]
  D -.-> r
  D -.-> R
  G(["item of<br/>knowledge"]) -.-> R
  K -.-> T["<b>T</b> task"]
```

**Thick arrows:** the chain from the need to the proof; a hole in it is refused (CG-C1). **Dotted arrows:** the usual links; when one is missing, it is only shown to the reviewer (CG-C3). An arrow goes from the origin to what comes from it: in the results, it is the second that names the first, in `from`. Not drawn: an action `I` comes from a run or a choice; a finding `F` may be on anything; in a run alone, the demands go straight to the requirements and the checks.

A risk stays text. A question left open is not a statement: it becomes a choice "not confirmed", or a question to the human.

| Id | Who | Requirement |
| --- | --- | --- |
| CG-C0 | A | A requirement is written only if it says more than the criterion; otherwise the check cites the criterion. Each statement says in `from` what it comes from |
| CG-C1 | S | **Refused, as the chain from the need to the proof is broken:** 1. a link to a statement that does not exist, or that was already replaced when the link was written; a finding (`F`) is no link of this chain: it may be cited, and is not looked for; 2. a criterion, a requirement or a check that nobody asked for: it cites no demand, words of an answer of the human (WV-25), criterion, requirement, choice, item of knowledge, earlier check nor test of the list (CG-A8). It may cite its own run only if this run promises no criterion; 3. at the end of the objective, a demand answered by no criterion nor exclusion; in a run alone at the end of the needs, by no requirement, check nor exclusion; 4. at the end of the roadmap, a criterion given to no run and not listed as missing (WV-61); 5. at the end of the needs, a criterion promised and served by no requirement nor check; 6. at the end of the needs, a requirement without a check; 7. at the end of the verification, a check without proof |
| CG-C2 | S | A test or a command is a proof only if the script saw it pass on these files; a reading, only if it names the validator and the place (RN-53). The script knows the name of a test, not its file nor what it is worth: the page says no more than that. A check that becomes true while no file that git keeps has changed is not proven, but for the checks of an action done (RN-45) |
| CG-C3 | S | **Shown to the reviewer, never refused:** a cause, an option, a choice or a task that says not what it comes from; a criterion whose test already passes; a check that no task serves (RN-30); a fact used by nothing; a sentence of the need that no demand quotes; an answer of the human, given to this run or to these steps with words of their own, that no statement quotes (WV-25). Nothing is shown to the reader of a light run, who reads the whole. The reviewer judges whether the links are true, which the script cannot see |
| CG-C5 | S | Only the script writes an exception. There is one, `missing`: it lifts gap 4 (WV-61) |
| CG-C6 | S | The chain is made from the last accepted result of each step and phase, and every accepted technical analysis, without the runs given up, nor the design and the planning of a run that was split |
| CG-C7 | S | A statement that is corrected keeps its number: the journal holds each of its versions |
| CG-C8 | A | No name of a statement is written in the code nor in the tests of the project: the link is in the proof, by the name of the test |
| CG-C9 | S, V | **What nobody asked is looked for around the change** (S-175), at the objective of a wave, and at the needs of a run alone: who or what else meets it, what it brings in or sends out, which rules the project already holds (guides, section 5). Only what was found is written: each thing with the criterion or the requirement that it gives, which cites a choice "not confirmed" if nobody asked for it; the fact that shows that nothing has to be done; or the exclusion. No list is filled in. The script checks that one thing at least is there and that each names a statement that exists; the validator answers the same questions by itself, then compares |
| CG-CA | S | **For each criterion, one state, from what the script saw. The first that applies:** `confirmed`, `false` or `not observed`, given by the closing (WV-90); `no run`, when none promises it any more; `seen false`, at the last run that observed it; `waiting`, when a run that promises it waits; `not started`, when none of them has started; `under way`, when one is not finished; then, all being `done`, `seen true`, or `checks passed` if it is observed by reading. A run counts once it is `done`. With it: the runs that promise it, and each proof: test, command or reading, its repository, and the run where it was seen last. The run at fault appears once the diagnosis, or the closing, has named it (CG-A9). The page of the wave and that of the dashboard (CG-95) give the same state. A run that was given up promises it no more, nor one that needs such a run; `seen false` is what the last run that looked at it saw, done or not. They say `not reached`, not `false`, when a run that promised it was given up or not started: nothing shows that the work is wrong. |
| CG-CB | S | A run alone shows its demands in the place of the criteria, with the state of their checks; so does the wave it becomes when it is split (RN-86) |
| CG-CC | S | **[later]** `trace` shows the chain of a statement both ways, down to its proofs and up to the words of the need; without a name, the criteria and what is missing. It only reads |

## 5. Settings

The keys and their defaults are in `spec-06-formats.md`, section 2; what goes together, in `docs/ana/ana-20261222-settings.md`, accepted as a whole (S-38).

| Id | Who | Requirement |
| --- | --- | --- |
| CG-1A | S | A command written by an agent is run by the script only once a validator has read it, and judged that it is harmless to repeat and writes nothing outside the project (S-68, RN-12). **The first one is the test command** (CG-A0): the script tries it as soon as it is accepted, and if it does not do what was said of it, that is a round, back to its author with what was seen; for a file of the project that it rewrites, once only (EN-39). Red tests are not a fault of the command. |
| CG-20 | S | Without a file, or for an absent key, the default applies |
| CG-21 | S | An unknown key, an unknown value or a combination that makes no sense is refused before anything is written, naming the key and what is allowed |
| CG-22 | S | The launch may only choose a run alone (`--run`) and a title (CG-08), or make a limit tighter (`--cost`; it also sets one when the settings give none). A work already there may be given any new limit (CG-75) |
| CG-23 | S | The settings are read once, at the start, and copied in the journal. A resumed wave keeps them |
| CG-24 | S | The set-up files, those of `.runizer/`, the folder of the work under way excepted, and those of a harness, are never a part of the change of a run (S-69): what an agent writes there goes in no commit of a run. They would take effect at the next launch: the script compares them with those of the start after each launch and each pass of tests, before anything goes on, those that git ignores included, whoever changed them (an agent, the tests, somebody else). If one differs, the work is paused, with its name, and what to do: put it back if the human did not change it. The next `start` takes them as they are: to give a right is to change one; so does the one that follows a right missing (CG-B9). It names each one that it takes. A link is followed inside the project only. The item of the test command (KN-27) is compared like them, as the next start runs it. Each adapter gives the list of its files, with the folders of skills (S-128), and without the instruction files for agents (S-57). The lists of all the known harnesses apply together. |
| CG-25 | S | Settings different from the defaults are shown at the start |
| CG-26 | S | The harness is the one named, otherwise the one Runizer is launched from, otherwise the only known one installed, which is said (S-118). With several, or none, the start is refused, with their names |
| CG-27 | S | A value of a setting that this version uses, whose requirement is marked [later], or is not in the version delivered (`docs/roadmap.md`, section 6), is refused as "not delivered yet". A key of the settings that this version does not use is refused as any unknown key (CG-21), whatever its value; a command, as any unknown one (CG-B0) |
| CG-28 | S | `instruction` is given to every launch of an agent, `commit_trailer` ends every commit |
| CG-34 | S | Runizer never changes the settings, nor behaves differently, because of the measures. It may write a proposal on the final page (S-35) |

## 6. Profile and needs

A profile answers one question: is this work worth the large model, and one more try of the code? (S-23, S-164)

| | LOW (default) | HIGH |
| --- | --- | --- |
| Reviews of a document (S-166, S-167) | 3 | 3 |
| Checks of a task | 2 | 3 |
| Returns from the verification to the code (S-179) | 2 | 2 |
| Where a large model is needed | medium | large |

**What each activity needs,** the same in both profiles. These are starting values, to be corrected from the measures:

| Activity | Size | Large when hard or sensitive |
| --- | --- | --- |
| Steps 1 to 4 of the wave and roadmap, author and review; diagnosis | large | is already |
| Technical analysis, author and review | as the one that asked | no |
| Needs, design, planning, author and review | medium | yes |
| Task, mechanical | small | does not apply |
| Task, other | medium | yes |
| Reading of a sensitive task | medium | yes |
| Verification of a run, reading | medium | yes |
| Repair of works that do not fit, author and review | medium | yes |
| Review of a request (`spec-05-agents.md`, section 3) | medium | no |
| Light run, each call | medium | does not apply |
| Retrospective and closing, author and validator | medium | no |

**The effort follows the size given:** medium for the large one, high for the others. In a launch, most of the cost is what is read: a high effort makes a smaller model better for little, and a large one hardly better.

| Id | Who | Requirement |
| --- | --- | --- |
| CG-30 | S | The model and the effort of a launch come from the need and the profile, and from CG-32 after a `retry`, never from an agent. Agents only name the kind of work: mechanical, hard, sensitive. Before the plan names them, a run of a wave is sensitive if its line of the roadmap says so; no run is known to be hard yet |
| CG-31 | S | The measures hold the size needed and the size given |
| CG-32 | S | A new attempt keeps its model. It receives the failure, and repairs what exists. After the first `retry` of a run, its parts included, or of the steps of a wave, the authors launched in the loop where the work goes on receive the large model until that loop ends; their readers keep theirs. It is used up whatever their model was, and an answer of the human does not give it back |
| CG-33 | S | `models` of the settings replaces the model behind a size, once the profile has given it. It never changes the size nor the effort |

## 7. The loop

The same for a document (work, review, rework) and for a task (code, check, code).

| Id | Who | Requirement |
| --- | --- | --- |
| CG-40 | S | The loop counts the checks. It stops when one passes, or when the maximum (section 6) is reached |
| CG-42 | V | From the second round, the reviewer states for each earlier finding whether it is still open, a serious one being closed or still serious, then looks at what changed first. A serious defect missed before may still be raised |
| CG-43 | S | Only a serious finding causes a rework. The others are kept in the file; those that an accepted analysis leaves open are given to the author of the roadmap and to its reader |
| CG-44 | S | A return from the verification is one task more, for one attempt (RN-55). No other loop starts inside a loop |
| CG-45 | S | Nothing reworked goes on without being checked again |
| CG-46 | S | An interruption, or a check that could not run, is not a round. The second one at the same place stops the loop. A pause is never counted, nor a launch cut or refused because the harness is unavailable. **What a launch left when it ended and was compared stays** (CG-14), an interruption, a right missing or a harness unavailable included: the next one is told that the work was begun, looks at the files as they are, and finishes; all is compared with the restore point of the first. Without that comparison, it was cut (CG-90) |
| CG-47 | S | One count per document under review, whatever the number of steps or phases it covers. A result that the script refuses for its form, its links or its quotes is not one (CG-15) |

**When it does not pass: one way for all (S-158).** It serves in five cases: a loop stops; an author hands back (AG-21), a light run that is not light after all, or whose checks do not say what was asked, included; a hook of the project refuses the commit (RN-72); work put back no longer fits (WV-53); a finished run is seen false (WV-66). The script writes what happened, with its evidence, and launches the diagnosis: a fresh agent, which returns **one direction**.

| Direction | What it holds | For the steps of the wave |
| --- | --- | --- |
| `retry` | the step or the phase where the work goes on, at the latest where it stopped, and the advice: what was learnt, another approach, each open finding upheld or closed, a choice made by the principles and marked "not confirmed" (CG-66). | the same, at a step from 1 to 5 |
| `replan` | one change of the plan: `split` (section 9 of the run); `scope`, corrected; `check`, or its requirement, corrected and never made weaker; `repair`, a run added because a finished run is at fault (WV-66) | not allowed |
| `ask` | a question to the human (section 8) | the same |

**It does not serve** where nothing is to be judged. The script alone treats a stop (CG-90), a harness unavailable (CG-92), a limit (CG-75), a test that fails once (CG-A7). What only has to be put right pauses the work (CG-91), a foreign change that touches it included (CG-89). The human is asked at once for an action that cannot be undone (CG-65).

| Id | Who | Requirement |
| --- | --- | --- |
| CG-50 | S | The diagnosis is launched with an agent that is neither the author nor the validator |
| CG-51 | S | A direction, or a change of the plan, that is not allowed there is a malformed result |
| CG-52 | S | A `replan` is judged by another agent: `check` by the `review-plan` that follows it, or by the verification if nothing is left to change; the others by a review of request, before they are applied. The reader of a check corrected receives the checks and the requirements as they were, when they are not the same now, and refuses one made weaker. `retry` and `ask` are not judged (S-33): the work done again goes through its ordinary checks |
| CG-53 | S | **It always ends.** Two directions in all for a run, and two for the steps of a wave, whatever they are (S-183); a `split` for a run only once, and never for a part. Runs added: WV-66. The next stop is for the human, with what stopped the work |
| CG-54 | S | After a direction, the count of the loop starts again, and so do the returns of the verification. After an answer of the human, so does the count of CG-53. What the diagnosis closes goes to the next reader, who may open it again (CG-42), and is on the page. The code put back does not take away what was found in it: the next reader of the whole still answers it |
| CG-55 | S | **Once for a run:** one `check` corrected. One that its reader refuses is done again like any part of the plan (CG-47); if it is still refused, the diagnosis that follows may only `retry` or `ask`. Another `replan` refused by its validator counts as a direction, in the same way: the run stops again, and the diagnosis that follows may not ask for it again |
| CG-56 | S | If the diagnosis itself cannot be obtained (CG-15, CG-46), the human is asked, by the script |

## 8. Escalation

**A question** is one of six kinds: `understand`, `undo`, `know`, `go-on`, `protection`, `limit` (the six cases of the vision, "When the human is called"). Its cause and its words are enough to tell: the kind is not written yet. It holds: what is asked, in one
sentence; why Runizer cannot decide; two to four options, each with what follows and **where the work goes on**, one of them always "give up", added by the script; the recommendation; from 0.7 on, what waits for the answer and what goes on meanwhile: until then, all waits.

| Id | Who | Requirement |
| --- | --- | --- |
| CG-60 | S | An escalation happens only in these six cases. No setting lifts one, except the actions named under `allow` (CG-6G) |
| CG-61 | V | No author asks the human: it hands back, with the reason, and the diagnosis, a fresh agent, says whether the human is asked (CG-50); a `retry` sends the work back to the author. The question of the diagnosis is sent directly. So is that of the script, when no direction may be had: the two of CG-53 are used, the diagnosis gave none (CG-56), or what stopped the work is not for it. Tests that cannot be believed at the start (CG-A0) end the work instead: no agent has begun, and another start loses nothing. It then asks how the work goes on: again, where it stopped or before, or given up |
| CG-62 | S | The question is sent at once; what does not depend on it goes on (S-12) |
| CG-63 | S | Runizer never answers in the place of the human. Without an answer it waits, without a maximum |
| CG-64 | S | An answer is accepted while its question is open. The program that takes it writes it before it looks at anything else, so that no stop loses it, with its date, the words that the human added, and how it came: typed, or passed on by an assistant. Its words are the direction of what comes after, in the same step or run and in all the runs that follow, and can be quoted, by the name of the question (`human:q-1`); at a limit, the words are the new total, and direct nothing (CG-75). An answer to a question already closed is refused, and so is one that is not among the options. "Give up" ends the run, and the runs that do not need it go on; it closes the wave if a step was stopped, or at a limit (CG-75), but not when it is a no to an action of the roadmap (WV-44). A yes to an action, without words, directs nothing else |
| CG-65 | S | Except for what the settings allow (CG-6G), a yes for what cannot be undone names one command, its folder and its target, and covers one execution. The question shows each of the three on a line of its own, before any word of an agent. The script compares them: one letter changed, failed or interrupted, it is asked again. A line is written in the journal, on the disk, before such an action. If no line of its end follows, it is never launched again by CG-16, CG-46 or CG-90: what still moves of it ends first, then the human is asked, even if nothing of it had begun. Until then `start` and `status` give its processes, with the line that ends them; a pause ends the wait, and a close is refused, by name |
| CG-6D | A | **A choice without the human** follows these principles, in this order (S-70, S-74): 1. **what the human said** (need, rules of the project, decisions confirmed): an option that contradicts it is set aside; 2. **what the project already does**: habits, tools, conventions, code to reuse. A missing practice is not a habit. A habit that causes a defect (security, lost data, wrong result) is not copied into new code, and the old code is filed as a need; 3. **what can be undone**: the change itself can be reversed. Flexibility kept for a later need does not count; 4. **what can be verified**: a test can prove one option and not the other; 5. **the simplest** to write and to maintain, with nothing for a need nobody stated. A new dependency is accepted only when own code would be riskier or more to maintain (security, dates, formats). A principle decides only if one option passes it and the other fails: "a little more" does not count, except for the fifth, which decides between those left. The choice names the principle and the options set aside. These principles are given to every launch that may choose |
| CG-6E | V | Asked by every review of a document that holds a choice: does the principle named really decide? Does an earlier one say otherwise? Is an obvious option missing? Is a habit followed that causes a defect? |
| CG-6F | A | Before proposing an action that cannot be undone, looks for a way that can be (a copy first, a new column rather than a removal), and says why there is none |
| CG-6G | S | **Instructions given in advance** (S-71), under `actions` in the settings. `allow`: exact command, folder and target, compared by the script, word for word, never judged by an agent; the action is executed without a question, once for each run that plans it, and shown on the final page. It counts only if the commit of departure holds the settings with the words that are read: otherwise an agent may have written it, all is asked, and the start says so. `never`: a command, in any folder, or a target; it counts wherever it is written. The action is refused, and another approach is looked for (WV-44 at the roadmap, RN-35 at the planning); every launch receives the list (AG-04). A check, a criterion or a fact whose command is under `never` is not run either, even one declared long (RN-12): it counts as a command that cannot run (RN-11), and goes back before any yes is asked. The rest is asked. If both apply, `never` wins, also over a yes. After a failure or an interruption, in this run or in another one of the wave, even an allowed action is asked about, until it is done |
| CG-6H | V | Asked by the reviews of the roadmap and of the planning: does an action touch, under another name, what `never` forbids? Then it is refused |
| CG-66 | S | A choice marked "not confirmed" is listed on the pages |
| CG-67 | S | For the kinds `undo` and `protection`, an option that authorises the action or loosens the protection is accepted only from an interactive terminal (S-45), and never by MCP, even if its server was given one. The refusal says so. The other options, a "no" for instance, may be passed on by an assistant (S-101). It is a convention: agents have the rights of the operator |
| CG-68 | V | Whether a rule loosens a protection is judged by a validator, never by a script |

**Telling the human (S-44)**

| Id | Who | Requirement |
| --- | --- | --- |
| CG-6A | S | If the human has set a command in the configuration of their own account on the machine, it is called when an answer is awaited, when the wave pauses, when a defect stops it (FM-53) and when it ends: once for each wait, not for its retries, nor for a `pause` or `close` of the human. If `settings.yaml` holds such a command, it is refused |
| CG-6B | S | The message is given on the standard input, never in the command line: wave, run, reason, where to answer. No code |
| CG-6C | S | After 10 seconds the command is stopped. Its failure is noted in `local/`, never by a line after the last commit, and changes nothing else |

## 9. Measures

What is recorded is in `docs/ana/ana-20261222-metrics.md`, section 2 (S-28).

| Id | Who | Requirement |
| --- | --- | --- |
| CG-70 | S | The four kinds of line, launch, verdict, change of state and miss, hold the fields listed there, but a miss, that has its number and its names, taken from the line that ends a complete pass; those that only `measures` would use wait for it (CG-76): the numbers of tasks and of files of a run, its kind of work. The label of the runner is not kept. A launch writes its line even when it fails or is stopped; the events of the harness are read as they come, and what was seen is kept as "partial". **The cost of a launch is the figure that the harness gives,** recorded with it (S-188): Runizer holds no table of prices |
| CG-71 | S | A verdict of the script names the launch judged; the one of a reader, only the launch that judges. Waiting for the human and pauses are computed from the dates of the lines, once `measures` shows them (CG-76) |
| CG-72 | S | A figure the harness does not give is "unknown", never zero |
| CG-73 | S | No prompt, answer, code, name of user or name of machine is in the measures that a command shows (CG-76) |
| CG-74 | S | The measures stop nothing, unless a limit was given |
| CG-76 | S | A command shows the figures of the final page from one wave to the next, computed from the journals (`docs/ana/ana-20261222-metrics.md`, section 4) |
| CG-75 | S | When a limit of cost was given (`limits.cost`, or a tighter one at the start), the cost known is compared with it before each launch, none during a closing but for its knowledge. For this and for a retrospective nothing is asked: it is dropped, and the page says why, also when what remains cannot pay its author and its reader, each at the mean cost of the launches priced. Elsewhere, reached, a question of kind `limit`: go on, and the launch that was to be made is made, nothing of the work having moved; or give up, which ends a run alone and closes a wave, as `close` does (WV-13). To go on, the words of `answer` give the new total in dollars, refused if not above what is spent, and kept in the journal. **A new limit is also taken when a stopped work goes on** (`start --cost`, without a need): any one, none of its questions being open, and the first line that this start writes, `resumed` or `paused`, keeps it; while it works, it is refused, with what to type. An assistant may pass either on, and the page says so; it is told never to raise a limit on its own. A launch may go beyond, and so may the closing: the page says by how much. A launch without a known cost, a stopped or cut one among them, adds nothing: the question, `status` and the page give their number, and the limit is then a floor |

## 10. Files of the project and git

| Id | Who | Requirement |
| --- | --- | --- |
| CG-80 | S | Only the script commits, changes branch, pushes or opens a pull request. The files of a commit are those it computed, never "everything" |
| CG-81 | S | It never merges a pull request, rewrites a commit already made, rebases, or forces a push |
| CG-82 | S | A push or a pull request needs an explicit setting |
| CG-83 | S | At the start, changes not committed of files that git knows stop the launch, with their list. New files not ignored do not (S-116): they are listed, and are foreign changes there from the start (CG-88, CG-89). If a launch changes one, its first content is copied to `local/` and kept (CG-8A), and the work is paused (CG-91), and names it: the human puts back what they need, and the next `start` goes on from there, with nothing undone (S-229). A copy for parallel runs does not have them, and the page says so if there are any. A run alone with `commit: never` is not stopped by changes not committed: it leaves them alone and names them on its page |
| CG-84 | S | Every commit made by Runizer ends with a line naming its run or its wave, and its kind (run, knowledge, merge, closing), so that it is recognised after a crash |

**Restore points**

| Id | Who | Requirement |
| --- | --- | --- |
| CG-85 | S | Before each launch that may write, a restore point is taken: tracked files, changed or not, and new files not ignored. It is kept outside the history of the project and appears in none of its lists. Ignored files and the inside of submodules are not covered; the page says so when the project has submodules. It is taken without the filters of git. It is whole on the disk before the line that names it is written. It is kept in `local/restore/`, never under a branch, a reference or the stash of git, which the worktrees of a project share. It is removed once the line that ends the wave, or the run alone, is written: git is the initial copy (S-104). The raw outputs of the agents, and what a crash left of the restore points, are removed at the next `start` with a need. A file saved by CG-8A is never removed. It keeps the rights of the files too, and the rules of `.gitignore`: the next point is taken with the same rules, so that a change of these rules makes no file come nor go. What was staged meanwhile is unstaged first: an ignored file staged by force is not a file of the project. A file that git ignored before a launch that writes the code, does not ignore any more, and that was written meanwhile, stops the run: whose it is cannot be told. `local/` is closed to the other users of the machine |
| CG-86 | S | To undo a launch, only the files that changed since its restore point are put back, byte for byte, line endings included. Of git, only the staged files are put back. A current commit or branch that moved is not: the work is paused (CG-14, CG-91) |
| CG-87 | S | If a restore point cannot be taken (another repository inside the project that is neither a submodule nor ignored, a name that is not UTF-8, a file that may not be read, a change that git was asked not to show), the start is refused, naming the folder or the file |

**Several repositories (S-36, S-58)**

The project holds `.runizer/`, with the journals, and knowledge, for all the repositories. The others hold only their changes.

| Id | Who | Requirement |
| --- | --- | --- |
| CG-8C | S | Each repository declared has a name, a path and its own values: branch, commit, exit, test, prepare. At the start, for each: it exists, is a git repository apart from the others, is clean (CG-83) unless it is only read, a restore point can be taken (CG-87). Otherwise the start is refused, naming it. One, and only one, has the path `.`: the project. A repository on `commit: never` may be read, and no run of a wave may name it |
| CG-8D | S | A lock is put in each repository, in the folder git keeps for that working folder, which differs from one worktree to another. A repository only read is not locked. A repository locked by another wave is refused, by its name; the lock of a dead process is taken over, as in CG-06 |
| CG-8E | S | **A run changes one repository,** named by the roadmap. Its agents are launched there; they may read the others. A change they make in another one is undone, and the work counts as failed. Knowledge is not concerned: it is the script that writes it in the project (RN-61) |
| CG-8F | S | A file is named `<repository>:<path>`; without a name, it is in the project |
| CG-8G | S | The branch of the wave has the same name everywhere. In a repository other than the project, it is created just before the first run that changes it |
| CG-8H | S | Origin, foreign changes, restore points, test command, clock and list of tests to repair are kept for each repository. The clock of each counts every launch of the wave once the wave has changed any repository, as a change in one may break another. The complete pass before an action that cannot be undone covers every repository declared |
| CG-8I | S | When a run changed another repository than the project, its knowledge and its folder of `waves/` go in a second commit, in the project, of kind `knowledge`, made just after its own. After a crash between the two, the second is made on resuming |

**Foreign changes (S-39)**

| Id | Who | Requirement |
| --- | --- | --- |
| CG-88 | S | When the work goes on after a stop, around each launch and each pass of tests, and before each commit, the files are compared with those left by the last action. A difference is a foreign change: it is never committed, and is shown; nor is it undone, but with what was cut (CG-90). If an agent changes one of these files later, CG-83 holds for it as for those that were there from the start. During a lane, each copy is compared around its own launches, and the folders of the repositories before and after each join: what the script did not do there is a foreign change, never undone nor charged to a run. CG-89 then looks at the plans of all the runs under way |
| CG-89 | S | If it touches a file changed by the run under way, or planned by it once its code has begun, or, once they exist, touched by an operation of knowledge or brought by the origin, the work is paused (CG-91), and names it: the human puts back what is not for the work, and **the next `start` takes the rest in as it is,** as for set-up files (S-186). An answer takes it in at once, as the human may have put right what was lacking: the question says so. Taken in, the tests and the verdicts made before do not count any more (CG-8B). A `close` takes them in without a pause: all that is not finished is put aside. A file removed counts too. One that git ignores is never taken in; one of the work that git now ignores leaves it, and all is tested and read again too. The files are compared with those of the line of the stop, the first one if several follow each other: whatever differs is the human's. Without such a line, see CG-90. A plan made afterwards is compared too: a file of the human that the code changes is asked about (CG-83) |
| CG-8A | S | A change made during a launch cannot be told from the work of the agent. If it falls outside the files allowed to the launch, CG-14 or CG-8E applies, but a file is copied to `local/` before it is undone, and shown. No copy of a file of the project is written, nor read, behind a link |
| CG-8B | S | A result of tests or a verdict is tied to the exact state of the files of the work, and is reused only while none of them changes; a foreign change that does not touch them is only shown. If foreign changes were there at the verification, the page names them |

## 11. Interruption, pause

| Id | Who | Requirement |
| --- | --- | --- |
| CG-90 | S | After any stop, `start` without a need goes on from the journal, if this version of Runizer knows its form: the first line gives its number. Otherwise it is refused, naming a version that does (S-117). **After a cut, what has no line of its end never happened (S-187):** the files go back to the last state that a line of the journal holds (FM-52), and the action is done again, by a new launch if it was one. What differed is copied to `local/` first, and named, by `start` and on the page: an edit of the human since then, in any file, is in that copy, what they had staged too. A commit that is found puts no file back (EN-35). If that state cannot be read, nothing is moved: `start` is refused, says so, and how to drop the work. Set-up files are left as they are (CG-24). A pause written while the project is elsewhere holds no state: the stop before it counts, if no `resumed` lies between; otherwise it is a cut. But for a launch that had ended and is not compared (CG-14): its pause holds one, and what differs from it once back is named (CG-89). A lock that a git left in the index is named, and `start` refused until it is removed. `close` begins in the same way, then gives up what is left; if only the commit was missing, it is made, and the work is done. The engine is in `spec-07-engine.md`, section 4 |
| CG-91 | S | **A work moves, or it is stopped at a line of its journal, with its files in the folder** (S-185). It stops for a question (CG-60), one at a time, or **paused,** with one reason: the human; a right missing (CG-B9); the project on another branch or commit, but for what is taken, below, or in the middle of a merge, compared before and after each launch and each pass of tests, and before each commit; set-up files changed (CG-24); an agent silent twice at the same place (CG-16); files of the work changed by somebody else (CG-89), or those of somebody else by an agent (CG-83); tests that give no report while `PATH`, or a variable that ends with `_HOME`, is not what it was at the last ones: another terminal, and no fault of the code (S-229). Then no program is left. While the harness is unavailable, the program is there, asleep (CG-92). Whatever stopped it, a cut included, the same `start` goes on, after it has looked again: what is not put right stops it again. No line to type ever drops a commit of Runizer. **What somebody else commits on the branch of the work while it is stopped at a line is taken by the next `start` or answer, as it is, a merge included (S-228).** Made while something moved, by an agent perhaps, it stops the work, that names it and its files: to start again is to accept it, and it is then such a commit. Its files are foreign changes (CG-89), but nothing is asked of them; a run given up goes back to them, not before them. It replays what the same change would without a commit (CG-8B): nothing in a run of a wave that it does not touch; all in one that it touches, in a run alone, and at a closing. Its effect is unknown: the next pass is complete (CG-A3), at the latest at the closing. `resumed` and the page name it. Anything else is refused, and one line to type puts it right and loses nothing: a history written again, or a commit made after a cut, or before one that the work has still to make, waits on a branch of its own, to be merged once the work is over. `start` and `status` say how many times it was stopped, or answered, at the same place: the same launch or tests, by the lines `resumed`, those of a wait for the harness left out; the same step, phase or task, by the lines `question-closed`, those of a limit (CG-75) left out |
| CG-92 | S | **When the harness is unavailable** (quota reached, nobody logged in, server of the model busy or refusing), the work is paused, and the human is shown the words of the harness. It tries again by itself every 30 minutes. |
| CG-93 | S | `pause` stops the work at once: the launch or the tests that move end with all that they started, as in CG-16, in every lane; a commit under way, or an action that cannot be undone, finishes first, but not one that a program now dead began: that one goes on, no line is written, and the next start waits for it (CG-65). **What it cuts is undone as after a cut, edits of the human meanwhile included (CG-90), then its line is written,** with the state of the files: what the human changes from then on stays (CG-89). If they had already ended, they are compared first, and their line written |
| CG-94 | S | `runizer mcp` gives an assistant the commands of the command line, with the same refusals. It answers in the words of the command line, without waiting for the work, which goes on when the server or the harness ends (S-92). The options reserved by CG-67 and the commands of KN-54 are refused there, with the command that the human must type. `dashboard` is no tool: what it writes is for the human, and the assistant types it (S-198). There, `start` does not stay open: the tool `follow` only looks, and answers when the work stops, at once if it is stopped already; while it waits, it gives a sign at each line of the work, and at least every 10 minutes (S-197). Nobody may have read these lines: at the end of a work, `follow` says again, before the closing words, what was shown of the files changed, the actions that cannot be undone, the passes of all the tests and the checks, but for those still "not yet", with a line at each run of a wave; only the last 20 of these lines, with how many are left out, as a harness keeps a long reply out of the conversation. `status` names the tests once they are found |
| CG-95 | S | `runizer dashboard` writes one page of the work of this folder or, once it has ended, of the last one, and ends (S-93, S-198): an HTML file in `.runizer/local/`, without a script, that loads nothing, in which a text from elsewhere stays a text. It says first whether the human is awaited, with the words of `status`; then each criterion with its state, the runs that promise it and the proof of each check (CG-CA), or for a run alone its demands (CG-CB); the runs in order, with the tasks of the one that moves and how many times each was asked; and the last lines of `start`. What is kept in `local/` only is not on it (FM-09): it says to type `status`. Nothing else is written; it is up to date when written, and says when that was |
| CG-96 | S | A command given from inside the launch of an agent, by the command line or by MCP, is refused when it concerns the wave or the run that agent works for, or a folder that wave uses (project, repositories declared, copies), except to read the state: an agent does not drive the run it works for. Elsewhere it is accepted: the tests of Runizer start Runizer. A convention, as in CG-67 |

**Commands (S-85, S-92, S-93, S-95, S-96)**

| Command | What it does |
| --- | --- |
| `start <need>` | starts a wave, or a run alone with `--run`, then follows it (CG-B1). The options are those of CG-22 |
| `start` | goes on after a stop (CG-90), or follows the work if it is moving |
| `status` | where the work is, what moves, time, tokens, open questions |
| `answer <question> <option> [words]` | CG-64, CG-67 |
| `pause` | CG-93. `start` goes on |
| `close` | WV-13. A run alone is given up (RN-73): as before it, the folder is left, and what was not finished is kept aside (WV-51). An open question is closed by it |
| `confirm`, `remove` | an item of knowledge (KN-54) |
| `trace [name]` | CG-CC |
| `measures` | CG-76 |
| `mcp`, `dashboard` | CG-94, CG-95 |

`measures` accepts `--json` (CG-76). **[later]** Every other command does too, which gives the same answer for a program.

| Id | Who | Requirement |
| --- | --- | --- |
| CG-B0 | S | Any other command or option is refused by name. On another system than Linux, `start` is refused with this reason (S-90) |
| CG-B1 | S | `start` stays open and shows what happens. It ends when a question is open, when the work is paused or cut, or at the end; then it says what is awaited, and what to type. A question, a pause and an end are normal: the exit code is 0, as a harness shows another one as a failure; the text says which. Another code means a refusal, or a work that was cut. A harness unavailable does not end it: the work goes on by itself (CG-92) |
| CG-B2 | S | The work is a process apart. If `start` is cut, by its harness, by the keyboard or with its terminal, the work goes on. Without a need, `start` follows a work that moves, and makes one that is stopped go on. If a question is open, it shows it again and ends. When there is nothing to go on with, it is refused by name, with the page of the last work |
| CG-B3 | S | Every command says which commands make sense now. `answer` makes the work go on, and follows it to its next stop, as `start` does |
| CG-B4 | S | **No command is left in a file for another program** (S-185). `pause` stops the working process by a signal, and waits until it has ended. `answer` and `close` start one, with what is asked, as `start` gives a need; if one works, `close` stops it first. When none works, `pause` is refused, and says where the work is stopped. Of two at the same time, the one that takes the lock is heard, and the other is told that it was not. `answer` and `close` are recorded with how they came: typed, or passed on by an assistant (without an interactive terminal, as in CG-67, or by MCP) |
| CG-B6 | S | **Conditions to start** (S-113). Also checked: the version of Node; the project is on a branch, otherwise the refusal gives the line that creates one; git can name the author of a commit, unless the run commits nothing (`commit: never`). All the problems are shown at once, each with what was found and what to type, then "nothing written, no agent launched" |
| CG-B7 | S | **Every `start` with a need says at once what will be done** (S-114), from the settings and the case: identifier, harness, profile; branch and where it comes from, commits, whether it pushes; what is written in the project; limit of cost, or "no limit"; what is known of the tests; the files not known to git. It asks nothing. A test command found on the way is shown before it is run (CG-A0). It gives no forecast of the cost, but the range measured in this project, once there is one |
| CG-B8 | S | **At the end, how to keep the work and how to drop it** (S-114): the lines to type, only when they work as they are. Otherwise the page says what to do. Runizer types neither |
| CG-B9 | S | If the harness refuses to let an agent write, or run anything, when its work needs it, the work is paused at once: no second try, no diagnosis. The right missing is said, to write or to run, with the message of the harness and the line to record there. A folder that the harness does not trust gives the same refusal (HA-41). At a closing it is only shown (WV-91). One action refused among others follows CG-19. The first agent of a wave, or of a run, writes a file for this purpose (AG-14): a right to write that is missing is known before the rest is paid. Nothing is said in advance of the commands: agents find them as they go. For a command, it says too that one which cannot be undone is not to be allowed: the human closes the work and starts again saying that it is needed, for the plan to name it (RN-45) |
| CG-BA | S | `--help` is written for an assistant as well as for a human (S-115): when to take `--run`, leave `start` in the background and not ask again and again, pass on at once what CG-B7 says, then the questions, and never answer one in the place of the human; what to do when the work is paused: pass on why, change nothing to get past it, and type `start` only when they say so, as it takes the files as they are (CG-24, CG-89); a work that was cut goes on by `start`, but not without them from the third stop at the same place (CG-91); `pause` and `close` only if they ask. It ends with a few lines that the human may paste in the instruction file of their harness. Runizer writes them nowhere |

## 12. Tests of the project (S-41, S-43, S-47 to S-51)

| Id | Who | Requirement |
| --- | --- | --- |
| CG-A0 | S, A | The test command comes from the settings, otherwise from knowledge (KN-27), and is then tried like one of the settings. Otherwise it is looked for before all the rest, and before the first step of a run alone or of a wave (S-181): one agent finds it, with the way to run one named test and the files where the names are read, says where it found it and which suites it leaves out; it leaves out without trying it a suite that may touch what others use (S-220); another judges it; the script tries it. Read three times at most, as any document. A result file that git does not ignore, or a command that holds a line break or a hidden character, is refused as a wrong form. A project without any test, or any that may be tried, or whose tests cannot be named without adding something to it: the work ends there, and says what to add. **A named test is seen only if the output says that this name passed; a count is not enough.** With several suites, all are run, one that is red stops none, and one name alone is looked for in each until one of them answers; in a partial pass, in every one, as another suite may have a red test of this name (CG-A9). In a pass of all the tests, a name that is red in one of them did not pass. One test of each suite that has one that may be named (FM-12) is tried before any work, and then, in every suite, a name that does not exist, whoever wrote the command: some runners answer "1 passed" (tried with the one of Node), and a check would be proved before the work is done. The command that prepares a copy, `prepare`, is found by the same agent and judged with them; it is tried each time that a copy is made, not before the work, and is shown wherever they are. Who gives the tests in the settings gives it there too: it is not looked for then, and without it a copy is used as git gives it. The copies serve to find who broke a test (CG-A9) and to measure (AG-28) |
| CG-A1 | S | **Partial**: the tests the change can break. **Complete**: all the tests, and all the criteria already met that are commands. **Clock**: duration of the launches of agents since the last complete pass that proved something (CG-AG), divided by the duration of that pass: a red one proves nothing of what is there, and is not kept (FM-55). It goes on from one wave to the next |
| CG-A2 | S | A task runs its own check (RN-42). A verification runs the checks of the run, the criteria it declares, those already met that the change can break, when they are commands (one declared long, RN-12, is left to the closing), and partial or complete (CG-A3) |
| CG-A3 | S | A complete pass is made: at a verification when the clock has reached 4, or what `share` makes of it; at a verification of a change of wide or unknown effect, when the origin is taken in without `related`, and at a closing, that of a run alone being its verification (RN-50), when it has reached 1; the next one, once somebody else has committed on the branch (CG-91); in the place of a partial one whose tests, run one by one, would last as long (S-210), but where there is `related`, whose time nobody knows before; before an action that cannot be undone, always, but where this work has made one on the same files already, at its start perhaps: that of an earlier work does not do; at the start, or as soon as the test command is accepted, when no duration is known: the last work of this folder leaves them to the next one (FM-55), which then tries only one test of each suite (CG-A0) before its first agent. If they do not show their name, nothing of what was left is believed. Otherwise partial, and the debt is shown: until the next complete pass, the pages and the last words of the work say that one is owed, how long it takes, and for how long the agents have worked since. At the closing of a wave, partial is the test of each criterion, run alone, by its name |
| CG-A4 | S | The result of a complete pass is kept with the state of the files; the journals, the pages and what stays on the machine are left out. Knowledge is not: a test may read it. The same state is never tested twice: a closing takes the last complete pass that the wave keeps, unless a file of that state has changed since. The second look of CG-A7 is meant |
| CG-A5 | S, V | Partial comes from the command `related`, which receives the files changed; otherwise from the planning, whose reviewer judges the list, plus the command `fast` if there is one. The list holds names, written as in the `see` of a check, that the script runs one by one: a name that neither the last complete pass, nor one since, nor a check knows, or that no command may be given (FM-12), is refused as a wrong form is. The same two say whether the effect of a change is wide or unknown; nothing said is unknown. A light run has no planning: `light-work` returns both, and the reader of the verification judges them. Refused there, the list is given again, whole, by the task more that settles it (RN-55). The script adds the tests of the checks, those written or changed, and those that failed in the last complete pass or since, but those of the list to repair (CG-A8). **Changed** is seen by the names that these passes gave: one that a changed file holds, before or after. **Written** is seen by the checks: a new test that no check names is run by `related` or by `fast`, or by the next complete pass |
| CG-A6 | S | Order: the tests that failed lately, those just written, then from the fastest to the slowest. If partial would last longer than the work of the run, its slowest tests are left to the next complete pass, and named (S-65); so is, apart, a test whose name no command may be given (FM-12): neither was looked for, so the reader and the page are told that it may be red, skipped or gone. The tests named by the checks of the run are always run. This order, and what is left, hold for the tests that the script runs by their names: `related` and `fast` come first, and are run whole. A partial pass where none of the tests looked for is seen (a file that the runner shows as a test is none, unless a check names it), nor any by `related` or `fast`, runs one that was green before: not seen either, it is refused, as nothing runs any more |
| CG-A7 | S | **What is red before the work is looked at twice:** at the first complete pass, each suite that has red tests, and one at least that passes, is run once more on the same files. A test red twice is **already red**; red once only, it is **unstable**. A suite where nothing passes, or more than a thousand such tests: all ends there, with the first names (S-183). An unstable test proves nothing: a check or a criterion that names one is refused as a wrong form is |
| CG-A8 | S | **The list of what was not green before the work,** already red or unstable, is made at the start, said at once by its first names, given to every agent, a hundred names at most, and whole on the final page. A test on it counts against no run. One already red is repaired only by a run that has a check naming it; repaired, it is said on the page, and counts like any other for the runs that follow. It is kept from one wave to the next (FM-55); a test found red on the commit where the wave began joins it later (CG-A9) |
| CG-A9 | S | A test red and not on the list is **newly red**: green at the start, or new. A name is counted: a second red test of the same name, in another suite or another file, is newly red. A command that breaks down, by an exit from 128, is not explained by red tests; what a file that does not load any more would have run is named to the reader (RN-51). It counts against the run under way, which repairs it (RN-55), without a second pass: a run that makes a test unstable has broken it too. It is so for a test unstable from before that was green by luck at the start: accepted, as the contrary would hide what a run breaks. **But when nobody has tested the files where the work began** (CG-A3), a newly red test is first run there, in a copy made ready, away from the project: red there too, it joins the list (CG-A8) and counts against no run, unless a pass has seen it green, that of the last work or one since: the copy may only lack something, so it counts against the run under way, and the page says so. Ready means that a test of each suite, green in the folder now and in the last work, passes in the copy; if not, the page says why, and the test counts against the run under way. Beyond ten names, or if one cannot be run alone, all the suites are run there once. **Once a run of the wave is done, the script finds which run broke it:** it runs the test on the commit before the run under way, in such a copy. Green there, it is broken by the run under way, and no other copy is made. Red there, it runs it on the commit where the wave began: red too, as above; green, a finished run is at fault, which leads to a run added (WV-66), a merge of the origin being repaired as in WV-48. If a copy cannot be made ready, the test counts against the run under way, whose diagnosis is told that a finished run may be at fault, and may name it from the commits, as a closing does. A run added looks for nobody: what it finds red is for it. With several repositories, a commit is here the set of their commits at that moment |
| CG-AB | S | When a complete pass finds an error that partial had missed, it is counted, by the names, in the journal, for the measures (CG-76), and on the final page. Found: broken by a finished run that had only partial ones, or, at a closing, by the runs done since the last complete pass. Nothing is deduced from it for the next runs (S-105) |
| CG-AD | S | The tests touched, removed, ignored or no longer run are listed for the validator, after a partial pass too (RN-51). A repair corrects the cause, in the code or in the test; it never weakens, ignores or removes a test, but it may remove one that this run added, whose proof another test keeps |
| CG-AE | S | A project whose tests cannot be named is refused (CG-A0). If a suite names its tests, but none of these names may be given to a command (FM-12), even when that is all the suites, the work goes on: its way to run one test is not tried, and the page names it |
| CG-AF | A | A run writes the tests of its own change, and adds them rationally: before writing one, it looks for one to extend, by a case or a parameter that the result file names apart, and the names already there stay (RN-11, CG-C2); it writes a new one only if none fits. Tests and lines may grow with what is added; the time of the test run does not grow out of measure; no number nor size is imposed on a project; the project's own rules on tests win (S-189). A test that only describes today's behaviour says so, and a later run may change it with its reason |
| CG-AG | S | **Tests that never end are stopped:** each command of tests after three times the last complete pass that proved something, its second look (CG-A7) included, and never before ten minutes; after two hours when there was none (S-183). All that it started is killed. The page names the command, and how long it was given. Before the work, all ends there, or the command goes back to the agent that found it (CG-A0); a complete pass after the change is refused like any other (RN-55); the test of a check that never ends answers no |
| CG-AH | S | The final page and the reader of the verification are given, in one line, how long all the tests took at the start and at the last good complete pass, on a wave the one it keeps, and how many names more or fewer the last says. For a run, the start is that of the run; on the page of a wave, that of the wave; after a change of the test command, its first pass. A first pass looked at twice (CG-A7) gives no time. No threshold, and never a question. The page also gives the list (CG-A8), the misses (CG-AB) and the debt (CG-A3). It names, in one line, the three tests that took longest in the last good complete pass, the one of "now", each with its duration as the result files give it: fewer if fewer have one, none if none has |
| CG-AI | S | Without any test, nothing is seen by the script: the work ends before it begins, and says what to add to the project (S-181) |

## 13. How it is tested

- A **false harness** returns prepared results: right, malformed, missing, late, with files changed outside the allowed ones. No token is spent (PR-18).
- For each table of states: every pair of a state and an event is either described or refused.
- A stop is made at each kind of moment (DR-12); the end result must be the same.
- One test per direction of the diagnosis, per change of the plan and per kind of question.
- A foreign change is made during a stop, during a launch, and just before a commit.
- With the real harnesses, on the machine of the operator only: one light run, one full run.

## 14. Identifiers no longer used

CG-AA (S-105); CG-C4, CG-AC (S-158, S-160). CG-69, CG-97, CG-B5 (S-185). CG-98 was only proposed, and is not used either. Before the acceptance (S-52), CG-07, CG-08, CG-19, CG-92 and CG-A0 to CG-AD changed meaning. Since then, CG-19, CG-A6 and CG-AH were made more precise by S-63, S-65 and S-66, and CG-AF by S-189.

## 15. Chosen here

Not settled before, open to correction:

- The state is a journal; the readable files are made from it and are not to be edited.
- Agents return JSON; how it reaches the script (a file, a tool) is left to the application.
- The table of needs (section 6).
- The identifiers carry four random characters, so that two machines never give the same one.
- One branch per run is [later]: it is useful mostly with pull requests.
- A run changes a single repository (CG-8E): the change of a contract between two repositories is cut into runs that each leave both working. Accepted (S-59).
- Knowledge and the folders of the waves of all the repositories are in the project (CG-8I).
- What authorises or loosens is typed in an interactive terminal (CG-67).
- The list of the set-up files of a harness belongs to its adapter (CG-24).
- A test is code written by an agent, and is run before any review: CG-1A limits the commands, not what a test does. The harness and the set-up of the project remain the protection. The same for the packages that a technical analysis tries: its copy is not a sandbox.
- The figures: 30 minutes of silence, 30 minutes between two tries of a harness unavailable, 10 seconds for the command that tells the human, 10 minutes and 2 hours for the tests (CG-AG).
- The figure of CG-53: two directions. To be corrected from the measures.
- A broken chain is refused as a wrong form is: once more, then the loop stops (CG-15). One rule in place of two: on the 15 results of the try, the script refused none.
- A need found on the way is a small committed file (CG-09).
- The journal stays on the machine: a wave cannot be resumed on another one.
