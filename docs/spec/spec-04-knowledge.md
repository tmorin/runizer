---
id: SPEC-04
type: specification
status: draft
concern: How the knowledge of a project is read, written and kept short
---

# Knowledge

What stays true after a wave, in the files of the project. The reasons are in `docs/ana/ana-20261222-knowledge.md`, the form in `docs/ana/ana-20261222-knowledge-format.md`. Words, exchange with agents and git: `spec-01-common.md`.

## 1. Files

```
docs/knowledge/
  index.md            made by the script
  domain/             what it means, what must be true for the users
  architecture/       how it is built, and why
  operational/        how to work on it and run it
```

| Id | Who | Requirement |
| --- | --- | --- |
| KN-01 | S | One item per file, in the folder of its family. The path without `.md` is its identifier, unique; the name says the content, in lower case with hyphens. A folder is created with its first item. A project starts with none |
| KN-02 | S | `index.md` is made from the headers, never edited nor merged: for each item, title, when to read it, kind, and "doubtful" or "not confirmed" |
| KN-03 | S | The header follows OKF 0.3, with the fields of section 2. Unknown fields are kept as they are |
| KN-04 | S | Every link leads somewhere. When an item is renamed or merged, the script corrects the links to it |

## 2. An item

| Field | Value |
| --- | --- |
| `type` | `Fact`, `Decision`, `Rule`, or `Reference`: a document of the project that stays where it is |
| `title` | one sentence that says the content |
| `description` | when to read it |
| `generated` | Runizer and its version, date |
| `verified` | who checked it last (`process:<launch>` or `human:operator`), date |
| `sources` | the evidence: `repo:<path>` with the hash of its content; `command:` with its result; `document:` with the words quoted; `human:` with the answer recorded |
| `x-runizer-run` | the run or wave that wrote it |
| `x-runizer-keep` | `true`: only the human may remove it |

The text is short. A decision has three parts: context, decision, rejected. A `Reference` has only a link and what is found there. A large decision goes to the ADR folder of the project, if there is one, in its form, with a `Reference`.

| Id | Who | Requirement |
| --- | --- | --- |
| KN-10 | S | Only the script writes the header. An agent gives family, type, title, description, text, sources and the mark "keep"; the script computes the rest |
| KN-11 | S | `human:operator` comes only from an answer recorded from the human. No name of a person is written |
| KN-12 | S | Refused: an item without source, a source that does not exist, a quote not found, a command whose result, run again, differs. A command not declared harmless to repeat is not run again |
| KN-13 | S | Limits: 60 lines for an item, 100 lines for all the rules together, 150 entries for the index. An addition that goes beyond is refused until something is shortened, merged or removed. A `Reference` counts in the index only |

**Two states computed, never written:**

- **Doubtful:** a file named as evidence has changed; or no source is a file, and `verified` is older than 180 days; or the text was changed outside Runizer since `verified`.
- **Not confirmed:** a decision, or an item of the domain, without `human:operator` nor a quoted document written by a human.

## 3. Who may write what

| Kind | Retrospective of a run in a wave | Closing of a wave, retrospective of a run alone | Evidence |
| --- | --- | --- | --- |
| Fact | writes | writes | domain: words of the human or a document, never the code alone. Architecture: file. Operational: command and result |
| Decision | proposes | writes, "not confirmed" if chosen by Runizer | its reason, and who chose |
| Rule | proposes | writes | a fact seen in this project |
| Reference | writes | writes | the document |

| Id | Who | Requirement |
| --- | --- | --- |
| KN-20 | S | Knowledge changes nowhere else (S-4) |
| KN-21 | V | For each item: is it true, given its evidence? Is it specific to this project, and still true after the wave? Would an agent probably go wrong without it? Is it in the right family, and of the right kind? In doubt between a fact and a rule, it is a rule |
| KN-22 | V | Does the code serve as evidence of an intention? Then the item says what the code does, and that the intention is unknown |
| KN-23 | V | Does a rule loosen a protection: a test, a right, a limit, an escalation? Then it is not written (WV-94) |
| KN-24 | S | A new rule is in force from the next wave, or the next run alone |
| KN-25 | S | The rules and items removed by a human, found in the history of git, are given to the author and the validator. Such a rule is not proposed again without a new fact |
| KN-26 | A | Does not write: hypotheses, advice, history, results of tests, things to do, what the code shows at a glance, what a tool can check, tastes, settings of Runizer, lessons true for any project |

## 4. Operations

An agent returns a list of operations; it does not edit the files. The script applies them once validated.

| Operation | Holds | Checked by the script |
| --- | --- | --- |
| `add` | an item | KN-10 to KN-13; no item with the same title |
| `correct` | the item, new text, new evidence | evidence |
| `shorten` | the item, new text | shorter. `verified` and confirmation are kept once the validator agrees that nothing is lost |
| `merge` | the items, the one that stays, its text | the sources are joined; same type; "keep" stays if one had it |
| `move` | the item, new family or name | links |
| `check` | the item, its evidence seen again | gives a new `verified` |
| `remove` | the item, the reason | refused for a "keep". A rule: refused, and proposed to the human on the final page |
| `correct-document` | a document of the project, the passage, the new text, the evidence | the passage exists; the document is not an ADR; size of the change |

| Id | Who | Requirement |
| --- | --- | --- |
| KN-30 | S | The order asked is: rationalise, complete, then add. The author receives the sizes, the doubtful items and the number of times each item was given to a phase |
| KN-31 | S | A run may only touch items it read, those its design named, the doubtful ones among them, and add. The closing of a wave may touch everything |
| KN-32 | V | Is the meaning of a rule or a decision unchanged by `shorten`, `merge` or `move`? A change of meaning is a `correct`, which cancels the confirmation |
| KN-33 | S | A decision or an item confirmed by the human is not corrected: the gap is shown on the final page. If a design needs the change, it is an escalation (WV-26) |
| KN-34 | V | `correct-document`: is it a fact proven false, and not an intention written by a human? Otherwise the gap is only reported |
| KN-35 | S | When an item is proven false, the others written by the same run become to be checked, and are given to the next retrospective |
| KN-36 | S | What is removed is listed with its reason in the message of the commit and on the final page |
| KN-37 | A | Two items or documents that disagree: corrects one with evidence, otherwise reports it |

## 5. Reading

| Id | Who | Requirement |
| --- | --- | --- |
| KN-40 | S | Every launch of an agent on a step or a phase receives the text of the rules in force and the index. It also receives the items of the family of this table, up to 200 lines, those not doubtful first; beyond, the index is enough |

| Family | Steps of the wave | Phases of the run |
| --- | --- | --- |
| Domain | findings, objective | needs, verification |
| Architecture | diagnosis, solution, roadmap | design |
| Operational | roadmap | planning, code, verification |

| Id | Who | Requirement |
| --- | --- | --- |
| KN-41 | S | A task receives the items named by the planning. The items the design declared soon false are given as such to the phases that follow |
| KN-42 | S | A doubtful item is given with this mark |
| KN-43 | A | Does not rely on a doubtful item to skip a check or make a choice without seeing its evidence again. Says so in its result; the item is corrected at the retrospective |
| KN-44 | S | What was given to each launch is recorded, with its size, in the measures |

## 6. First use, human edits

| Id | Who | Requirement |
| --- | --- | --- |
| KN-50 | S | Without knowledge, the script gives the list of the documents of the project (README, contribution guide, `docs/`, ADR, instruction files for agents) with their titles. Nothing is created |
| KN-51 | A | A retrospective adds a `Reference` for a document the run read and found useful. No documentation campaign |
| KN-52 | H | May edit, add or remove anything at any time |
| KN-53 | S | An item changed outside Runizer becomes doubtful, and one without a valid header is shown and not given to the agents until a retrospective has completed it. Its text is not changed |
| KN-54 | H | Confirms an item, removes a rule or a "keep" by a command of Runizer, from an interactive terminal (CG-67), or by editing the file |
| KN-55 | S | Only if the human asks for it, one line pointing to the index is added to the instruction file for agents of the project |

## 7. Stories to test

| Story | Expected |
| --- | --- |
| First run of a project without documents | nothing given, one fact added, index made |
| The file given as evidence changes | the item is doubtful in the index, seen again at the next retrospective that reads it |
| An agent returns `verified: human:operator` | refused: the header is not its own |
| An agent removes a "keep", or a rule | refused |
| "Refund within 14 days", evidence: the code | refused as a rule of the domain; kept as what the code does, intention unknown |
| A rule removed by the human is proposed again, without a new fact | the validator refuses |
| Index full | the addition waits for a removal or a merge; otherwise dropped and noted |
| Two runs on two machines add an item each | no conflict; the index is made again |

## 8. Chosen here

Not settled before, open to correction:

- The figures: 60, 100, 150 and 200 lines or entries, 180 days. Starting points, to be corrected from the measures.
- The type `Reference`, one small file for each document of the project worth indexing: otherwise the script could not make the index again.
- Agents return operations and do not edit the files (section 4).
- A rule is removed only by the human (from the table of `spec-readiness`, section 2); an agent proposes.
- The history of git serves as memory of what the human removed (KN-25).
