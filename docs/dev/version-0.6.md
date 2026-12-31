---
id: PLAN-0.6
type: plan
status: accepted
concern: How does Runizer acquire knowledge of a project rationally, in its three families, as the specifications say?
---

# Version 0.6, its next package: what is learnt

The plan of WP-08 (`../roadmap.md`, section 4). **The specifications are made as they are written;** what this plan would change in them is in section 5, and only there. This file is removed once the version is finished.

**At the end:** each run, then the closing of each wave, says what it learnt of the domain, the architecture and the operation of the project, with the evidence that each family asks. Another agent judges it, the script checks and writes it, the agents that follow receive it, and the human confirms, edits or removes it.

## 1. S-188 and the specifications

S-188 left the specifications of knowledge as they were, and made five choices for the day it is built. They reached `../vision.html`, never `../spec/spec-04-knowledge.md`. S-196 and S-199 then made knowledge kept, and the full way chosen, without a word on these five. The last instruction of the operator, **the specifications are authoritative,** contradicts them; as a decision wins over a specification, **it is written in `../decisions.md`** (S-200).

**No longer apply:** 1. one retrospective at the end of the work: there is one for each run, and the closing of the wave; 2. facts and rules only: decisions and references too; 3. no index, everything to everybody: the index and the rules to all, and the families of the step or phase (KN-40); 4. add, correct, remove: the eight operations, documents included; 5. no command, no confirmation, no age: `confirm`, `remove`, 180 days, and an agent may correct a rule that the human has not confirmed, but never removes one. The 13 requirements that they took away stay, and S-4, S-37, S-55, S-56 and S-57, which S-188 changed for that day, hold again as they were. **Still apply:** 6. no command of an agent is run but that of the tests, **until change 2,** which the roadmap plans for 0.6 (CG-1A); 7 and 8, the limit of cost and the quota, unchanged.

## 2. How knowledge is acquired

**The author asks itself the questions of the three families in turn;** to find nothing is a valid answer (`spec-03-run.md`, section 7). It looks at what failed or was done twice, but also at what the human said and at what was found: a rule of the business is seldom met as a failure.

| Family | It asks | It looks in | Evidence (spec-04, section 3) | Never |
| --- | --- | --- | --- | --- |
| **Domain** | what does it mean, what must be true for the users? | the need, the answers of the human, the documents | the words of the human or a document, quoted | the code alone: it proves what is done, and the item then says "intention unknown" (KN-22) |
| **Architecture** | how is it built, and why? | the design, the findings, the readers' refusals | the file, with the passage quoted; for a decision, its reason and who chose | what the code shows at a glance (KN-26) |
| **Operational** | what is needed to work on it without mistakes? | the failures, the rounds, the commands run | the command, its exit code and the words of its output, seen again by the script within KN-12 | a cause that was not tested (KN-21) |

**The order, each time:** the author receives the sizes, the doubtful items and how often each was given; it rationalises, completes, then only adds (KN-30), and answers every item that the design named: corrected, removed, still true, or reported (RN-60) → it returns operations → the script checks form, evidence and limits, and asks once more if needed (CG-15) → another agent judges each item, and says which commands are harmless → the script runs these again, and no other; for the test command, it takes the last result recorded (KN-12) → what is refused is corrected once, then dropped (RN-63) → the script writes, runs again the checks that read a file changed (RN-64), and commits with the work. **Nothing here changes a verdict nor blocks an end** (WV-91).

## 3. The changes, in order

One change does one thing, is read by a fresh agent, and is usable alone (DR-20, DR-21); a large one is made in several commits. About 1,570 lines of code, supposed, for 13,491 today, with as many lines of tests at most.

| # | Change, and what it gives alone | Main rules | Seen when |
| --- | --- | --- | --- |
| 1 | **Read and given** (290 lines). What the human writes in `docs/knowledge/` serves at once: index, states, families by phase, items named by the planning, what was given in the journal. What an agent writes there is undone | KN-01 to KN-03, KN-20, KN-40 to KN-44, KN-52, KN-53, AG-04 | in memory: each step and phase receives its families; 200 lines, and their order; each reason to be doubtful; no valid header, not given. Story: an agent writes an item during the code, and it is in no commit |
| 2 | **A command of an agent is run once it is read** (150 lines): checks and findings may be commands | CG-1A, RN-11, RN-12, EN-39 | in memory: never run without `harmless`; another exit code, a round. Story: a check that is a command goes from "not yet" to yes |
| 3 | **A run alone learns facts** (430 lines): the retrospective and its reader, the three families, their three kinds of evidence; `add`, `correct`, `check`, `remove`; what the human removed is given to both agents | KN-10 to KN-13, KN-21, KN-22, KN-25, KN-26, KN-30, KN-31, KN-33, KN-36, KN-37, RN-04, RN-60 to RN-64, RN-71, RN-72 | in memory: one test for each refusal; "refund within 14 days" proved by the code is refused in the domain. Story `@common`: a run learns one fact in each family, and the next receives them. Story: an item whose file the human removed is named to the author and to the reader. Story: a hook refuses, no item is left. DR-12: killed there, the same end |
| 4 | **A wave learns** (230 lines): each run writes its facts, which the next runs of the wave receive; the closing puts the whole in order: `shorten`, `merge`, `move` | KN-04, KN-31, KN-32, WV-95, step 4 of the closing | in memory: links corrected, sources joined, an item outside those of the run refused. Story: two runs say the same, the closing leaves one item |
| 5 | **Decisions and rules** (170 lines): proposed by a run, written by the closing or a run alone; what loosens a protection is filed as a need | KN-21, KN-23, KN-24, RN-65, WV-94, CG-09, CG-68 | in memory: a rule is in force from the next work only. Story: "skip the slow tests on Fridays" is not written, a need is filed, the page says it |
| 6 | **The human decides** (140 lines): `confirm` and `remove`, typed; their old words are listed; a choice against them is asked, and so is the yes to a rule that loosens a protection, by a run that takes its need, without any agent, whatever the form asked for | KN-11, KN-38, KN-54, CG-67, WV-26, WV-94 (last sentence) | in memory: 180 days; `human:operator` from an agent refused; this yes accepted from a terminal only. Story: the yes writes, `confirm` and `remove` change the item. What was removed and is proposed again without a new fact, its reader refuses, as it is given to it since change 3 (KN-25): no refusal by the script |
| 7 | **The documents of the project** (160 lines): listed, referenced, a false fact corrected in them, never in an ADR; the line `index_line`. In an instruction file, or one that it imports, the script lets only the test command that passed take the place of a command seen to fail, both between backquotes: the rest, a path too, is reported | KN-34, KN-50, KN-51, KN-55 | in memory: an ADR, or an instruction of `CLAUDE.md`, is refused. Story: a command that no longer exists is corrected in `CLAUDE.md`, and named in the commit, which adds the line of the index |

**Protections come with the first agent that writes (change 3):** a "keep", a rule, or what a human confirmed by hand in the file is safe before the commands of change 6 exist, and what they removed by hand is known (KN-25). **Before change 5,** what looks like a rule or a decision is only shown on the page. **Removed:** "No retrospective, no knowledge" from the page; two rows of section 3 of the roadmap (knowledge, commands of agents). The key `items` of a task, read by nothing today, serves at last. `../vision.html` (knowledge, last lines) goes back to the specifications with change 1.

## 4. Every requirement, and the change that makes it

| Change | Requirements | Rows of SC-12 |
| --- | --- | --- |
| Made in 0.5 | KN-27, but its `prepare` | |
| 1 | KN-01, KN-02, KN-03, KN-20, KN-40, KN-41, KN-42, KN-43, KN-44, KN-52, KN-53; KN-04, a link that leads nowhere is said | wave 2: given to the task, its evidence seen again |
| 2 | CG-1A, RN-12 | |
| 3 | KN-10, KN-11 (never from an agent), KN-12, KN-13 (items and index), KN-21, KN-22, KN-25, KN-26, KN-30, KN-31 (a run), KN-33, KN-36, KN-37; the item corrected (KN-43) or its header completed (KN-53); RN-04, RN-60 to RN-64 | wave 1: a fact, read, in the commit; wave 3: made false, corrected in the same commit |
| 4 | KN-04 (links corrected), KN-31 (the closing), KN-32; WV-95 | |
| 5 | KN-13 (100 lines of rules), KN-21 (a fact or a rule?), KN-23, KN-24; RN-65, WV-94 (not written, filed) | wave 3: a rule proposed twice, written once; one that loosens, filed as a need |
| 6 | KN-11 (confirmed), KN-38, KN-54; WV-26, WV-94 (the yes) | wave 4: removed, not proposed again; wave 5: against a confirmed decision, asked |
| 7 | KN-34, KN-50, KN-51, KN-55 | |
| With another package | KN-02 when the origin is taken in: WV-47, parked (S-196). `prepare` (KN-27): the first copy of the project, WP-19, in 0.6. Evidence in another repository (KN-12): WP-21, in 0.7 | |

## 5. Changes proposed to the specifications

By default, the specification stands. One requirement and one guide only, corrected in the commit of change 3 (DR-22):

| Where | Change | Why | What the operator loses |
| --- | --- | --- | --- |
| Guide 12, "Produce" | it asks the questions of the three families (section 2). No requirement changes: an empty list stays valid | it starts from "what failed?", which leads to pitfalls: the domain would stay empty | nothing; a family left empty is not explained |
| KN-27 | no operation of an agent touches the item of the test command | KN-31 lets the closing touch everything, and CG-24 treats this item as set-up | nothing: the script writes it, and the human may edit it |

## 6. The trial, and the risks

**Does a work use what the one before it learnt, in each family?** The small shop, Claude Code and Sonnet, profile LOW, three runs alone, after change 3. The first need touches three things: **domain,** it says "a cancelled order is not a purchase", written nowhere else; **architecture,** the store returns its own list, so a page that sorts it changes the others; **operational,** the tests read a catalogue that a command must make again, and which has a harmless way to say that it is out of date. The second need, from the branch of the first, meets the three and names none. **The third is the second again, without the items.**

**It fails if** a family has no item, its evidence is not of its kind, an item is false or not given, or the second run errs where it was told. If the third does as well, the gain is not shown: it is said, and the operator decides. A trap that is not met is changed, once. **About 3 $, stopped at 4 $;** written before the first launch in `../../spikes/trials/learn/README.md`. The waves of SC-12 are played whole by the false harness, free: a real one took 6.34 $.

**The main risk: much is built on little seen.** One trap told by the work before and missed, 2.75 $ (`../../spikes/trials/wave-2.md`); one pair of works missed nothing. So the trial comes after change 3, before the other four, and each change can be the last if the operator says so. **The price:** one or two launches more for each run and each closing, shown on the page. **A false item** fools those that follow: two agents, the script, then who relies on it (KN-43) see its evidence.

**Finished** when the trial is good, SC-12 is played whole, and `npm run check:all` is green, within its 6 minutes, with Node 24 and 26.

## 7. What was decided (S-200)

1. The specifications win for knowledge: choices 1 to 5 of S-188 no longer apply, and S-4, S-37, S-55, S-56 and S-57 hold again.
2. From change 2, the script runs a command of an agent once another agent has judged it harmless: choice 6 ends then.
3. The two changes of section 5 are accepted: guide 12 and KN-27, made with change 3.
4. The trial comes after change 3: about 3 $, stopped at 4 $.

**Made with change 1, accepted (S-201):** KN-02 (an `index.md` or a link that Runizer did not make is left, and said), KN-40 (an item that does not fit is passed over, the next one is tried), KN-53 (an item that git does not follow is not given). **With the fixes of change 3 (S-202):** KN-12, a document proves a fact of the domain only as the starting commit of the run holds it, unchanged since.

**Added with change 4 and accepted (S-203):** CG-75, spec-04 (merge), spec-06 (journal).
