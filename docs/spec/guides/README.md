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
| **Template** | section 2 | the product, filled in with one example |
| **Produce** | section 3 | the method, the traps |
| **Verify** | section 4 | the questions, and what is serious |

| Id | Who | Requirement |
| --- | --- | --- |
| GD-01 | S | The author receives sections 2 and 3, then the whole guide: it knows on what it will be judged. The validator receives sections 2 and 4, then the guide without "Produce", so that it judges the result and not the way (CG-11). `review-analysis` receives guides 01 to 03 and 05, `review-plan` 07 to 09 (and 01, 02 for a run alone), `verification` 10 and 11 (and 01, 02, 07 for a light run, or one that comes straight from its needs) |
| GD-02 | S | The guides say how to do well. What is compulsory stays in `spec-01` to `spec-08`, whose ids are cited: if they differ, the specification wins. The ids are taken out of the text given to an agent |
| GD-03 | S | A guide holds on one page: 60 lines at most. It names no harness, no language and no tool of a project |
| GD-04 | A | Before returning, reads its result once against "Verify", and corrects it. This is not a verdict: the script and the validator judge |

## 1. The guides

The number follows the order in which a wave meets them.

**The wave, steps 1 to 5**

| Guide | Author | Validator | Product |
| --- | --- | --- | --- |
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
| [14 diagnosis](14-diagnosis.md) | `diagnosis` | (CG-52) | why it does not advance |
| [15 request](15-request.md) | | `review-request` | is this request right? |
| [16 repair](16-repair.md) | `repair` | `review-repair` | two works that fit again |

**What a human reads is made by the script** from these products (CG-02), without an agent: the wave (`wave.md`), the run (`run.md`), where it is (`status.md`), the final page, the needs filed, the index of knowledge.

## 2. Template: the same for all

- The guides show the product **as a human will read it**. The agent returns the same parts in the JSON of `spec-06-formats.md`, section 8: a line that begins with a name (`N1`, `K2`) is a statement, the rest goes in the fields.
- **Every part is there.** A part with nothing in it says "none": the reader sees that it was looked at.
- **What is unknown is written as unknown.** Never a guess in the place of a fact, never "to be defined" in the place of a choice: choose by the principles (CG-6D), or ask.
- **The five principles,** in this order, decide every choice (CG-6D). The first that one option passes and the other fails decides: 1. what the human said; 2. what the project already does, unless this habit causes a defect; 3. what can be undone; 4. what a test can prove; 5. the simplest, with nothing for a need nobody stated.
- The sizes given are those of an ordinary case. Beyond, first ask what can be taken out.

## 3. Produce: the same for all

1. **Read before you write:** what you were given, then what the project already does near the subject. What exists is reused, not written again.
2. **Write for the one who uses your result,** named at the top of the guide: what they need to do the next step without asking you, and nothing more.
3. **Separate what is, what will be, and what you suppose.** A fact has its place: a file and its words, a command and its output, the words of the human. What you remember of a library or a tool is supposed, until you see it in its source, its documentation or a trial.
4. **One idea per statement,** in one short sentence that can be found true or false. "When a customer has no invoice, the file holds the titles only", not "handle empty cases properly".
5. **No word that nobody can check:** fast, simple, robust, clean, secure, user-friendly, "if needed", "etc.". Give the figure, the case, or the list.
6. **Name things by their real name:** path, function, command, column. Look that they exist.
7. **Say each thing once.** Cite by its name what is said before you; do not write it again.
8. **Nothing for a need that nobody stated.** No option "for later", no layer "just in case". What you find on the way goes in `other_needs`, not in the work.
9. **When you choose,** name the principle, and what you set aside.
10. **When you cannot, say so early.** A result handed back with its reason is worth more than one that pretends.

## 4. Verify: the same for all

**Your question: if the next step trusts this result, will it do the wrong thing?**

1. **See for yourself.** Open the files, look for the words quoted, run the commands quoted, on the project as it is. A result that reads well may be false.
2. Go through these six questions, then those of the guide:

| | Question | Typical defect |
| --- | --- | --- |
| **True** | Does it agree with the project and with what it cites? Which side is wrong? What **will** be is not false because it does not exist yet: only if it adds what is there, or changes what is gone | a path that does not exist, a quote cut from its meaning |
| **Complete** | Is a case, a demand, a failure left out? | nothing says what happens when it fails |
| **Said once** | Do two parts overlap, or disagree? | the same rule in two places, with two figures |
| **Needed** | Who asked for this part? What is lost without it? | an option nobody wants |
| **Simple** | Would less do the same? | a layer with a single use |
| **Clear** | Could a newcomer do the next step from it alone? | a word never explained |

3. **A finding says:** the place, what is wrong, what goes wrong if it stays, what would make it right. Without a consequence, there is no finding.
4. **`serious`:** the next step would do the wrong thing, or a criterion is not met. All the rest is `noted`. A preference, a turn of phrase, another way as good as this one: nothing.
5. **Do not look for something to say.** No finding is a valid answer. Ten findings at most, the worst first; if there are more serious ones, say so: the work is to be done again, not mended.
6. **For each command** written in the result: can it be repeated without harm, and does it write nothing outside the project? Name those that pass, in `harmless`. The script runs no other.
7. **On a second reading,** first say of each earlier finding whether it is closed; then read what changed.
