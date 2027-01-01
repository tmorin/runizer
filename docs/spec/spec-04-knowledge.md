---
id: SPEC-04
type: specification
status: accepted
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
| KN-01 | S | One item per file, in the folder of its family. The path without `.md` is its identifier, unique; the name says the content, in lower case with hyphens; `index` and `log` are not allowed. A folder is created with its first item. A project starts with none |
| KN-02 | S | `index.md` is made from the headers, never edited nor merged: for each item, title, when to read it, kind, and "doubtful" or "not confirmed". It declares the version of OKF. It is made again at each start and whenever the origin is taken in, instead of repairing a conflict. A file or a link there that Runizer did not make is left as it is, and said |
| KN-03 | S | The header follows OKF 0.3, with the fields of section 2. Unknown fields are kept as they are, numbers and comments included. A file that is not in UTF-8 is never written over |
| KN-04 | S | When an item is renamed or merged, the script corrects the links to it. Any other link that leads nowhere is said at the next start |

## 2. An item

| Field | Value |
| --- | --- |
| `type` | `Fact`, `Decision`, `Rule`, or `Reference`: a document of the project that stays where it is |
| `title` | one sentence that says the content |
| `description` | when to read it |
| `generated` | who wrote the text (Runizer and its version, or `human:operator`), date and time. Unchanged by `shorten` and `move` |
| `verified` | a list: who checked it (`process:<wave>-<launch>` or `human:operator`), date and time. A new check replaces the last `process:`, never a `human:`. A `correct`, refused on an item confirmed by the human, removes those there are |
| `sources` | the evidence: `repo:<path>` (`repo:<repository>:<path>` outside the project) or `document:<path>` with the **passage relied on, quoted**, or, written by a human only, the hash of the file; `command:` with its exit code and the words of its output that matter; `human:` with the answer recorded; `item:<identifier>`, the fact a rule comes from; `choice:<run or wave>`, or the full name of the statement `D`, with the reason of a decision and who chose |
| `x-runizer-keep` | `true`: only the human may remove it |

The text is short. A decision has three parts: context, decision, rejected. A `Reference` has only a link and what is found there. The ADR of the project are read and indexed, never written (S-66).

| Id | Who | Requirement |
| --- | --- | --- |
| KN-10 | S | Only the script writes the header. An agent gives family, type, title, description, text, sources and the mark "keep"; the script computes the rest. A file is evidence by a passage quoted: the script writes no hash |
| KN-11 | S | `human:operator` comes only from the human: an answer recorded, the command of KN-54, or `human:operator` added by hand to `verified`. Editing the text confirms nothing (S-55). Never from an agent. No name of a person is written |
| KN-12 | S | Refused: an item without source, a source that does not exist, a quote not found, a command whose exit code differs when it is run again, once the validator has read it (CG-1A), or whose output no longer holds the words quoted. A command not declared harmless to repeat is not run again; for the test command, the last result recorded is used. A document proves the domain only if the commit from which the run started holds it, and it did not change since: otherwise an agent may have written it |
| KN-13 | S | Limits: 60 lines for an item, 100 lines for all the rules together, 150 entries for the index. Lines are those of the text, without the header, and the limits are computed as if all the operations that the script accepts were applied: one that the reader then refuses may leave the index a little over, and the next addition is refused. What goes beyond is refused until something is shortened, merged or removed. A `Reference` counts in the index only |

**Two states computed, never written:**

- **Doubtful:** a passage quoted as evidence is no longer found (or the hash differs, if nothing is quoted); or a source that is an item was removed or is doubtful; or no evidence is a file nor an item, and the last entry of `verified` that counts is older than 180 days: for a command or a choice, any entry; for the words of the human, only a `human:operator` (S-56); or the text was changed outside Runizer since `verified`. A `Reference` is doubtful only when its target is gone. Age alone never removes an item.
- **Not confirmed:** a decision, or an item of the domain, without `human:operator` in `verified` nor a quoted document written by a human.

## 3. Who may write what

| Kind | Retrospective of a run in a wave | Closing of a wave, retrospective of a run alone | Evidence |
| --- | --- | --- | --- |
| Fact | writes | writes | domain: words of the human or a document, never the code alone. Architecture: file. Operational: command and result |
| Decision | proposes | writes, "not confirmed" if chosen by Runizer | its reason, and who chose |
| Rule | proposes | writes | a fact seen in this project |
| Reference | writes | writes | the document |

| Id | Who | Requirement |
| --- | --- | --- |
| KN-20 | S | Knowledge changes nowhere else (S-4). In any other launch, a change under `docs/knowledge/` is undone, like a file of `off_limits` |
| KN-21 | V | For each item: is it true, given its evidence? Is it specific to this project, and still true after the wave? Would an agent probably go wrong without it? If it names a cause, was the cause tested? Is it in the right family, and of the right kind? In doubt between a fact and a rule, it is a rule. Is it already said by another item or a document of the project? Then it is merged, or left out |
| KN-22 | V | Does the code serve as evidence of an intention? Then the item says what the code does, and that the intention is unknown |
| KN-23 | V | Does an operation, on a rule, a decision or a document, loosen a protection: a test, a right, a limit, an escalation? Then it is not applied (WV-94) |
| KN-24 | S | A rule added or corrected is in force from the next wave, or the next run alone. In a wave, a run only proposes it, new or corrected. A doubtful rule stays in force |
| KN-25 | S | The rules and items removed by a human, found in the history of git, are given to the author and the validator. Such a rule is not proposed again without a new fact |
| KN-27 | S | The commands found under CG-A0 (tests, `prepare`) are written by the script, once tried, as one operational fact (`spec-06-formats.md`, section 5), just before the first commit that is made anyway: it never causes one. The next start reads them there, if git follows the item: untracked, anybody may have written it (CG-1A). Refused, the commit leaves no item written for it; if they fail their try, or git does not ignore their result files any more, they are searched again, and replaced. An item that differs from what would be written and is not committed, or that git does not follow, is left as it is, in no commit (CG-24). A commit whose item does not hold the commands tried was changed by a hook, and is said so (RN-72). No operation of an agent touches this item |
| KN-26 | A | Does not write: hypotheses, advice, history, results of tests, things to do, what the code shows at a glance, what a tool can check, tastes, settings of Runizer, lessons true for any project |

## 4. Operations

An agent returns a list of operations; it does not edit the files. The script applies them once validated.

| Operation | Holds | Checked by the script |
| --- | --- | --- |
| `add` | an item | KN-10 to KN-13; no item with the same title |
| `correct` | the item, new text, new evidence | evidence |
| `shorten` | the item, new text | shorter. `verified` and confirmation are kept once the validator agrees that nothing is lost |
| `merge` | the items, the one that stays, its text | the sources are joined; same type; "keep" stays if one had it; the confirmation of the human stays if every item had it, and it is refused if only some had it (KN-33); the dates kept are the oldest, as no evidence is seen again |
| `move` | the item, new family or name | links |
| `check` | the item, its evidence seen again | gives a new `verified` |
| `remove` | the item, the reason | refused for a "keep". A rule: refused, and proposed to the human on the final page |
| `correct-document` | a document of the project, the passage, the new text, the evidence | the passage exists; the document is in UTF-8, as it would lose its letters otherwise, and is not an ADR; size of the change |

| Id | Who | Requirement |
| --- | --- | --- |
| KN-30 | S | The order asked is: rationalise, complete, then add. The author receives the sizes, the doubtful items and the number of times each item was given to a phase |
| KN-31 | S | A run may only touch items it was given, those its design named, the doubtful ones among them, those of KN-53, whose text it receives, and add. The closing of a wave may touch everything |
| KN-32 | V | Is the meaning of a rule or a decision unchanged by `shorten`, `merge` or `move`? A change of meaning is a `correct`, refused on an item confirmed by the human (KN-33) |
| KN-33 | S | A decision or an item confirmed by the human is neither corrected nor removed by an agent, nor checked once its text was changed after it (KN-53), as only the human confirms the new one: the gap is shown on the final page. If a design needs the change, it is an escalation (WV-26) |
| KN-38 | S | Items whose evidence is the words of the human and that have become doubtful are listed on the final page, with the command that confirms them. Nobody is asked, nothing waits: until then they stay in use, marked. An agent may report a fact that contradicts them, never confirm them |
| KN-34 | V | `correct-document`: is it a fact proven false, and not an intention written by a human? Otherwise the gap is only reported. In an instruction file for agents (`CLAUDE.md`, `AGENTS.md`), an instruction is an intention: only a fact is corrected, and nothing that loosens a protection (KN-23). The script does so for one fact only: a command that fails, replaced by the test command of the work, seen to pass; any other is reported (S-206) |
| KN-36 | S | What is removed, and each document corrected, is listed with its reason in the message of the commit and on the final page |
| KN-37 | A | Two items or documents that disagree: corrects one with evidence, otherwise reports it |

## 5. Reading

| Id | Who | Requirement |
| --- | --- | --- |
| KN-40 | S | Every launch of an agent on a step or a phase receives the text of the rules in force and the index. It also receives the items of the family of this table, up to 200 lines in all, in this order: not doubtful before doubtful, then the most often given, then by name; for one that does not fit, the index is enough, and the next is tried. A light run receives the families of all the phases of each call; the diagnosis of a loop and a repair, those of the phase or step where the work stopped, code for a merge; a validator, those of what it judges |

| Family | Steps of the wave | Phases of the run |
| --- | --- | --- |
| Domain | findings, objective | needs, verification |
| Architecture | diagnosis (step 2), solution, roadmap | design |
| Operational | roadmap | planning, code, verification |

| Id | Who | Requirement |
| --- | --- | --- |
| KN-41 | S | A task receives the items named by the planning. The items the design declared soon false are given as such to the phases that follow |
| KN-42 | S | A doubtful item is given with this mark |
| KN-43 | A | Does not rely on an item, doubtful or not, to skip a check or make a choice without seeing its evidence again. Says so in its result; the item is corrected at the retrospective |
| KN-44 | S | What was given to each launch is recorded, with its size, in the measures |

## 6. First use, human edits

| Id | Who | Requirement |
| --- | --- | --- |
| KN-50 | S | As long as documents of the project are not indexed (README, contribution guide, `docs/`, ADR, instruction files for agents), the script gives their list with their titles: 50 lines at most, by folder beyond. Nothing is created |
| KN-51 | A | A retrospective adds a `Reference` for a document the run read and found useful. No documentation campaign |
| KN-52 | H | May edit, add or remove anything at any time |
| KN-53 | S | An item whose text was changed outside Runizer becomes doubtful, also after the human confirmed it: the text confirmed is that of the commit that brought the confirmation, or the one in the file as long as no commit holds it. One without a valid header is shown and not given to the agents until a retrospective has completed it, which keeps no confirmation, as its text may have changed since. One that git does not follow is shown and not given either: an agent or a test may have written it (CG-1A). Its text is not changed |
| KN-54 | H | Confirms an item by a command of Runizer, from an interactive terminal (CG-67), or by adding `human:operator` to `verified` by hand. Changing the text by hand does not confirm it. Removes a rule or a "keep" by the same command, or by removing the file |
| KN-55 | S | If the settings say `index_line: true`, one line pointing to the index is added to the instruction file for agents of the project. If one of these files is not in UTF-8, is too large or may not be read, none is added, and the start says so |

## 7. Stories to test

| Story | Expected |
| --- | --- |
| First run of a project without documents | nothing given, one fact added, index made |
| The passage quoted as evidence disappears from its file | the item is doubtful in the index, seen again at the next retrospective that reads it |
| An agent returns `verified: human:operator` | refused: the header is not its own |
| An agent removes a "keep", or a rule | refused |
| "Refund within 14 days", evidence: the code | refused as a rule of the domain; kept as what the code does, intention unknown |
| A rule removed by the human is proposed again, without a new fact | the validator refuses |
| Index full | the addition waits for a removal or a merge; otherwise dropped and noted |
| Two runs on two machines add an item each | no conflict on the items; the index is made again when Runizer takes in the origin. A merge made by hand may conflict on the index: any version will do |
| A run changes a line elsewhere in a file given as evidence | the passage is still there: the item is not doubtful |
| An agent edits a rule during the code | undone |
| The human said "refund within 30 days" 181 days ago | doubtful, still given with this mark, listed on the final page; a check by an agent does not clear it |
| `CLAUDE.md` names a test command that no longer exists | corrected, named in the message of the commit |
| `CLAUDE.md` says "never push", and an agent wants to take it out | refused |

Identifier no longer used: KN-35.

## 8. Chosen here

Not settled before, open to correction:

- The figures: 60, 100, 150 and 200 lines or entries, 180 days. Starting points, to be corrected from the measures.
- A `shorten` keeps the confirmation of the human, once the validator agrees; OKF would ask for a new one.
- The words of the human that have grown old are listed on the final page, without a question (KN-38).
- In an instruction file for agents, an instruction counts as an intention, a command or a path as a fact; the script corrects a failing test command only (KN-34, S-206).
- The type `Reference`, one small file for each document of the project worth indexing: otherwise the script could not make the index again.
- Agents return operations and do not edit the files (section 4).
- A rule is removed only by the human; an agent proposes.
- The history of git serves as memory of what the human removed (KN-25).
