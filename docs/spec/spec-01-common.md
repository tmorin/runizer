---
id: SPEC-01
type: specification
status: draft
concern: What the wave, the run and knowledge share
---

# Common ground

What the wave, the run and knowledge all rely on: words, files, the exchange between a script and an agent, settings, profile, loop, escalation,
measures. It turns the settled decisions (S-nn, `docs/ana/ana-20261222-wave-in-detail.md`, section 1) into requirements. Section 13 lists what this document had to
choose by itself.

**Reading a requirement.** Each has an identifier, never reused, and one actor: **S** script, **A** agent, author, **V** agent, validator, **H** human.
A requirement of S is tested by running it. Of A and V only the exchange is tested, never the judgement.

## 1. Words

| Word | Meaning |
| --- | --- |
| Wave | from a need to an objective reached or not, through several runs |
| Run | one change, verified |
| Task | a part of the code of a run, with its own check |
| Step, phase | a part of a wave, a part of a run |
| Lane | runs, or tasks, that can be done at the same time |
| Launch | one execution of an agent or of a script |
| Harness | the program that runs an agent (Claude Code, OpenCode) |
| Adapter | the only part of Runizer that knows a given harness |
| Check | a question answered by yes or no, by a command or by reading |
| Finding | a defect seen by a validator |
| Round | one check or one review inside a loop |
| Escalation | a question to the human |
| Project, host | the repository where Runizer is launched; the machine it runs on |

## 2. Files

```
.runizer/
  settings.yaml                 written by the human only, committed
  metrics/<run>.jsonl           committed
  waves/<wave>/
    journal.jsonl               what happened, in order: the only source of the state
    wave.md                     the wave, readable, made by the script
    results/<launch>.json       accepted results of the agents
    runs/<run>/run.md           the run, readable, made by the script
    page.md                     the final page
  local/                        never committed: lock, copies of the project, inputs and raw outputs of launches
docs/knowledge/                 see the specification of knowledge
```

| Id | Who | Requirement |
| --- | --- | --- |
| CG-01 | S | The state of a wave, a run or a task is computed from the journal alone. No agent writes in the journal |
| CG-02 | S | `wave.md`, `run.md` and `page.md` are made from the journal and the accepted results. An edit by hand has no effect, and is reported |
| CG-03 | S | A line of the journal is written after the effect it reports. Each effect can be recognised if the line is missing, so that a resumed wave neither loses it nor does it twice |
| CG-04 | S | A last line cut by a crash is ignored, and the action it was reporting is looked for on disk |
| CG-05 | S | `.runizer/local/` is never committed. `.runizer/waves/` is committed only if `include_run_files` says so. Both are hidden from git by its local exclusion file, never by changing the `.gitignore` of the project |
| CG-06 | S | One wave, or one run alone, at a time for a project on a host. A lock names its process; the lock of a dead process is taken over |

## 3. Identifiers

| Thing | Form | Example |
| --- | --- | --- |
| Wave, run alone | date, short name, four random characters | `20261222-faster-login-7f3a` |
| Run of a wave | wave, then number | `20261222-faster-login-7f3a-r02` |
| Part of a split run | run, then letter | `...-r02a` |
| Criterion, check, task, finding | `C1`, `K1`, `T1`, `F1` inside its wave or run | `K3` |
| Launch | `L` and a number, never reset inside a wave | `L17` |

| Id | Who | Requirement |
| --- | --- | --- |
| CG-07 | S | Identifiers are given by the script, never by an agent, except the numbers inside a result, which the script checks to be unique |
| CG-08 | S | An identifier is never reused, even when what it names is given up |

## 4. The exchange with an agent

| Id | Who | Requirement |
| --- | --- | --- |
| CG-10 | S | Each launch receives: its role and its question; the inputs, as files; the criteria; the allowed answers; the files it may change; the rules in force and the index of knowledge; the attempt and the previous failure, if any; the place and the form of its result |
| CG-11 | S | A validator receives the result and the criteria, never the explanations of the author |
| CG-12 | A, V | It returns one result, in JSON, in the form given. Text meant for a human is Markdown inside it |
| CG-13 | S | The script checks: the form, the identifiers, the allowed values, and the files really changed. It believes nothing else that the agent says |
| CG-14 | S | A file changed outside the allowed ones is undone if the launch was to write no code; in the code of a run it is listed for the verification |
| CG-15 | S | No result, or a malformed one, is not a round. The launch is done once more with the list of errors. The second time at the same place, the loop stops with the cause `harness-failure` |
| CG-16 | S | A launch has a maximum duration. Beyond, the process and all those it started are stopped; this is an interruption (CG-46) |
| CG-17 | S | The adapter alone knows the command, the names of models and efforts, and the form of the events of its harness (PR-16) |
| CG-18 | S | Agents are launched with the set-up of the operator, as they are. Runizer neither copies nor bypasses the guardrails of the harness, and never reads, stores or writes in a log a credential (PR-17, S-20) |

**Result of an author:** the fields of the step or phase, plus `escalation` (none, or the question of section 8) and `choices` (what it chose where an
intention was missing).

**Result of a validator:** `verdict` (`pass` or `rework`), `findings`, and `missed_escalation`. A finding holds `id`, `criterion`, `place`, `severity` (`serious` or
`noted`), `text`, and `status` (`open` or `closed`) for those of earlier rounds.

| Id | Who | Requirement |
| --- | --- | --- |
| CG-19 | S | A verdict `pass` with a serious finding still open, or `rework` without one, is malformed |

## 5. Settings

The keys, their defaults and what goes together are in `docs/ana/ana-20261222-settings.md`, accepted as a whole (S-38).

| Id | Who | Requirement |
| --- | --- | --- |
| CG-20 | S | Without a file, or for an absent key, the default applies |
| CG-21 | S | An unknown key, an unknown value or a combination that makes no sense is refused before anything is written, naming the key and what is allowed |
| CG-22 | S | The launch may only choose the profile, the harness, the line at the end of commits and the label of the runner, or make a limit tighter |
| CG-23 | S | The settings are read once, at the start, and copied in the journal. A resumed wave keeps them |
| CG-24 | S | A run whose change touches `.runizer/settings.yaml` does not pass its verification. The change wished for is filed as a need |
| CG-25 | S | Settings different from the defaults are shown at the start |
| CG-26 | S | Without a known harness, the start is refused |

## 6. Profile and needs

A profile sets the loops and the ceiling of the models (S-23, S-27). The values are those of the wave document, section 3:

| | LOW (default) | MEDIUM | HIGH |
| --- | --- | --- | --- |
| Reviews of a document | 2 | 3 | 3 |
| Checks of a task | 2 | 3 | 3 |
| Returns from the verification to the code | 1 | 2 | 2 |
| Small / medium / large need | small / medium / medium | small / medium / large | small / large / large |
| Hard or sensitive work | medium, high effort | large, high effort | large, high effort |

**What each activity needs,** the same in every profile. These are starting values, to be corrected from the measures:

| Activity | Size | Effort | Raised when hard or sensitive |
| --- | --- | --- | --- |
| Steps 1 to 4 of the wave, author | large | high | no |
| Steps 1 to 4, review | large | high | no |
| Roadmap, author and review | large | high | no |
| Needs, design, planning, author | medium | high | yes |
| Needs, design, planning, review | medium | high | yes |
| Task, mechanical | small | high | does not apply |
| Task, other | medium | medium | yes |
| Reading of a hard or sensitive task | medium | high | yes |
| Verification of a run, reading | medium | high | yes |
| Light run, each call | medium | medium | does not apply |
| Diagnosis | large | high | no |
| Retrospective and closing, author and validator | medium | medium | no |

| Id | Who | Requirement |
| --- | --- | --- |
| CG-30 | S | The model and the effort of a launch come from the need, the profile and the attempt, never from an agent. Agents only name the kind of work: mechanical, hard, sensitive |
| CG-31 | S | A need above the ceiling is brought down to it, and noted in the measures |
| CG-32 | S | A new attempt goes one step up in effort, then in size, within the ceiling. It receives the failure, and repairs what exists |
| CG-33 | S | `models` of the settings replaces the model behind a size, after the ceiling. It never raises the size |

## 7. The loop

The same for a document (work, review, rework) and for a task (code, check, code).

| Id | Who | Requirement |
| --- | --- | --- |
| CG-40 | S | The loop counts the checks. It stops when one passes, when the maximum of the profile is reached, or when it no longer progresses |
| CG-41 | S | It no longer progresses when a round closes nothing, or when something that had passed fails again. For a command, what is followed is each check, or each failing test when the command names them; for a review, each serious finding |
| CG-42 | V | From the second round, the reviewer states for each earlier finding whether it is still open, then looks only at what changed |
| CG-43 | S | Only a serious finding causes a rework. The others are kept in the file |
| CG-44 | S | A return from the verification reopens the tasks concerned, for one attempt each. No other loop starts inside a loop |
| CG-45 | S | Nothing reworked goes on without being checked again |
| CG-46 | S | An interruption, or a check that could not run, is not a round. The second one at the same place stops the loop. A pause of quota is never counted |

**When the loop stops: a diagnosis.** A fresh agent receives the work, the criteria, all the rounds, and returns **one** cause and its subject:

| Cause | Answer | Allowed for |
| --- | --- | --- |
| `too-big` | split of the run | a run, before or during the code |
| `wrong-scope` | the scope of the run is corrected | a run |
| `wrong-approach` | back to the design, or to the solution for a wave | a run, a wave |
| `hard` | one profile up, and the loop starts again once | all, except in HIGH |
| `wrong-check` | the check is corrected and reviewed, never made weaker | a run |
| `disagreement` | this agent settles it against the criteria | all |
| `missing-intention` | Runizer chooses and marks it "not confirmed", or escalates if a wrong guess is costly (S-32) | all |
| `missing-access`, `wrong-objective` | block | all |

| Id | Who | Requirement |
| --- | --- | --- |
| CG-50 | S | The diagnosis is launched with an agent that is neither the author nor the validator |
| CG-51 | S | A cause not allowed there is a malformed result |
| CG-52 | S | A split or a change of scope is validated by one more agent. The other answers are not (S-33) |
| CG-53 | S | Each cause is answered once per run, and once per wave for the steps of the wave. The second time, or when no answer is left, it is a block |
| CG-54 | S | After an answer, the count of the loop starts again |

## 8. Block and escalation

**Causes of a block,** a closed list: `missing-access`, `wrong-objective`, `same-cause-twice`, `no-answer-left`, `conflict`, `harness-failure`, `limit-reached`,
`not-understood`, `costly-choice`.

A block holds its cause and its **subject**: the check, the task, the file, the access or the criterion concerned. Two blocks are the same when both are equal.

**A question** holds: what is asked, in one sentence; why Runizer cannot decide; two to four options, each with what follows and **where the work goes on**;
the recommendation; what waits for the answer; what goes on meanwhile.

| Id | Who | Requirement |
| --- | --- | --- |
| CG-60 | S | An escalation happens only in the cases of the wave document, section 4. No setting lifts one |
| CG-61 | V | An escalation asked by an author is confirmed by a validator before it is sent. One that comes from a script or from the diagnosis is sent directly |
| CG-62 | S | The question is sent at once; what does not depend on it goes on (S-12) |
| CG-63 | S | Runizer never answers in the place of the human. Without an answer it waits, without a maximum |
| CG-64 | S | The answer of the human is recorded as given, with its date |
| CG-65 | S | A yes for what cannot be undone names one action and one target, and covers one execution. If the action changed, failed or was interrupted, it is asked again |
| CG-66 | S | A choice marked "not confirmed" is told at once to the human, and listed on the final page |

## 9. Measures

What is recorded is in `docs/ana/ana-20261222-metrics.md`, section 2 (S-28, S-34).

| Id | Who | Requirement |
| --- | --- | --- |
| CG-70 | S | Each launch writes a line, even when it fails or is stopped; the events of the harness are read as they come, and what was seen is kept as "partial" |
| CG-71 | S | Each check or review writes a verdict line naming the launch judged; each change of state writes a line |
| CG-72 | S | A figure the harness does not give is "unknown", never zero |
| CG-73 | S | No prompt, answer, code, name of user or name of machine is written in the measures |
| CG-74 | S | The measures stop nothing, unless a limit was given |
| CG-75 | S | When a limit was given, it is compared before each launch. Reached, it is a block `limit-reached`. A launch already moving may go beyond, and the page says by how much. Unknown figures are shown with the comparison |

## 10. Git

| Id | Who | Requirement |
| --- | --- | --- |
| CG-80 | S | Only the script commits, changes branch, pushes or opens a pull request. The files of a commit are those it computed, never "everything" |
| CG-81 | S | It never merges a pull request, rewrites a commit already made, or forces a push |
| CG-82 | S | A push or a pull request needs an explicit setting |
| CG-83 | S | At the start, changes not committed in the project stop the launch, with their list, unless the project works without commits: they are then left alone and named in the page |

## 11. Interruption, quota

| Id | Who | Requirement |
| --- | --- | --- |
| CG-90 | S | After any stop, the same command goes on from the journal. A launch without an accepted result is done again, from the state of the files before it |
| CG-91 | S | When the quota is used up, no new launch starts. Runizer goes on by itself at the time given by the harness, or at the next command if it was stopped. The human is told, and nothing is asked |
| CG-92 | S | If a human changed files during a wave, a verdict tied to the earlier state is void, and the verification is done again. Those files are never undone |

## 12. How it is tested

- A **false harness** returns prepared results: right, malformed, missing, late, with files changed outside the allowed ones. No token is spent (PR-18).
- For each table of states: every pair of a state and an event is either described or refused.
- A stop is made before and after each line of the journal; the end result must be the same.
- One test per cause of the diagnosis and per cause of block.
- With the real harnesses, on the machine of the operator only: one light run, one full run.

## 13. Chosen here

Not settled before, open to correction:

- The state is a journal; the readable files are made from it and are not to be edited.
- Agents return JSON; how it reaches the script (a file, a tool) is left to the application.
- The table of needs (section 6).
- The start is refused when the project has changes not committed (CG-83).
- The identifiers carry four random characters, so that two machines never give the same one.
