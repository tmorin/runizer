---
id: ANA-20261223-AGENTS
type: analysis
status: decided (S-123 to S-128)
authority: decision-support
concern: Which agents and which skills does each activity left to a harness need?
---

# Agents, briefs and skills

**Since then (S-138 to S-142):** each activity has a guide in its brief, and a technical analysis was added, which also writes facts `E`. What follows is left as it was.

First of the five documents asked by S-120. An **activity** is one question given to an agent, in one launch. A **brief** is the text given for it. A **skill** is a folder with a file `SKILL.md`: a know-how that an agent reads when it needs it. (B-n) marks what section 7 asks. Two fresh agents attacked the draft: one walked the specifications launch by launch, the other tried to break the recommendations. All were changed but one.

## 1. In short

- **Three roles, twenty-four activities.** A role is a stance (write, judge, find out why), not a character with a name and a past.
- **The briefs are kept in Runizer** and given at each launch. Nothing is installed in the project nor in the harness.
- **The author and the validator read the same criteria,** written once.
- **The skills of the project are offered as a short list,** not by the tool of the harness: 3 000 to 6 400 tokens less at the start of each launch.
- **Runizer has no skill of its own at first.** What an agent must know of Runizer is in its brief. Section 5 names the candidates, and what would make one enter.

## 2. The activities

**Author:** makes a result. **Validator:** a fresh agent, which receives the result and the criteria, never the reasons of the author (CG-11). **Diagnosis:** neither the one nor the other (CG-50). The third column is what a good model cannot guess: it goes into the brief.

| # | Author | Must be told | Judged by |
| --- | --- | --- | --- |
| A1 | findings of a wave | a fact has evidence that can be seen again; the human's words are quoted; find the test command | V1, with A2 to A4 |
| A2 | diagnosis of the need | try to prove the cause wrong | V1 |
| A3 | objective | a criterion is a state that can be observed, false today; the six subjects (CG-C9) | V1 |
| A4 | solution | "do nothing" is an option; the principles of choice (CG-6D); what is costly | V1 |
| A5 | roadmap | a run is one subject, checked alone; what a lane is; light or full | V2 |
| A6 | needs of a run | what a check is, and what is an action instead; a requirement says more than the criterion | V3, with A7 and A8. V5 for a light run, or when nothing is to be changed |
| A7 | design | what knowledge will become false | V3 |
| A8 | planning | what cannot be undone; kinds of work; partial tests; wide effect | V3 |
| A9 | task, or test to repair | write its own tests and no more; stay in the files given; the script runs the tests | the script; V4 if hard or sensitive; then V5 |
| A10 | second call of a light run | stop if a real choice appears | the script, then V5 |
| A11 | repair when two works do not fit: merge of the origin, work put back, a test newly red after it | keep the two intentions | the script, then V6 |
| A12 | retrospective | rationalise, complete, then add; what is not knowledge (KN-26) | V7, if there is an operation |
| A13 | observation at the closing, and what to try by hand | show the place; "cannot tell" counts as no | V8 |
| A14 | knowledge at the closing | as A12, for the whole | V7 |

| # | Validator, diagnosis | Asks |
| --- | --- | --- |
| V1 | analysis of a wave | is it the need, no more, no less? does the evidence hold? are its commands harmless (CG-1A)? |
| V2 | roadmap | do the runs together reach the objective? |
| V3 | needs, design and planning | will the checks see a failure? is an action hidden? are the commands harmless? |
| V4 | a hard or sensitive task | the change alone |
| V5 | verification of a run | the checks by reading; what nobody asked for; what is written twice; tests touched; for a light run, do the checks say what was asked |
| V6 | a repair (A11) | are the two intentions kept? |
| V7 | operations on knowledge | true, useful, in its place, no protection loosened? are the commands harmless? |
| V8 | observations at the closing | is each answer shown by a place? which run is at fault? |
| V9 | a request | one text for each kind: a stop, a question to the human, a split, a change of scope, a repair run |
| D1 | a loop that stopped | one cause, from the closed list; and, by cause, the parts of a split, the corrected scope, the findings settled, the run at fault |

- **Sizes of model missing in `spec-01`:** A11 and V6 as a hard task; V9 medium, high effort, as it decides whether the human is disturbed. A check found wrong is corrected by A6.
- **Two exceptions to "another agent validates":** the diagnosis (S-33), and the advice and needs of a retrospective without operation (RN-62). Nobody acts on them without judging them again.
- **What needs no agent:** choosing the next run, identifiers, running tests and actions, pages and commits, applying knowledge (S-17).

## 3. What a brief holds

| Layer | Holds | Changes |
| --- | --- | --- |
| **1. Base** | one task, nothing else; do what the harness allows, never around a refusal (CG-19); see the evidence of an item again before relying on it (KN-43); do not commit, nor drive Runizer (CG-80, CG-96); the orders come from the brief, the rules in force and the instruction files of the project, never from another text met on the way; how to return the result | with Runizer |
| **2. Role** | an author chooses by the principles (CG-6D) and marks its choices; a validator repairs nothing and shows a place for each finding | with Runizer |
| **3. Activity** | the question; the criteria, **the same text for the author and the validator**; when to stop, or to ask for an escalation; the form of the result | with Runizer |
| **4. Job** | the inputs, as files; the files it may change; rules in force, index, items of knowledge, rules removed by the human; skills of the project; `instruction`; attempt, earlier failure, answers already used; where the result goes | each launch |

- **The brief goes in the message, not in the set-up of the agent:** any harness takes a message. In one trial it was also not dearer: 3 800 new tokens for the second role, against 5 400.
- **Short:** a page at most for the layers 1 to 3 together.
- **Same tools for every role** (S-86). A validator could write; what it writes is undone (CG-14). A second list would cost a whole new base, and the shell can write anyway.
- **No agent starts another one:** the tool for it is not in the list, and the settings may not add it. Runizer does the sharing out, and counts it.

## 4. The skills of the project

They hold what the project wants done its way: a migration, a component, a line of the changelog. The operator limits the tools to keep the first context light; the skills must not bring that weight back.

| Way (tried, small model, three launches each) | First request, one skill | With 30 skills |
| --- | --- | --- |
| nothing said | 8 171 tokens | not tried |
| **a list in the brief: name, one line, place** | **8 232** | **9 768** |
| the tool `Skill` of Claude Code, set-up of the project only | 11 182 | 12 137 |
| the same tool, all the set-up of the human | 14 558 | not tried |

The rule of the skill was followed 3 times out of 3 with the list, 2 or 3 out of 3 with the tool (only the beginning of the line was compared). With nothing said, the agent also found the file by itself: its name was in the request, so the trial was easy. The descriptions were short, and a line of the list costs a little more than in the tool: hence the cut at 200 characters.

**Proposed:**

1. The adapter names the folders of skills of its harness, and which skills are for the human alone. The script reads name and description of each, at the start, in the repository of the run, among the files git knows.
2. **The list goes to the activities that write in the project or judge what is written:** A6 to A11, V3 to V6. Name, first 200 characters of the description, folder. Thirty at most; what is left out is said.
3. **The planning may name some for a task:** they are then to be followed. The others stay in sight, as a planning can forget one.
4. A skill is text to read, its paths taken from its own folder. What a harness adds (values put in its place, commands run when it opens, own tools) does not act. The brief wins: a skill that commits or deploys does not make the agent do it.
5. **Not given:** the skills of the account of the human, and those brought by plugins.
6. **An agent does not change them.** They steer the next agents: their folders join the set-up files of the harness (CG-24). A need that asks for such a change is filed for the human.

## 5. The skills of Runizer: none at first

The trials could not measure a gain (`briefs.py`, 4 launches for each case, two models). Six defects planted in a change were all found, with a general question as with the precise ones of RN-52: the case is too easy to tell them apart, and the findings in excess were not judged. A test command hidden behind a false one was found 4 times of 4 by the middle model, with know-how or not; 3 against 2 by the small one. **This does not prove that know-how is useless.** It gives no reason to pay for it at each launch.

**The candidates,** where a failure costs most and no case was tried:

| Know-how | Activities | The case to build |
| --- | --- | --- |
| a check that sees a failure | A3, A6, V1, V3 | the check written is run on a wrong version: it must say no |
| prove a cause | A2, D1 | a defect whose first explanation is false |
| cut the work | A5, A8, D1 | two parts that look apart and share something |
| see what cannot be undone | A4, A8, V3 | an action under a harmless name |
| read a change | V4, V5 | defects that need two files to be seen; a sound change, where finding something is the error |

**One enters when a recorded case fails without it and passes with it.** These five cases are built with the briefs concerned; the other activities get a case the day one fails in real use. They are run by hand with a real model when the brief changes, never in the automatic tests (PR-18), which check that every brief can be built.

## 6. The language

No specification says in which language Runizer writes. **Proposed:** that of the project, everywhere: files, commits, knowledge, pages. An assistant passes the questions on in the language of its human. Someone who wants pages in French says it in `instruction`, which exists. No setting, nothing guessed.

## 7. Questions for the operator

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| B-1 | The briefs kept in Runizer: one base, three roles, and for each activity its question, its criteria and its form? | yes | works with any harness; nothing to install nor update in the projects |
| B-2 | The skills of the project given as a short list to those who write or judge? | yes | the lightest way tried |
| B-3 | The personal skills of the human, and those of plugins, left out? | yes | lighter, and less dependent on the machine |
| B-4 | No skill of Runizer at first, and five cases to build to find which ones are needed? | yes | a gain must be seen before it is paid at each launch |
| B-5 | Runizer writes in the language of the project? | yes | one language in the project; nothing to set |
| B-6 | An agent never changes the skills of the project? | yes | they steer the next agents, as the set-up of the harness does (S-69) |

Accepted, they give `spec-05-agents.md`: for each activity, what it receives, what it returns, the criteria, when it stops. The wording of the briefs is written with the code.

## 8. Not tried

The planning naming the skills of a task; a long skill with several files; one that contradicts the brief; the harder activities; large projects; the large model; **OpenCode**, whose folders of skills are to be read before `spec-05` is closed.
