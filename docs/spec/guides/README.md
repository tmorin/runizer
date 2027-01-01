---
id: SPEC-10
type: specification
status: accepted
concern: What each activity left to an agent produces, how it is produced, and how it is verified
---

# Guides of the activities

`spec-05-agents.md` lists the questions asked of agents. Here is, for each, **what a good answer looks like, how to make it, and how to judge it.** These are the texts that the agents receive.

| Part | Said once for all, below | Said in the guide of the activity |
| --- | --- | --- |
| **Words, principles** | section 2 | |
| **Template** | | the product, filled in with one example |
| **Produce** | section 3 | the method, the traps |
| **Verify** | section 4 | the questions, and what is serious |

| Id | Who | Requirement |
| --- | --- | --- |
| GD-01 | S | The author receives sections 2 and 3, then the whole guide: it knows on what it will be judged. The validator receives sections 2 and 4, then the question and "Verify" of the guide: neither "Produce", so that it judges the result and not the way (CG-11), nor the template, so that it does not look for missing headings (the script does). Guides 11 and 15, made for a validator, are given whole. `review-analysis` receives guides 01 to 03 and 05, `review-plan` 07 to 09 (and 01, 02 for a run alone), `verification` 10 and 11 (and 07; 01, 02 for a run alone). Section 5 goes with guide 03, and with guide 07 for a run alone, to the author and to the validator |
| GD-02 | S | The guides say how to do well. What is compulsory stays in `spec-01` to `spec-08`, whose ids are cited: if they differ, the specification wins. The ids are taken out of the text given to an agent |
| GD-03 | S | A guide holds on one page: 60 lines at most. It names no harness, no language and no tool of a project, but guide 00 in its example |
| GD-04 | A | Before returning, reads its result once against "Verify", and corrects it. This is not a verdict: the script and the validator judge |

## 1. The guides

The number follows the order in which a wave meets them.

**The wave, steps 1 to 5**

| Guide | Author | Validator | Product |
| --- | --- | --- | --- |
| [00 test command](00-test-command.md) | `test-command` | `review-test-command` | how the tests are run, before all the rest |
| [01 findings](01-findings.md) | `findings` | `review-analysis` | the demands and the facts |
| [02 cause](02-cause.md) | `cause` | `review-analysis` | why it is so |
| [03 objective](03-objective.md) | `objective` | `review-analysis` | the state wanted, and how it is seen |
| [04 technical analysis](04-tech-analysis.md), if asked | `tech-analysis` | `review-tech-analysis` | what the facts and the measures say, to choose |
| [05 solution](05-solution.md) | `solution` | `review-analysis` | the options and the choice |
| [06 roadmap](06-roadmap.md) | `roadmap` | `review-roadmap` | the runs and their order |

**Each run** (guide 04 again before the design, if asked)

| Guide | Author | Validator | Product |
| --- | --- | --- | --- |
| [07 needs](07-needs.md) | `needs` | `review-plan` | what one run must make true |
| [08 design](08-design.md) | `design` | `review-plan` | how |
| [09 planning](09-planning.md) | `planning` | `review-plan` | the tasks |
| [10 task](10-task.md) | `task`, `light-work` | `read-task`, `verification` | the change and its tests |
| [11 verification](11-verification.md) | | `verification` | an answer for each check |
| [12 knowledge](12-knowledge.md) | `retrospective`, `knowledge` | `review-knowledge` | what the project keeps |

**The closing of the wave**

| Guide | Author | Validator | Product |
| --- | --- | --- | --- |
| [13 observation](13-observation.md) | `observation` | `review-observation` | what is true at the end |

Then the knowledge of the whole, with guide 12.

**At any time, when needed**

| Guide | Author | Validator | Product |
| --- | --- | --- | --- |
| [14 diagnosis](14-diagnosis.md) | `diagnosis` | (CG-52) | where the work goes now |
| [15 request](15-request.md) | | `review-request` | is this request right? |
| [16 repair](16-repair.md) | `repair` | `review-repair` | two works that fit again |

**What a human reads is made by the script** from these products (CG-02), without an agent: the wave (`wave.md`), the run (`needs.md`, `design.md`, `plan.md`, `result.md`), the needs filed, the index of knowledge.

## 2. Words and principles: for all

**Statements** have a letter and a number, and say in `from` where they come from: **N** demand, **E** fact, **U** cause, **C** criterion, **X** exclusion, **O** option, **D** choice, **r** run, **FR** and **NFR** requirements, **K** check, **T** task, **I** action (what cannot be undone), **F** finding. A new one takes the number after the highest that you have received, or 1. An *item* is a piece of the knowledge of the project; a *round*, one more try after a refusal.

**A choice** follows five principles, in this order; the first that one option passes and the other fails decides: 1. what the human said: no choice goes against a sentence of the need, and one that does is always a serious defect; 2. what the project already does, unless this habit causes a defect; 3. what can be undone; 4. what a test can prove; 5. the simplest. A new dependency is accepted only when own code would be riskier or more to maintain (security, dates, formats). A choice that the human did not make is "not confirmed". When two sentences of the need seem to disagree, keep the reading that makes both true; if there is none, hand back.

**A run is light** only if: no contract, no format of data, nothing sensitive, nothing that cannot be undone, only checks that are tests or readings, five files at most, one obvious way.

## 3. Produce: the same for all

1. The guide shows the product **as a human will read it;** you return the same parts in the JSON asked: a line that begins with a name (`N1`, `K2`) is a statement, the rest goes in the fields. A part with nothing in it says "none"; what is unknown is written as unknown.
2. **Separate what is, what will be, and what you suppose.** A fact has its place: a file and its words, a command and its output, the words of the human. What you remember of a library or a tool is supposed, until you see it.
3. **One idea per statement,** that can be found true or false. "When a customer has no invoice, the file holds the titles only", not "handle empty cases properly".
4. **Say each thing once,** and nothing for a need that nobody stated. What you find on the way goes in `other_needs`, not in the work.
5. **When you cannot, say so early,** and hand back with the reason.

## 4. Verify: the same for all

**Your question: if the next step trusts this result, will it do the wrong thing?**

1. **See for yourself.** Open the files, look for the words quoted, run the commands quoted that you judge harmless (point 5), on the project as it is. A result that reads well may be false.
2. Then the questions of the guide, and these: does it agree with what it cites in `from`, and with the project **far from the place named** (other callers, rules, documents)? Do two parts disagree? Does the principle named decide a choice, or an earlier one? What is left out? Would less do the same? What **will** be is not false because it does not exist yet.
3. **A finding says** the place, what is wrong, what goes wrong if it stays, what would make it right. Without a consequence, there is no finding.
4. **`serious`:** the next step would do the wrong thing, or a criterion is not met. All the rest is `noted`. A preference is nothing. Zero findings is a valid answer; ten at most, the worst first.
5. **For each command** written in the result: can it be repeated without harm, and does it write nothing outside the project? Name those that pass, in `harmless`. The script runs no other.
6. **On a second reading,** first say of each earlier finding whether it is closed; then read what changed.

## 5. Around the change: for the objective, and for a run alone

What nobody asks for, and would be missed. **Follow the change outward:**

1. **Who or what else meets it?** Other users and other programs, the machines that build, publish and run it, those who maintain it. What could each of them lose?
2. **What does it bring in, or send out?** Code of others, data, rights, network, time, money. On what terms?
3. **Which rules and limits does the project already hold,** in its texts or by its tools?

**Only then,** as a reminder that is not complete: speed and cost; security and private data; reliability and harm to people; ease of use and access for all; compatibility; maintenance; running it in production; law and licences. Nobody answers it word by word.

**The author** writes what was found, and nothing else: a requirement or a criterion when something would go wrong without it, the smallest that avoids it, from a choice "not confirmed" if nobody asked; the fact that shows that nothing has to be done; or an exclusion. There is always one thing at least: what you looked at most closely, with the fact that shows that nothing has to be done.

**The validator** answers the three questions from the need and the project **before** reading what the author found, then compares. Serious: a thing is missing that would surprise the human; a fact does not show what it is said to show; a requirement is there without anything that would go wrong.
