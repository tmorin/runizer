---
id: ANA-20261222-KNOWLEDGE-FORMAT
type: analysis
status: draft
authority: decision-support
concern: Which documents and which format for the knowledge of a project?
viewpoint: Information Structure
---

# Documents and format of knowledge

Asked by the operator on 2026-12-22: look at the frameworks that structure documentation, analyse them, select the most serious candidates. A
research agent examined about 25 of them; the specification of the one recommended was read again at its source. What knowledge is, and how it lives,
does not change (`ana-20261222-knowledge.md`): only its form on disk is discussed here. (S) marks what was seen only through search results.

## 1. What was looked for

A form that a human and any harness can read; that a script can check (form, evidence, what became doubtful); from which an agent loads only the useful
part; that agents can shorten after each run; that starts tiny; that leaves the documents of the project where they are.

## 2. What the frameworks bring

| Family | Examples | Verdict |
| --- | --- | --- |
| Knowledge for agents, item by item | Open Knowledge Format (OKF), OpenWiki, drift | **the closest.** OKF: one Markdown file per item, with its sources, who wrote it, who checked it. The other two tie a text to the state of the code: idea taken |
| Instructions for agents | AGENTS.md, CLAUDE.md and rules, Kiro steering (S), Cline memory bank, Agent Skills | no evidence, no kinds; the memory bank is read whole for every task. AGENTS.md is useful as a signpost. From the skills: a line saying **when to read** |
| Specifications for agents | Spec Kit, OpenSpec, BMAD (S) | they describe the work or the behaviour, not what was learnt. If the project has them, they are indexed |
| Decisions | MADR, Nygard | MADR for large decisions: context, options, rejected, why |
| Architecture | arc42 (S), C4 (S), ISO 42010 (S) | good lists of subjects, for one family only; they invite to fill in sections |
| Domain | DDD: common vocabulary, context map, Bounded Context Canvas | subjects to borrow when the domain is large |
| Documentation for users | Diátaxis, Good Docs (S), DITA (S), ISO 26514 (S) | another purpose: they teach a reader. No evidence, no ageing |
| Notes | evergreen notes (S), Zettelkasten | one idea per note: taken |

## 3. The serious candidates

| | A. One file per family (first proposal) | B. One file per item, OKF | C. Topic pages, claims apart (OpenWiki) | D. arc42 + MADR + glossary + playbooks |
| --- | --- | --- | --- | --- |
| Small project | index + 1 file | index + a few small files | index, a first page, a folder of claims | 2 files |
| Families, kinds | yes, private form | families by folder, kinds by `type` | code first; little intention | architecture and decisions mostly |
| Script checks | needs its own reader | standard header | yes, in two places to keep in step | hardly |
| Loads only the useful part | cuts a file | yes | by page | by document |
| Read by a human | **best**, from top to bottom | through the index | good | **best known** |
| Several runs or machines write | conflicts in the same file | **rare conflicts** | conflicts | conflicts |
| Risk | ours to maintain | young format | describes everything, which we exclude | a documentation campaign |

## 4. Recommendation: B, one file per item in the OKF form

**Why.** OKF is the only one examined that separates by itself who wrote an item, who checked it and from which source: this is S-5 and S-17. Our own additions are
allowed (keys starting with `x-`). And S-30 and S-34 weigh in: several runs, on several machines, add knowledge; with one file per item they rarely
touch the same file.

```
docs/knowledge/
  index.md                       made by a script: version of OKF, then title, when to read, link
  domain/                        each folder is created with its first item
  architecture/
  operational/
    integration-tests-need-redis.md
docs/adr/                        if the project has one: stays, and is indexed
README.md, CONTRIBUTING.md       stay, and are indexed
```

```markdown
---
type: Fact
title: Integration tests need Redis
description: Read before running the integration tests.
generated: { by: "runizer/0.1", at: "2026-12-22T10:00:00Z" }
verified: { by: "process:20261222-faster-login-7f3a-r02-review", at: "2026-12-22T10:05:00Z" }
sources:
  - { resource: "repo:tests/conftest.py", x-runizer-hash: "3f2a1c9" }
  - { resource: "command: make test-integration", x-runizer-result: "hangs without Redis", last_modified: "2026-12-22T09:50:00Z" }
x-runizer-run: 20261222-faster-login-7f3a-r02
---
Start Redis before the integration tests; without it they hang instead of failing.
```

- **`type`** is `Fact`, `Decision` or `Rule`. A decision has three short sections: context, decision, rejected. A large one goes to the ADR folder
  if the project has one.
- **The name of the file is the identifier.** No number: two machines would give the same one. A renamed file has its links corrected by the script.
- **Doubtful** is computed: the passage quoted from the source file is no longer there (tried on this repository: with a hash of the whole file, 8 items out of 11 became doubtful in 20 commits), or the evidence is not a file and is old. Nothing is written.
- **Not confirmed** is computed too: a decision or a domain item that neither a human nor a document written by a human
  confirms. Rewriting the meaning of an item cancels its confirmation; shortening it does not, once the validator agrees that nothing is lost. A human is written
  `human:operator`, never by name.
- **"Keep"** is `x-runizer-keep: true`.
- **Only the script writes the header.** An agent proposes; `human:` comes only from a recorded answer of the human. At each retrospective the script compares
  with the previous commit: an agent can neither confirm in the name of the human, nor take off a "keep".
- **The index is never merged,** it is made again after each join: otherwise it would conflict each time.
- **`repo:` and the links to documents outside the folder** are ours. Another OKF tool will show them without following them.
- **AGENTS.md** may get one line pointing to the index, for agents working outside Runizer. Only if the human wants it.
- **OKF is followed, not depended on:** no tool of theirs is needed. If it disappears, plain Markdown remains.

## 5. Limits of this recommendation

- **OKF is young:** version 0.3, with two breaking changes since 0.2, and more allowed before 1.0. Its real use could not be measured.
- **Nothing proves** that one file per item helps agents more than grouped pages. To be tried on about 40 real items: if agents miss more items or spend clearly
  more tokens than with A, items are grouped by subject.
- A study (S, arXiv 2602.11988) reports that context files, above all generated ones, tend to lower success and add over 20 % of cost. This supports starting
  empty, loading little, and measuring (`ana-20261222-metrics.md`).
- The example was compared with the specification, not run through an OKF validator.

## 6. Question for the operator

| # | Question | Recommendation |
| --- | --- | --- |
| Q-1 | Which documents and format? | **Accepted (S-37):** B. It replaces the first proposal (A) |

Main sources: [OKF](https://github.com/open-knowledge-format/open-knowledge-format), [OpenWiki](https://github.com/langchain-ai/openwiki),
[drift](https://github.com/fiberplane/drift), [MADR](https://github.com/adr/madr), [AGENTS.md](https://github.com/agentsmd/agents.md),
[Agent Skills](https://github.com/agentskills/agentskills), [Diátaxis](https://github.com/evildmp/diataxis-documentation-framework),
[Bounded Context Canvas](https://github.com/ddd-crew/bounded-context-canvas), [Spec Kit](https://github.com/github/spec-kit),
[OpenSpec](https://github.com/Fission-AI/OpenSpec), [Cline memory bank](https://github.com/cline/prompts).
