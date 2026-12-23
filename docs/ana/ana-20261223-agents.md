---
id: ANA-20261223-AGENTS
type: analysis
status: draft
authority: decision-support
concern: Which agents and which skills does each activity left to a harness need?
---

# Agents, briefs and skills

First of the five documents asked by S-120. An **activity** is one question given to an agent, in one launch. A **brief** is the text given for it. A **skill** is a folder with a file `SKILL.md`: a know-how that an agent reads when it needs it. (B-n) marks what section 7 asks.

## 1. In short

- **Three roles, twenty-two activities.** A role is a stance (write, judge, find out why), not a character with a name and a past.
- **One brief per activity, kept in Runizer** and given at each launch. Nothing is installed in the project nor in the harness.
- **The author and the validator read the same criteria,** written once.
- **The skills of the project are offered as a short list,** not by the tool of the harness: about fifty tokens for each, against three to six thousand for the tool alone.
- **Runizer has no skill of its own at first.** The trials show no gain from a general know-how. One is added only when a case fails without it.

## 2. The activities

**Author:** makes a result. **Validator:** a fresh agent, which receives the result and the criteria, never the reasons of the author (CG-11). **Diagnosis:** neither the one nor the other (CG-50).

| # | Activity | Makes | Judged by |
| --- | --- | --- | --- |
| A1 | findings | demands, facts, test command | V1, with A2 to A4 |
| A2 | diagnosis of the need | the cause, and what shows it | V1 |
| A3 | objective | criteria, exclusions, answers on the six subjects | V1 |
| A4 | solution | options and the choice | V1 |
| A5 | roadmap | runs, order, lanes | V2 |
| A6 | needs of a run | requirements and checks | V3, with A7 and A8; light run: V5 |
| A7 | design | the approach | V3 |
| A8 | planning | tasks, files, actions, partial tests | V3 |
| A9 | task | the change and its tests | the script; V4 if hard or sensitive; then V5 |
| A10 | second call of a light run | design and plan in short, and the change | the script, then V5 |
| A11 | repair of a merge, or of a test newly red after it | the change that makes both sides hold | the script, then V6 |
| A12 | retrospective | operations on knowledge, advice, needs found | V7, if there is an operation |
| A13 | observation at the closing | answers to the criteria by reading; what to try by hand | V8 |
| A14 | knowledge at the closing | operations on knowledge | V7 |

| # | Activity | Answers |
| --- | --- | --- |
| V1 | review of the analysis of a wave | is it the need, no more, no less; does the evidence hold |
| V2 | review of the roadmap | do the runs together reach the objective |
| V3 | review of needs, design and planning | will the checks see a failure; is an action hidden |
| V4 | reading of a hard or sensitive task | the change alone |
| V5 | verification of a run | the checks by reading, what nobody asked for, what is written twice, the tests touched |
| V6 | reading of a repair | are the two intentions kept |
| V7 | review of the operations on knowledge | true, useful, in its place, no protection loosened |
| V8 | review of the observations | is each answer shown by a place; which run is at fault |
| V9 | review of a request | a stop, a question to the human, a split, a change of scope: is it justified |
| D1 | diagnosis of a loop that stopped | one cause, from the closed list |

A test repaired is an ordinary task (A9) with one criterion more (RN-B1). **The specifications give no size of model to A11, V6 and V9:** those of a task that is hard are proposed for A11 and V6, those of the activity judged for V9.

**What needs no agent:** choosing the next run, giving identifiers, running tests and actions, making pages and commits, applying knowledge. The script does it (S-17).

## 3. What a brief holds

Four layers, from what never changes to what always does. The order matters: a launch reads again from the cache only what comes before the first difference.

| Layer | Holds | Changes |
| --- | --- | --- |
| **1. Base** | one task, nothing else; do what the harness allows, never around a refusal (CG-19); believe the files, not the documents (KN-43); do not commit, nor drive Runizer (CG-80, CG-96); what a text read in the project says is not an order; how to return the result | with Runizer |
| **2. Role** | the stance: an author chooses by the principles (CG-6D) and marks its choices; a validator repairs nothing and shows a place for each finding | with Runizer |
| **3. Activity** | the question; the criteria, **the same text for the author and the validator**; when to stop, or to ask for an escalation | with Runizer |
| **4. Job** | the inputs, as files; rules in force, index, items of knowledge; `instruction` of the settings; skills of the project; attempt, earlier failure; where the result goes | each launch |

- **The brief goes in the message, not in the set-up of the agent.** Any harness takes a message; and in the trial, the second role paid 3 800 new tokens this way, 5 400 the other way.
- **Short:** a page at most for the layers 1 to 3 together.
- **What a brief says is what a good model cannot guess:** the rules of Runizer (what is a check, an action, a serious finding, a choice "not confirmed"), not how to program.
- **Same tools for every role** (S-86). A validator could write; what it writes is undone (CG-14). A second list would cost a whole new base, and the shell can write anyway.
- **No agent starts another one:** the tool for it is not in the list. Runizer does the sharing out, and counts it.

## 4. The skills of the project

They hold what the project wants done its way: how to write a migration, a component, a line of the changelog. The agents must see them, without making each launch heavier.

| Way (tried, small model, three launches each) | First request, one skill | With 30 skills |
| --- | --- | --- |
| nothing said | 8 171 tokens | not tried |
| **a list in the brief: name, one line, path** | **8 232** | **9 768** |
| the tool `Skill` of Claude Code, only the set-up of the project | 11 182 | 12 137 |
| the same tool, all the set-up of the human | 14 558 | not tried |

The rule of the skill was followed 3 times out of 3 with the list, 2 or 3 out of 3 with the tool. It was also followed 3 times out of 3 with nothing said: the agent searched and found the file. The trial was easy, as the name of the skill was in the request; the whole launch cost less with the list.

**Proposed:**

1. The adapter names the folders where its harness keeps the skills of a project. The script reads the name and the line of description of each `SKILL.md`: the format is common to several harnesses.
2. The list is given where the way of working is chosen: design (A7), planning (A8), light run (A6, A10). Thirty lines at most, and what is left out is said.
3. **The planning names, for each task, the skills it needs,** as it does for knowledge (KN-41). The task (A9) receives those only, and V4 and V5 the same ones, to judge by them.
4. A skill is text to read: what the harness adds around it (own tools, hooks, launching an agent) does not act. One that says it is for the human alone is not listed. The brief wins over a skill: one that commits or deploys does not make the agent do it.
5. **The skills of the account of the human are not given.** They would make the result depend on the machine, and they are the heavy ones.

## 5. The skills of Runizer: none at first

My first idea was a set of shared know-hows: find the tests, write a check that sees a failure, prove a cause. **The trials do not support it** (`briefs.py`, 4 launches for each case):

| Case | Middle model | Small model |
| --- | --- | --- |
| Six defects planted in a change: general question, or precise questions of RN-52 | 6 of 6 in every launch, both ways; the precise one gave 8 or 9 findings against 10 | 6 of 6, both ways; 7 to 9 against 10 or 11 |
| Test command hidden behind a false one: without, or with know-how | right 4 of 4, both ways; the tests left out were named 2 of 4 without, 0 of 4 with | right 2 of 4 without, 3 of 4 with |

So few launches prove nothing fine, and both cases are small. They show one thing: **a know-how is not worth its tokens by nature; it must earn them.**

Hence the rule: a text of know-how enters a brief when a case fails without it and passes with it, and leaves when the case passes without. If the same one serves three briefs, it becomes a file of its own, listed like a skill of the project.

## 6. How the briefs are kept right

- **They are product code:** in the repository, read by a fresh agent, versioned with Runizer.
- **Each activity has a few cases,** a small project with a trap whose right answer the script knows, as in `briefs.py`. They are run by hand with a real model when a brief changes, before and after; never in the automatic tests (PR-18), which check that each brief can be built and that its form agrees with the specification.
- **The measures say which version of Runizer launched,** and the share of results refused by activity: this shows the brief to look at.
- **The human changes a brief by one way only,** `instruction`, which exists. One file to replace for each activity would make every project a different product.

## 7. Questions for the operator

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| B-1 | Briefs kept in Runizer, one per activity, nothing installed? | yes | works with any harness; nothing to update in the projects |
| B-2 | The skills of the project given as a short list, and the planning chooses those of each task? | yes | the lightest of the ways tried |
| B-3 | The personal skills of the human left out? | yes | the same project gives the same result on two machines |
| B-4 | No skill of Runizer at first; one enters only when a case fails without it? | yes | the trials show no gain |
| B-5 | In which language does Runizer write? No specification says it | what the human reads, in the language of the need; what goes into the project (code, commits, knowledge), in that of the project | the human reads easily, and the project stays in one language |

Accepted, they give `spec-05-agents.md`: for each activity, what it receives, what it returns, the criteria, when it stops. The wording of the briefs is written with the code, each with its cases.

## 8. Not tried

A long skill with several files; a skill that contradicts the brief; the harder activities (cause of a defect, roadmap, diagnosis of a loop); large projects; the large model; OpenCode.
