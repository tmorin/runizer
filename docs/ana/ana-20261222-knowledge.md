---
id: ANA-20261222-KNOWLEDGE
type: analysis
status: draft
authority: decision-support
concern: What does the shared knowledge hold, who writes it, when is it read, and how does it stay short?
viewpoint: Information Structure
---

# Knowledge

Fourth step of the restarted design, after the wave (`ana-20261222-wave-in-detail.md`; the settled decisions S-nn are in `docs/decisions.md`) and the run (`ana-20261222-run-in-detail.md`).

**Given by the operator (2026-12-22):** knowledge is made of three families: **domain**, **architecture** and **operational** (use with
Runizer, pitfalls...). The rest is proposed; (Q-n) marks what section 8 asks. Three independent agents challenged the idea first
(section 9).

## 1. The three families

| | Domain | Architecture | Operational |
| --- | --- | --- | --- |
| **Question** | what does it mean, and what must be true for the users? | how is it built, and why? | how do we work on it and run it safely? |
| **Examples** | vocabulary, business rules, product decisions | structure, contracts between parts, technical decisions and what was rejected | commands, environments, conventions, pitfalls |
| **Test** | a user, or someone of the business, would care | only someone changing the software would care about it | it says what to do, or avoid, when working on it or running it |

**One item, one place:** the question it answers decides. Elsewhere, a link. Between domain and architecture, what stays true when
the software is rebuilt is domain.

**Operational stops at the project.** A pitfall of this project met while using Runizer belongs here. A pitfall of Runizer itself, or
of a harness, is true everywhere: it ships with Runizer, not in each project.

## 2. Three kinds of statement

The family says what an item is about. It does not say who may write it: that depends on its kind.

| Kind | Example | Enters |
| --- | --- | --- |
| **Fact** | "the integration tests need Redis" | without the human, with its evidence (S-5), once another agent has checked it (S-17) |
| **Decision** | "we store events, not states, because..." | at the closing of the wave, with who chose and why. Chosen by Runizer alone, it is marked "not confirmed": any later design may reopen it |
| **Rule** | "never replace Redis by a fake in tests" | at the closing of the wave, if it comes from a fact seen in this project and a fresh agent agrees |

When in doubt between a fact and a rule, it is a rule. The run proposes decisions and rules, the closing of the wave writes them; a
run alone writes them in its retrospective.

**Rules without waiting for the human (S-16).** A new rule applies from the next wave. The final page shows it, and the human may
remove it at any time; Runizer does not propose it again without a new fact. One limit: a rule that **loosens a protection** (a test,
a right, a limit, an escalation) is never added by Runizer alone: see the wave, sections 3.7 and 4.

A rule written as a decision ("we decided never to...") is still a rule.

## 3. What counts as evidence

| Family | Evidence |
| --- | --- |
| Domain | a statement of the human, or an existing document, quoted. **The code proves what the software does, never what it should do** |
| Architecture | the file and the commit; for a decision, its reason |
| Operational | the command and its result |

- Example: the code refunds within 14 days while the business says 30. Written as a business rule, the bug would become the
  reference. Runizer writes "the code does 14 days; intention unknown".
- An item records what was observed. It names a cause only if the cause was tested.
- An item that lets a run skip a check, or make a choice, has its evidence replayed first. The result is noted in the run file; the item
  itself is corrected at the retrospective (S-4).

## 4. What does not enter

An item enters only if it is **specific to this project, still true after the wave, and proven**, and if an agent would probably go
wrong without it.

| Left out | Goes |
| --- | --- |
| a hypothesis, an open question | wave file or run file |
| advice to the next runs | wave file |
| history, test results, a solved incident | run file, archived |
| something to do | a need |
| what the code shows at a glance | nowhere |
| a convention a tool can check | that tool |
| the tastes of one person | their own settings |
| the settings of Runizer for the project | `.runizer/settings.yaml`, changed by the human only (S-29) |
| a lesson true for any project | proposed to Runizer, or dropped |

There is no "lessons" family: a lesson becomes a fact, a proposed rule, a need, or nothing.

## 5. When it is read

A script gives every phase the rules in force, a short **index** which says **when** to read each document, and the family it needs most:

| Family | Wave | Run |
| --- | --- | --- |
| Domain | findings, objective | needs |
| Architecture | diagnosis, solution, roadmap | design |
| Operational | roadmap (cost, environments) | planning, code, verification |

The verification also reads the domain.

This is a minimum: the planning also names the items each task needs, a contract for instance. A light run reads what its phases
read together. The items the design declares soon false are given as such to the phases that follow.

A script notes what each phase was given. Nothing proves that an agent used it. The retrospective and the closing read what they are about to
correct.

## 6. Where it lives

- In the project, in plain text files under git: any harness, and any human, can read them without Runizer.
- **What exists is used where it is.** The index points to the documents of the project; Runizer creates one only where nothing covers
  the subject. The three families are a map, not three mandatory folders.
- If two documents disagree, Runizer reports it. It corrects one only with evidence.
- **A project without documents starts empty**, and that is normal. No big documentation campaign: knowledge grows with what the runs
  prove.

## 7. How it stays short and true

**Rationalise before adding (S-18).** Knowledge is maintained as the runs go, not in a big clean-up later.

| When | What is rationalised |
| --- | --- |
| retrospective of a run | only the part the run read or touched, so that the effort stays small |
| closing of a wave | the whole: what two runs said twice, the index, the documents that are full |

- **Useful** is judged on use: was the item given to a phase, and did it help or mislead? A script counts, an agent judges.
  An item rarely used is a candidate for removal, not a sentence.
- **A rare but vital pitfall can be marked "keep".** Anyone may add the mark. A script refuses that an agent removes such an
  item; the human can.
- Rationalising never changes the meaning of a rule or a decision, never loosens a protection, and does not rewrite the documents
  the project already had.
- What is removed is listed with its reason in the message of the commit, and shown in the final
  page, so it can be brought back.

| Rule | Who checks |
| --- | --- |
| a size limit for the index and for each document; when full, split, or remove what is false, duplicated or useless | program for the limit, agent for the choice |
| every document is in the index, every link leads somewhere | program |
| every item names its evidence, the run it comes from and the date of its last check | program for the presence, agent for the truth |
| a file named as evidence has changed, or the evidence is not a file and is old: the item is **doubtful**, and checked again before anyone relies on it | program flags, agent checks |
| rationalise, then complete an existing item, then add; small edits, never a full rewrite | agent; the program sees the size of the change |
| an item proven false: the others written by the same run are checked again | agent |

Size, evidence and dates are required only of what Runizer writes. For the documents the project already had, the program checks
only the index and the links.

Age alone never deletes an item: an old fact can still be true. Git keeps what is removed.

## 8. Questions for the operator

All four accepted as recommended on 2026-12-22 (S-19).

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| Q-1 | Is "operational" wider than the use with Runizer? | yes: everything needed to work on the project and run it | otherwise commands, environments and deployments have no home |
| Q-2 | Where do the general pitfalls of Runizer go? | with Runizer itself | copied into each project, they would grow old there |
| Q-3 | May Runizer correct the existing documents of the project? | yes, with evidence, and named in the message of the commit (S-24); an intention written by a human is never changed, the gap is reported | otherwise it would keep a second version of the truth |
| Q-4 | Who accepts a rule, since the human is called on escalation only? | a fresh agent. The human sees it in the final page and may remove it. A rule that loosens a protection is escalated | waiting for a yes would leave the rules unused; without the last limit Runizer could free itself from its own checks |

## 9. Where this comes from

Three agents worked separately on the operator's idea.

- **On real content:** items taken from a real project, by hand, so the proportions prove nothing. Most fit one family; most of the others
  should not enter at all.
- **On the idea:** the missing distinction between fact, decision and rule; the code that does not prove the intention.
- **On reading:** according to their documentation, Claude Code and OpenCode both load a project instruction file at start and those
  of subfolders later. Published studies, known here only through summaries, are mixed on the usefulness of long instruction files, and
  suggest keeping them minimal. No solid study was found on lesson files growing old. The limits of section 7 are therefore starting
  points to adjust.

**Counter-review:** a fresh agent then read this document: 8 findings (3 high, 4 medium, 1 low), all applied. The main ones: a choice
made alone could steer everything after it, a run alone lost its decisions, and a false item stayed in use until corrected. S-16
(escalation only) arrived afterwards; three more agents then read the whole design (wave, section 7).

## 10. Next step

The application: which program carries the whole.
