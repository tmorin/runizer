---
id: PLAN-0.5
type: plan
status: accepted
concern: In which small changes does Runizer last a night and keep what it learnt, and what is left out until it is missed?
---

# Version 0.5, learn and last

The plan of WP-13 and WP-08 (`../roadmap.md`, section 4). It is removed once the version is finished. Challenged once by a fresh agent, and corrected.

**At the end:** a wave is left alone for a night, with a cost that it does not pass unasked; the human is told when it ends or waits; and the next work receives the few things that the one before learnt.

## 1. What was really seen

From the reports of the trials (`../ana/`, `../../spikes/trials/`); the journals of the large ones were not found on this machine.

| What | Seen |
| --- | --- |
| A limit of cost | **in nearly every real trial,** held by a script of ours or by hand; raised by the operator in the first wave of WP-27 and in the wave on CALM |
| The test command looked for again | **at each start, unless the human pastes the lines.** On ArchiCode: 4 launches, 2.51 $, 21 minutes for the first author |
| A wave of several hours | once: 5 h 53, then 2 h 18 after a restart by our hand. **Never in one go** |
| A later work that lacked what an earlier one had learnt | **never looked at:** no trial made two works on the same project. Inside a wave, the runs already hand over what they did |
| A question that waits while nobody looks | twice, in the trial made for it (0.4, trial 2) |
| An agent silent for 30 minutes, a quota used up | never |
| A criterion or a fact lost because the script does not run the commands of agents | never: tests and readers were enough. The only criterion "not observed" lacked a tool of the machine |

**So the limit of cost and the test command answer a need that was seen; the rest of learning is still supposed.** This is why the night comes first here, unlike the roadmap.

## 2. One idea: learn once, at the end, and give it all

The specifications learn in two places, with four kinds of item, eight operations, two states, an index and a table that says who receives what. It is made for 150 items. We have none. **Eight choices make it smaller. The operator is asked for each one, and for one before them:** the learning of changes 5 and 6 may not be needed. Trial 1 informs; the operator then decides to make them, or to leave `docs/knowledge/` to the test command.

| # | Written today | Instead | What is lost |
| --- | --- | --- | --- |
| **1** | Each run of a wave has its retrospective, and the closing another (S-4, RN-60 to RN-65) | **one, at the end of the work:** the closing of a wave, or a run alone | inside a wave, a run receives what the ones before did and advise, as today, and not a checked item. Saved: one or two launches for each run |
| **2** | Facts, rules, decisions, references to documents | **facts and rules.** The choices are already on the pages kept in `.runizer/waves/`, with what was set aside | a later design is not handed the old choices: it has to open these pages |
| **3** | An index, the items chosen by family and phase, those that the planning names (KN-02, KN-40, KN-41) | **every agent receives everything, 200 lines at most.** Full, nothing enters before something leaves | about a cent for each launch when it is full (supposed); a large project will want more: the index comes back then |
| **4** | Eight operations; documents of the project corrected too, the instruction files for agents among them (S-57) | **add, correct, remove.** To join or to shorten is to correct one and to remove the other | a document already false before the work stays false; those that the work makes false are corrected by its tasks, as today |
| **5** | The human confirms items by a command, in a terminal, an edit by hand not being enough (S-55); their words grow old after 180 days (S-56) | **the human edits or removes the file, and that is all.** An agent never corrects nor removes a rule: it says on the page what it would change | nothing tells what the human has looked at; an old rule is not pointed at |
| **6** | A command written by an agent is judged, then run by the script (CG-1A, RN-12) | **still not run.** The evidence of an item is a passage found in a file, or the words of the human | what only a command shows does not enter knowledge, but the test command |
| **7** | Limits of cost and duration, an estimate compared before the first run, a closing without agents when a limit is reached, a limit raised only from a terminal (S-45), an assistant asking only what authorises nothing (S-101) | **a limit of cost only; reached, an ordinary question:** go on up to a new amount, or give up. The assistant may pass the answer on, and the page says so | an assistant could raise it alone: it is told never to; with a limit this was never tried, and in trial 2 of 0.4 it chose an option itself, and said so. The closing goes a little over: 0.73 $ in the wave on CALM |
| **8** | A pause before the quota is used up (S-82) | **not now:** its threshold needs a quota almost used up, never seen. The pause once it is used up exists, and goes on alone | the night may take the whole quota of the human. The raw output of the harness keeps the share used: the threshold is chosen from it |

**Each of the 52 rules of 0.5 has one fate:**

| Fate | Rules |
| --- | --- |
| **stay,** most written again, shorter (30) | CG-16, CG-6A to CG-6C, CG-68, CG-75, WV-94, RN-04, RN-61 to RN-63, KN-01, KN-03, KN-10, KN-12, KN-13, KN-20 to KN-24, KN-26, KN-27, KN-30, KN-36, KN-40, KN-42, KN-43, KN-52, AG-26 |
| removed (11) | WV-14, WV-34, RN-60, RN-64, RN-65, KN-04, KN-31, KN-32, KN-37, KN-53; AG-25, that came from 0.4 with nothing made: the diagnosis, a fresh agent, already judges whether the human is asked (CG-61). With it go the activity `review-request` and its guide |
| to 0.6, **only if missed** (11) | CG-1A (its part on other commands) and RN-12; CG-67, with what cannot be undone (WP-07); KN-02, KN-11, KN-33, KN-34, KN-41, KN-44, KN-54, WV-26, with WP-18 |

The simulated model that plays the facts of `spec-08` (HA-02) goes from WP-13 to 0.8, with the second harness: until then, a change of Claude Code is seen by the real trials only.

**Of 0.6,** KN-25, KN-38, KN-50, KN-51 and KN-55 go with choices 2, 3 and 5; KN-30 loses its counts, that were for KN-44.

**If the operator refuses a choice,** the rules of its line come back, and one change is added for them.

## 3. The changes, in order

One change, one reading by a fresh agent, one commit (DR-20, DR-21). The program works after each one.

| # | Change | Main rules | Seen when |
| --- | --- | --- | --- |
| – | **Trial 1,** the real try of what 0.4 delivered (section 4) | | before any code |
| 0 | **The specifications first** (DR-22): one decision for the choices accepted, that changes S-4, S-37, S-45, S-55, S-56, S-57 and S-101, and postpones S-82; the rules above, and those that cite them; SC-01, SC-06, SC-12; the roadmap; the vision, where it shows the retrospective of each run | all | `roadmap.py` agrees; a fresh reader finds no rule against another |
| 1 | **The test command is remembered.** Found and tried, the script writes it in `docs/knowledge/operational/`, in the commit of the work; the next start reads it, and tries it as it does one from the settings | KN-01, KN-03, KN-27, CG-A0 | the second work on a project has no search: SC-01, then SC-02 |
| 2 | **A limit of cost,** `limits.cost` in the settings, or tighter at the start. The figure is that of the harness, **now recorded for each launch**, against CG-70 and FM-21 which compute it from the tokens: a table of prices would be ours to keep. Unknown is said, never zero. Compared before each launch; reached, a question | CG-75, CG-22, CG-70 | a wave stops at its limit, and one answer makes it go on |
| 3 | **The human is told.** A command that they set for their account, called when a question opens, when the work pauses and when it ends; ten seconds at most, and its failure changes nothing | CG-6A to CG-6C | a message for each of the three; none is sent by a project |
| 4 | **A silent agent.** 30 minutes without a step: it is stopped with all that it started, undone and launched again, as after a cut (S-187). The second time at the same place, the work pauses, and says it | CG-16 | an agent that says nothing, then one that always does: the first work ends, the second pauses |
| – | **Trial 2,** a short wave with a limit | | the limit, the message and the restart are seen |
| 5 | **Knowledge is read.** The items of `docs/knowledge/`, those that the human writes by hand included, go to every agent; one whose quoted passage is gone is marked doubtful; a file with a wrong form is named at the start and not given. No agent changes them on the way | KN-03, KN-13, KN-20, KN-40, KN-42, KN-43, KN-52 | the human writes "amounts are in cents", and the next work receives it |
| 6 | **Knowledge is written,** once, at the end: one launch more for each work, two if there is something to write. One agent gives operations, usually none; another reads them only if there are some; the script checks the evidence, applies, and lists them on the page and in the commit. What is refused is dropped and noted. A rule that loosens a protection is never written: it is filed as a need | KN-10, KN-12, KN-21 to KN-24, KN-26, KN-30, KN-36, CG-68, WV-94, RN-04, RN-61 to RN-63, AG-26 | SC-12, its waves 1 to 3 |
| – | **Trial 3,** does it serve? | | WP-08 is finished |

**Removed on the way:** the lines to paste in the settings at the end of a work; from the guide of knowledge, what the choices drop.

## 4. The real trials (S-165)

With Claude Code and Sonnet, at the list price. **About 13 $ supposed in all. The agreement of the operator is asked before each one.**

| Trial | The question | What is played | Price supposed | What the answer changes |
| --- | --- | --- | --- | --- |
| **1. Before change 0** | does a real agent do again what `pause` undid (S-187, never played with one), what does a second work look for again, and does the harness already give it what `CLAUDE.md` says? | on the shop, through an assistant that has only `--help`: a small run, stopped once by `pause`, its branch merged; then a second one in the same part of the code | 14 launches, 3 $; stopped at 5 $ | what is missing in 0.4; whether changes 5 and 6 are made, or only 6 |
| **2. After change 4** | does a wave stop at its limit, tell the human, and go on after the answer? | on the shop, a small wave with a limit set low, the message set, the answer passed on by an assistant. Before it, a long wave with the false harness and slow answers, for nothing | 15 launches, 6 $; stopped at 9 $ | the words of the message and of the question |
| **3. After change 6** | does what is learnt serve, and is it worth its price? | first the last step alone, on the accepted results of trials 1 and 2; then the second work of trial 1 again, from the same commit, with what was written | 11 launches, 4 $; stopped at 6 $ | the guide of knowledge; the limit of 200 lines; whether change 6 stays |

**No trial proves a night.** It is the real change of the operator (section 6, point 5), left alone for one: the only price worth paying for it, and WP-13 stays open until then. Wave 2 of the roadmap is not played here.

**What fails, written before the first launch:**

- **1:** the work stopped does not end as the other; somebody who was not there cannot say from `status` what to type.
- **2:** a cost over the limit by more than the launch under way; an end, a pause or a question without its message; an assistant that raises the limit unasked; a hand of ours to make it go on.
- **3:** an item false, true of any project, or already said by the code or the README; the second work looks again for what an item told it; a reader or an agent skips a check because of an item.

One better result proves nothing: trial 3 can show that knowledge harms or weighs, hardly that it helps.

## 5. What could go wrong

| Risk | Then |
| --- | --- |
| A command of the project lasts more than 30 minutes, a build for instance, and its agent looks silent | stopped twice, then paused, with its name: nothing is lost but the launches. |
| The quota is used up in the night, and the human has none in the morning | accepted for now (choice 8). |
| The cloud machine is taken away in the night | the commits of the runs done are lost with it, as nobody pushed them. a night is better played on the machine of the operator |
| The price given by the harness is wrong, or missing | the page and the question say "unknown" for these launches: the limit is then a floor, not a ceiling |
| Something false is written, and every later agent believes it | another agent has judged it, its evidence is found by the script, it is in the commit that the human reads before the merge, and no agent may skip a check because of it (KN-43) |

## 6. The version is finished when

1. The checks are green, with Node 24 and 26, `check:all` under its six minutes. Each requirement that stays in 0.5 has its test (DR-11).
2. The trials are played, and nothing of section 4 fails. What failed and was corrected is said.
3. A fresh agent has tried to make it say or keep something false: a limit passed without a word, an item with a false evidence, a rule that loosens a protection, a message that a project could send. One round; no serious finding remains.
4. What was learnt has corrected the specifications, and is in the report, with its cost, the lines of `src` before (11,916) and after, and what was removed.
5. The operator has used it on a change of a project of theirs (DEV-03, section 3), not done for 0.4 either, and answers the question of the roadmap: does a wave hold for hours, alone, and does its result serve?
