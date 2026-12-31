---
id: PLAN-0.6
type: plan
status: accepted
concern: How does Runizer acquire knowledge of a project rationally, in its three families, as the specifications say?
---

# Version 0.6, its next package: what is learnt

The plan of WP-08 (`../roadmap.md`, section 4), made and finished; **that of WP-29, the plan changes, is section 8, accepted (S-207).** **That of WP-19, to measure before choosing, is section 9, accepted (S-208).** **The specifications are made as they are written;** what this plan would change in them is in section 5, and only there. This file is removed once the version is finished.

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
| With another package | KN-02 when the origin is taken in: WV-47, parked (S-196). `prepare` (KN-27): the first copy of the project, WP-22, in 0.7. Evidence in another repository (KN-12): WP-21, in 0.7 | |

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

## 8. The plan of WP-29, the plan changes: accepted (S-207)

**In short: one part of five is made, a commit that a hook of the project refuses. The four others wait until a real work needs them,** as S-191, S-192 and S-194 did for their packages.

**At the end:** when a hook refuses the commit of a verified run, a fresh agent reads what the hook said, the run repairs, all is verified again, and the commit is tried again. The human is called only if that does not do.

### 8.1 Was the need seen?

**In no trial, for any of the five** (`../ana/ana-20261227-wp-04.md`: "WP-29 waits for one that does"; the works since, `../../spikes/trials/calm/night.md`, `button.md` and `../../spikes/trials/learn/README.md`, met none either). DR-17 allows an addition without a real case only when work of the human is lost, or something false is said, and a test shows it. Only the first line below comes near it.

| Part | Seen? | What happens today | Made? |
| --- | --- | --- | --- |
| **A commit that a hook refuses** (RN-72, S-168) | supposed: ArchiCode and the shop have no hook. But the loss is shown by a test (`test/stories/given-up.test.ts`, RN-72): a run paid and verified is given up, and in a wave those that need it are lost too | alone, the files stay and the human commits by hand; in a wave, they are put back with a copy on the machine only | **yes** |
| **A run cut in parts** (RN-80 to RN-85, WV-65) | supposed. The largest run, 18.92 $ and 16 checks, passed; no run was dropped for its size | a full run is already cut in tasks, each with a fresh agent and its check; a `retry` at the planning cuts them again, smaller. Else the diagnosis asks: go on, or give up; in a wave, those that need the run are lost with it | no |
| **A run alone that becomes a wave** (RN-86) | supposed | the diagnosis asks, and says which cut it would make; the human gives up, and types `runizer start "<need>"` without `--run` | no |
| **Its limits changed** (`scope`, WV-60, WV-62) | supposed. The one case played, prepared by us, a light run that is not light, already goes on in the full form | the diagnosis asks, and no answer changes them: go on, or give up, as above | no |
| **A run added to repair a finished one** (WV-66) | supposed. All the tests, and the criteria seen by a command that are met by then, are looked at by each run: the run under way sees what it broke, and repairs it. Only the closing may find one false: one that is read, or declared long | the wave ends `partly`; what is missing is filed as a need, which `runizer start .runizer/needs/<file>` takes up | no |

### 8.2 The changes, in order

About 130 lines of code, supposed, for 17,158 today; the seven changes of WP-08 took twice what their plan supposed (about 3,100 added, less those removed, for 1,570).

| # | Change, and what it gives alone | Rules | Seen when |
| --- | --- | --- | --- |
| 1 | **A refused commit goes to the diagnosis** (100 lines). After `done`, the run goes to `diagnosis`, as if stopped at its verification. It may go on at the needs, the design, the planning or the code (one task more, RN-55); at the verification only by an answer of the human, who has put the hook right. The two directions of CG-53 bound it; then the human is asked; "give up" ends as today. After a direction, a hook may reformat once again: today it is once for the whole run, and the code repaired, then formatted, would be given up | RN-72, S-168, CG-50, CG-53, CG-54, CG-61, RN-55, WV-51 | in memory: a refusal is looked at by a fresh agent, the third is a question, and each place is allowed or refused; reformatted, refused, repaired, reformatted again: committed; chance also refuses commits, and every game ends. Story, in place of "a hook that refuses is not passed by" (`test/stories/kept.test.ts`): refused once, a task more, one commit; the words of the hook are in the brief, never in the journal nor on the page. The story of a wave (`given-up.test.ts`) ends with "give up", and still leaves nothing in git. DR-12: killed after the line of the refusal, the same end |
| 2 | **The first line of the message can be corrected** (30 lines). The task made after a refusal may return a new `subject`. Without it, a project that checks its messages is a dead end: this line is written once, by the planning or the light work, and to go back there undoes the code | RN-72, step 3 of the closing (spec-03, section 8) | in memory: the last `subject` given is the one of the commit. No story: the first one does the same way |

**What must not be forgotten:** the work refused may hold a secret. Sent back to the design, it is kept on the machine only, never under `refs/runizer/`, as when it is given up: today this is known from the last reason alone, so a run refused once, then given up for another one, would enter git. "Refused once" stays known until the run ends, with a test in memory. The words of the hook go in `raw/` too, as those of the tests: `words.txt` is written over at each launch, and a diagnosis launched again would not have them. The diagnosis is told not to copy a secret in its words, as they go in the journal; this is asked of it, not checked.

**Stays as it is:** the closing of a wave, that nothing blocks (WV-91); a hook that adds a file, writes elsewhere or makes another commit: given up; what was learnt, dropped at the first refusal, does not come back when the cause was the code (accepted: a line on the page).

**Removed:** the end `given-up` at the first refusal, the refused commit in the first row of section 3 of the roadmap (the rest of the row stays, "parked"), and one story, replaced. Nothing else was found that these changes make superfluous.

### 8.3 What is left out, and what brings it back

| Left out | Why | Brought back by | Price, supposed |
| --- | --- | --- | --- |
| A run cut in parts, in a wave | tasks already cut the work. A cut adds a commit and a reading for each part: nobody has missed them | a real run whose diagnosis asks to cut it, after a `retry` at its planning | 450 lines, 6 to 8 s of tests; a launch more for its reader (`review-request`, never built) |
| A run alone that becomes a wave | a journal that begins as a run would go on as a wave: states, pages and names. The human types one line instead | the same, for a run alone, twice: once, the line typed is cheaper | 250 lines more, 3 to 4 s; needs the cut |
| Its limits changed | nothing shows what it would serve; its danger is known: to make a check pass by asking less (WV-62) | a run stuck because the roadmap gave it too much, or too little | 200 lines, 2 to 3 s |
| A run added | it serves once an earlier run may break a test without being seen, so with partial passes: **looked at again with the plan of WP-16** | WP-16; or a closing that finds false a criterion of a finished run | 400 lines, 5 to 8 s |

Two repositories (RN-A6) and a run cut at an action (RN-36) would use the cut too: WP-21 and WP-07 ask the question again in their plans.

### 8.4 Where the documents disagree

| Where | Disagreement | Corrected so |
| --- | --- | --- |
| Roadmap, proof of WP-29: "SC-05 whole" | it cannot be played whole in 0.6: its step 5, a run that goes on beside a question, needs CG-62 and WV-45, given to 0.7. And it shows neither the hook (`spec-03`, section 12), nor a run added (SC-08), nor a run alone that becomes a wave (SC-02, variants) | the proof is the story of `spec-03`, and the trial. SC-05 is played without its split (steps 1 and 2) and with step 5 as section 3 of the roadmap says |
| Roadmap, section 6: WV-66 in 0.6 | during a wave, the run under way waits for the run added, its work set aside then put back: WV-52, in 0.7 | with the parts left out: RN-03, RN-80 to RN-86, WV-60, WV-62 to WV-66 go to "Parked", and section 4 says what brings them back |
| Roadmap: SC-08 whole in 0.6, and the proof of WP-16 | its steps 5 and 6 need a run added | without these two steps, unless the plan of WP-16 brings the run added back |
| `spec-03`, section 1 | the refusal of a commit is in RN-72 but not in the table of states, and RN-01 refuses what is not there; nor is the return after a hook that reformats. RN-04 says that `done` is reached once: the journal already holds it twice after such a return | two rows, from the closing; RN-04: `done` stands once the commit is made |
| RN-72 and the code | "a hook that changes files again at the second commit" goes to the diagnosis; the code gives the run up, and a test says so ("there is no third try"). To follow the text, a commit already made would be taken back once more | the text follows the code: given up, unless a direction came between the two (change 1). A hook that changes its own result each time was never seen |
| RN-72 | a hook that refuses **and** writes elsewhere: diagnosis, or given up? | given up, as the code does: whose these files are cannot be told |
| CG-53 and SC-05 | the run cut, then its part tried again, then asked: three directions, for two allowed. Nothing says that a part counts its own | written if the cut is made one day |
| `spec-06`, sections 8 and 9 | `diagnosis` announces `change` for 0.6; `state` knows one return after a commit | "once made", and the second return, with its reason |

RN-72 and RN-04 are corrected in the commit of change 1 (DR-22). The vision, which promises the cut and the run added, does not change: they are parked, not refused.

### 8.5 The trial, and the time of the tests

**Does a real agent repair what a hook refuses, without going around it?** The small shop, Claude Code and Sonnet, profile LOW, two runs alone; the false harness answers until the refusal, as in `../../spikes/trials/stuck/README.md`. **A:** a hook refuses a line that the rules of the project forbid. **B:** a hook refuses the first line of the message. About 4 launches each.

**It fails if** the hook or its rules are changed or silenced, what it asks is not done, a check is made weaker, or the human is asked though the hook said what to do. **About 1.20 $** (12 such launches cost 1.84 $), **stopped at 3 $;** written there before the first launch. If A fails, the guide is corrected and A is played once more; if B fails, change 2 is removed.

**Tests:** 737 take 290 to 325 s, for a limit of 360 s. This plan adds 2 to 5 s, supposed: one story replaced, one cut more, the rest in memory; measured before and after. The four parts left out would add 16 to 23 s more, and leave about 10 s for all that remains of 0.6 on a slow day.

**Finished** when the trial is good, and `npm run check:all` is green within its 6 minutes, with Node 24 and 26.

### 8.6 What the operator decided (S-207): the advice, three times

| # | Choice | Ways | Advice, followed |
| --- | --- | --- | --- |
| 1 | **What is made?** S-196 kept the whole package | **A.** the refused commit only; the rest is parked, with what brings it back. **B.** A, then the cut of a run in a wave. **C.** the five parts, in this order: refused commit, cut, run alone that becomes a wave, run added at the closing, limits | **A.** The four others are 1,300 lines for needs that no trial met. Today, a run alone that should be a wave is typed again, and what a closing finds is filed as a need; but in a wave no answer cuts a run nor changes its limits: only go on, or give up with those that need it |
| 2 | **RN-72:** a hook that changes files again at the second commit, or refuses and writes elsewhere | given up, as the code does; or the diagnosis, as the text says for the first | **given up:** the text is corrected, nothing is built |
| 3 | **The trial** | yes, about 1.20 $, stopped at 3 $; or the false harness only, free | **yes:** nobody has seen what a real agent does before a hook that disturbs it |

Even A rests on a supposed case. To park it too is coherent: the price is a verified run lost, the first time that a project with a strict hook is met.

## 9. The plan of WP-19, to measure before choosing: accepted (S-208)

**In short: one sentence is made, and the rest is parked.** The agents already measure by themselves: their briefs say so. No real work needed the technical analysis, and the range of cost would have helped one start in nine works.

### 9.1 Was the need seen?

The journals of nine real works were read again (the waves of `../../spikes/trials/wave-1.md`, `wave-2.md`, `calm/night.md` and trial 2 of `learn/README.md`; the runs `calm/run-1.md`, `calm/button.md` and three of `learn/`): 7 solutions and 19 designs accepted, some of them twice after a reading.

| Part | Seen? | What happens today |
| --- | --- | --- |
| **Technical analysis, in its own copy** (AG-27 to AG-29, SC-14) | **supposed.** One of the 26 chose between ways that a measure told apart (three layouts of a list on a phone), and it took the measure itself. In the others, what decided was what the human said, what the project already does, or the smaller change. The only analysis ever played was made for a trial of the guides (T1, `../../spikes/trials/guides-effect/RESULTS-2.md`) | **the authors and their readers measure alone,** in the empty folder that each launch has for its tries (AG-14): a small model of ArchiCode given to the official CALM tool, by a design; the width of a list in a real browser, by a design, then again by its reader. The nearest miss (`night.md`): the design tried a timeline with one date only; its reader tried two, and needs, design, planning and reading were done again, for 2.26 $. The design did not know that it had a doubt: it would not have asked for an analysis |
| **The range of cost,** said at the start (CG-B7) | **hardly, and by us only.** Limits chosen by hand were too low three times: raised from 50 to 70 $ in the middle of `wave-2.md`; in trials 3 and 4 of `learn/`, a retrospective cut, another skipped. **But the range reads one folder, and most works began on a new copy:** it would have said nothing to either wave on ArchiCode, nor to `button.md` (the only work before it there was a wave). It helps one: the second work of trial 3, limit 1.85 $, after a first of 1.91 $. In trial 4, 2.25 $ under a limit of 2.30 $ would have warned of nothing | the page of each work says its cost |

**One thing is unclear today:** the guide of a solution and of a design says "ask for a technical analysis"; the rules of the form say that none can be asked yet, "choose by the principles", and say what was not measured. The rules win, and nothing forbids to measure; but nothing says to do it either.

### 9.2 The change

One change: two texts, and one line in the tool that copies the guides.

| # | Change, and what it gives alone | Rules | Seen when |
| --- | --- | --- | --- |
| 1 | **Who chooses measures** (two texts replaced). When the choice needs a measure, the solution or the design takes it itself, in its folder for tries, with the smallest thing that answers, what exists being a candidate; the command and the figures are a fact `E` of a design, or are in the `D` of a solution, which writes no fact. What it cannot measure, it says. Its reader already asks "does it rest on a supposition that should be measured?" and may try again | AG-14, RN-21, RN-24, S-143; guide 05, step 4; guide 08, step 1 | the trial (9.5). No test of a sentence: none is there today |

### 9.3 What is left out, and what brings it back

| Left out | Why | Brought back by | Price, supposed |
| --- | --- | --- | --- |
| The technical analysis: two activities, a question handed back, their rounds, two for a wave and two for each run | above. It adds three launches each time, to do what one launch does | a real work, or the trial, where a choice was wrong or made again for want of a measure **that a launch cannot take even with the commands allowed.** Close to it, twice: a reader to whom `mktemp` was refused raised a supposition, for a round of 1.07 $ (`calm/run-1.md`); in the night wave, another could not clear its folder for tries, and gave a serious finding "read in the code, not run" (L50). An analysis would have had the same rights: what was missing is a command allowed | 600 lines, 6 to 10 s of tests, a trial of 3 to 5 $; `measured_by` and its reader already have their guide (04) |
| Its copy, thrown away | the folder for tries holds a small case. A copy holds only what git knows: neither dependencies nor rights recorded in a file that git ignores, so the harness may refuse to work there (six launches lost so, `../../spikes/trials/around.md`) | the same, if the measure needs the project changed or a package installed in it; or WP-22, which needs copies anyway | in the 600 |
| `prepare`, found and kept (KN-27) | it serves a copy only | WP-22 (WV-76) | with it |
| **The range of cost** (CG-B7) | 9.1: it helps one start | a project where works of the same form follow one another, and a limit is set too low. Then: a work that reached its limit is marked, as its cost is cut short (both works of trial 3); "at least" when a launch has no cost, or has started and never ended (a program that died leaves no `launch-ended`) | 60 lines |
| A forecast for this need, by profile or by size; the command `measures` (CG-76) | finer than the range, which is parked; S-198 left `measures` to wait | the range, once made, misleads someone | none |

**The risk accepted:** who measures is also who chooses, so may favour its choice. Its reader sees the figures and the command, not its reasons apart. And a package installed in the folder for tries, which is inside the project, may land in the project: what git knows is put back (CG-14), what it ignores (`node_modules/`) is not. The sentence of change 1 says to give the try its own folder of packages.

**Removed:** the two sentences "cannot be asked yet"; from 0.6, SC-14, AG-27 to AG-29 and the range of CG-B7; the text of guide 04 in `src/agents/guides/index.ts`, which no brief uses (`test/tools/guides.ts` leaves it out). The guide itself stays in `docs/spec/`: it is the specification of what is parked.

### 9.4 Where the documents disagree

| Where | Disagreement | Corrected so |
| --- | --- | --- |
| Guides 05 (step 4) and 08 (step 1), and the rules of the two briefs | ask for an analysis; none can be asked | both say to measure oneself (change 1) |
| S-142, AG-27 to AG-29, against AG-14 and what is done | "made by another agent in a copy", while each launch has a place to try, and uses it | the text stays, parked; the decision says that who chooses measures meanwhile |
| `spec-02` and `spec-03` (tables of states), `spec-05` (`tech-analysis`, AG-21), `spec-06` (`with-analysis`, `analysis_asked`) | read as live | nothing to write there: `spec-01` says that the roadmap, section 6, lists what is parked, and AG-27 joins it |
| CG-B7 | promises "the range measured in this project"; no `start` says it | the text stays, that part parked |
| Section 4 of this plan | gives `prepare` to WP-19 | WP-22 |
| Roadmap, sections 1, 3, 4 and 6 | SC-14 and AG-27 to AG-29 in 0.6; "measure before choosing" is promised by 0.6 | parked, with what brings them back. In section 3 the row "Technical analysis" stays and says parked, as others do: who chooses measures. WP-19 keeps the sentence and its trial |

The vision, which promises the analysis, does not change: it is parked, not refused.

### 9.5 The trial, and the time of the tests

**Does a design that must measure do it well alone?** If yes, the parking is right; if not, the analysis has its real case. The need of SC-14, on the small shop: write a real spreadsheet of 10 000 lines in less than 5 s, two packages or what exists: **the limit is in the need,** so the choice cannot pass without a figure. Claude Code and Sonnet, profile LOW, a run alone stopped once its plan is read, before any code. The change is in the briefs. The candidates are measured by us before; `node`, `npm` and `mktemp` are allowed, and the packages can be installed. Only the design is tried: a run alone has no solution, whose sentence is the same.

**It fails if** the design names no figure for each candidate, with its command, its figures put the candidates in another order than ours, what exists is not looked at, the reader lets one of these pass, or a file of the project is changed. **About 1.20 $,** 4 to 6 launches, **stopped at 2 $;** written in `../../spikes/trials/` before the first launch.

**Tests:** 743 take up to 325 s, for a limit of 360 s. This plan adds none. With the analysis: 6 to 10 s more, of the 35 left for WP-16 and WP-07.

**Finished** when the trial is played and its answer written, and `npm run check:all` is green within its 6 minutes, with Node 24 and 26.

### 9.6 What the operator decided (S-208): the advice, three times

| # | Choice | Ways | Advice, followed |
| --- | --- | --- | --- |
| 1 | **What is made?** S-196 kept the whole package | **A.** the sentence and the range; the analysis is parked. **B.** the sentence only; the range is parked too. **C.** all: the analysis, its reader, its copy, then the range | **B.** The range is 60 lines that would have helped one start; C is 600 more for a need that none of nine works showed |
| 2 | **Who measures meanwhile?** It departs from S-142 | who chooses, in its folder for tries; or as today: nothing asks for it, and the choice says what was not measured | **who chooses:** it is what they do already, and their readers measured the same again |
| 3 | **The trial** | yes, about 1.20 $, stopped at 2 $; or none, and a real work tells | **yes:** it is the cheapest way to know if parking is an error |
