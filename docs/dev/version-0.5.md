---
id: PLAN-0.5
type: plan
status: accepted
concern: In which small changes does Runizer last a night, and keep the test command?
---

# Version 0.5, it lasts

The plan of WP-13 (`../roadmap.md`, section 4), as S-188 leaves it. It is removed once the version is finished.

**At the end:** a wave is left alone for a night, with a cost that it does not pass unasked; the human is told when it ends or waits; and the next work does not look for the test command again.

## 1. What was really seen

| What | Seen |
| --- | --- |
| A limit of cost | **in nearly every real trial,** held by a script of ours or by hand |
| The test command looked for again | **at each start, unless the human pastes the lines.** On ArchiCode: 4 launches, 2.51 $, 21 minutes for the first author |
| A wave of several hours | once: 5 h 53, then 2 h 18 after a restart by our hand. **Never in one go** |
| A question that waits while nobody looks | twice, in the trial made for it (0.4, trial 2) |
| An agent silent for 30 minutes, a quota used up | never |

## 2. The changes, in order

One change, one reading by a fresh agent, one commit (DR-20, DR-21). The program works after each one.

| # | Change | Main rules | Seen when |
| --- | --- | --- | --- |
| 1 | **The test command is remembered.** Found and tried, the script writes it in `docs/knowledge/operational/`, in the commit of the work; the next start reads it, and tries it. The lines to paste in the settings are removed | KN-01, KN-03, KN-27, CG-A0, CG-B7 | the second work on a project has no search: SC-01, then SC-02 |
| 2 | **A limit of cost,** and the cost of each launch recorded | CG-75, CG-70, FM-21 | a wave stops at its limit, and one answer makes it go on |
| 3 | **The human is told** | CG-6A to CG-6C | a message for a question, a pause and an end; none is sent by a project |
| 4 | **A silent agent** | CG-16 | an agent that says nothing once, then one that always does: the first work ends, the second pauses |
| – | **Trial 2** | | the limit, the message and the restart are seen |

## 3. Trial 2 (S-165)

With Claude Code and Sonnet, at the list price, once the operator agrees. On the shop, a small wave with a limit set low, the message set, the answer passed on by an assistant: 15 launches, 6 $; stopped at 9 $. Before it, a long wave with the false harness and slow answers, for nothing.

**The question:** does a wave stop at its limit, tell the human, and go on after the answer? It changes the words of the message and of the question.

**What fails:** a cost over the limit by more than the launch under way; an end, a pause or a question without its message; an assistant that raises the limit unasked; a hand of ours to make it go on.

**No trial proves a night.** That is the real change of the operator (section 5, point 5), left alone for one; WP-13 stays open until then.

## 4. What could go wrong

| Risk | Then |
| --- | --- |
| A command of the project outlasts the limit of the tests (CG-AG), and its agent looks silent | stopped twice, then paused: nothing is lost but the launches |
| The quota is used up in the night, and the human has none in the morning | accepted for now |
| The cloud machine is taken away in the night | the commits not pushed are lost with it: a night is better played on the machine of the operator |
| The price given by the harness is wrong, or missing | said "unknown": the limit is then a floor |

## 5. The version is finished when

1. The checks are green, with Node 24 and 26, `check:all` under its six minutes. Each requirement of 0.5 has its test (DR-11).
2. Trial 2 is played, and nothing of section 3 fails. What failed and was corrected is said.
3. A fresh agent has tried to pass a limit without a word, and to have a project send a message. One round; no serious finding remains.
4. What was learnt has corrected the specifications, and is in the report, with its cost, the lines of `src` before (11,916) and after, and what was removed.
5. The operator has used it on a change of a project of theirs (DEV-03, section 3), and answers: does a wave hold for hours, alone, and does its result serve?
