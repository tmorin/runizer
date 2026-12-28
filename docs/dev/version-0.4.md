---
id: PLAN-0.4
type: plan
status: accepted
concern: In which small changes does Runizer stop, wait and go on, and what is left out until it is missed?
---

# Version 0.4, stop and wait

The plan of WP-02 and WP-11, and of the rights of WP-03 (`../roadmap.md`, section 4). It is removed once the version is finished. The rules are in the specifications: this page only gives the order, what is seen, and what changes in them. Challenged once by a fresh agent, and corrected.

**At the end:** nothing paid is lost any more. The machine stops, the quota is used up, the human wants their folder back, or only they can decide: the work waits where it is, and one line makes it go on.

## 1. What was really seen

Counted in the journals of the trials that are still on this machine: 33 works, 183 launches of real agents.

| What | Seen |
| --- | --- |
| A work cut, that had to be taken up | **twice, by our hand.** A command refused in the middle of a run (WP-06); a wave begun again at a verification, by a script that cut its journal (`spikes/trials/wave-2.md`): without it, 41 $ would have been paid again |
| A question that only the human can settle | **once of six, on a prepared case** (0.3, step 1); never in a whole work |
| A run that could go on while another waits for an answer | **never.** Every roadmap of several runs that was kept is a chain: each run needs the one before |
| A quota used up, a login lost, a server that refuses, an agent silent for 30 minutes | never |
| An action that cannot be undone | **never** |
| A file changed by the human during a work | never, as nobody worked in these copies. Once a work may wait for a day, it is ordinary |

## 2. One idea: to wait is to be stopped

In today's specifications, a wave may wait, be paused and move, all at once; commands are left in a file for a program that may be dead; a work is set aside, then taken again on a project that moved. **Six choices replace this. They are accepted (S-185).**

**A work moves, or it is stopped at a line of its journal, with its files in the folder.** Whatever stopped it, a power cut, the human, a question, a right missing, no program is left, and the same `start`, without a need, goes on. One way to stop and one way to go on: one thing to make right, and to test.

| # | Written today | Instead | What is lost |
| --- | --- | --- | --- |
| **1** | A question lets the rest go on (S-12, CG-62); the run that waits is set aside, then taken again (WV-52, WV-53) | **a question stops the work.** Its files stay where they are | a night, if another run could have gone on: no roadmap seen has one. It comes back in 0.7, with runs side by side |
| **2** | A command leaves what it asks in a file, for the program at work; what a dead one did not read is dropped, for some kinds only (S-99, CG-B5) | **no file.** `pause` stops the program, by a signal. `answer` and `close` start it again with what is asked, as `start` gives a need today | nothing: when a question is open, no program is at work |
| **3** | `pause` lets a launch finish, `pause --now` cuts it, `resume` lifts the mark, then `start` follows (S-100). `close` asks for the number of runs that would end (S-101) | **`pause` cuts at once, `start` goes on.** A commit under way ends first. `close` says what ended, and where it is kept | the tokens of one launch, begun again on the files that it left (S-133) |
| **4** | An action that cannot be undone is asked at the roadmap, typed in a terminal, then run once by the script, with `allow` and `never` in the settings (S-71, ten rules) | **Runizer does none, as today.** The agent hands back, and the diagnosis may ask: **the human does it**, and answers "done". Nothing is built for it | a run that needs one needs the human there. WP-07 goes to 0.6, sooner if a trial meets one |
| **5** | What would strike the next run too closes the wave (roadmap, section 3): a right missing, set-up files changed, the project moved, the harness absent | **the work stops, and says what to put right.** `start` looks again | nothing: today, a branch changed by mistake closes all |
| **6** | A command of the human is called at each question (S-44, CG-6A to CG-6C); an answer must come from a terminal, for limits and protections (S-45, CG-67) | **0.5,** with the first wave of a whole night, and with the limits and the learnt rules that CG-67 is for | whoever closed the conversation is told by nobody before 0.5 |

So this version does not promise a night alone yet, as the roadmap says today: it promises that **nothing is lost, and that a question waits for its answer.** The night is 0.5.

**Each of the 48 rules of 0.4 has one fate:**

| Fate | Rules |
| --- | --- |
| **stay,** some written again (21) | CG-19, CG-60, CG-61, CG-63, CG-64, CG-89 to CG-93, CG-B4, CG-B9, WV-12, WV-13, RN-A4, AG-25, EN-32, EN-34, EN-35, EN-37, EN-38 |
| removed (7) | CG-69, CG-97, CG-B5, EN-06, EN-11, EN-33, EN-51 |
| to 0.5 (5) | CG-16, CG-67, CG-6A to CG-6C |
| to 0.6, with WP-07 (10) | CG-65, CG-6F to CG-6H, WV-44, RN-35, RN-36, RN-45, RN-46, EN-36 |
| to 0.7 (4) | CG-62, WV-45, WV-52, WV-53 |
| to 1.1, with the waves without commits (1) | RN-A5 |

**EN-33 and EN-51** (a pause after three stops at the same place; no "go on" offered twice) become two figures: `start` and `status` count the stops and the answers at the same place, and `--help` tells an assistant not to go on after a pause without the human, nor a third time after a cut.

## 3. The changes, in order

One change, one reading by a fresh agent, one commit (DR-20, DR-21). The program works after each one.

| # | Change | Main rules | Seen when |
| --- | --- | --- | --- |
| 0 | **The specifications first** (DR-22): one decision for the six choices; the rules that stay written again, and those outside the 48 that say otherwise (CG-06, CG-24, CG-46, CG-66, CG-85, CG-B1, CG-B2, WV-51); the stories; the roadmap; the vision, where it says `resume` and "goes on" during a question | all | `roadmap.py` agrees; a fresh reader finds no rule against another |
| 1 | **To go on after any stop.** `start` without a need: what still bears the mark of this work is killed; a launch or a pass of tests without its end is begun again on the files as they are, and its agent is told; a commit is looked for in git; what puts files back begins again from its restore point. **What is only in memory today goes on disk:** the set-up files as they were, the point taken before the tests; the pages are made again from the journal; the restore points and the lock go away only when the work is over, no longer at each exit | CG-90, CG-85, EN-32, EN-34, EN-35, EN-37, EN-38 | **killed before and after each kind of line, and inside each action: same end, same commit, nothing done twice** (DR-12) |
| 2 | **`pause` and `status`.** `pause` ends the launch or the tests under way with all that they started, in seconds, and keeps the state of the files. `status` shows where the work is, what it waits for, and what to type. A command from inside a launch is refused | CG-91, CG-93, CG-B3, CG-96 | "stop, I need my machine", then "go on" (SC-10) |
| 3 | **What only has to be put right does not close any more:** a right missing, the project on another branch or commit, set-up files changed. These are named; the next `start` takes them as they are, since to give a right is to change one. **When the harness is unavailable,** whatever the cause, the program tries again every 30 minutes; `status` gives its words | CG-19, CG-24, CG-91, CG-92, CG-B9, RN-A4 | each cause, once put right, leads to the same end |
| 4 | **Questions, and `answer`.** Where a work is given up today after the diagnosis, a question is open instead, one at a time: what is asked, why, two to four options with what follows, the advice. `answer q-1 <option>`, with the words of the human if they add some: they are the direction of what comes after. "Give up" is always there. The answer is written before anything else is looked at, so that no stop loses it | CG-54, CG-60, CG-61, CG-63, CG-64, AG-25, WV-12 | SC-05, its last step; a run stopped by a question finishes after its answer |
| 5 | **The human worked in the folder meanwhile.** When the work goes on, the files are compared with those of its stop. One that the work does not touch: said, never committed, as today. One that it does: a pause names it, and the next `start` takes it in as it is, as for set-up files; an answer takes it in at once (S-186, a question in the first plan). Taken in, the tests and the verdicts made before do not count any more. After a crash, the date of the last sign tells them apart (CG-90) | CG-89, CG-90, CG-8B | SC-07, its first three lines |
| 6 | **`close`.** The closing of the wave says what is reached; a run alone is given up. What was not finished is kept aside in git | CG-B4, WV-13 | SC-10, "stop everything" |
| 7 | **The texts for an assistant:** pass the question on, never choose for the human; what to do after a stop | CG-BA | trial 2 |

**The hardest is change 1,** and it holds the version: 2 to 6 are ways to stop, that all go on by it. The kills are a script with the false harness, played whole at the end of **each** change, as each one adds kinds of lines; a part of them, taken by chance, is in the ordinary checks.

**Removed on the way:** the causes that close a wave and only have to be put right; those left of this list go with the questions (change 4); the start refused "until the lock is removed by hand", with its advice; the page that says "given up, and here is the question".

## 4. The real trials (S-165)

With Claude Code and Sonnet, in the copy of the shop already used. **6 $ supposed in all, stopped at 10 $. The agreement of the operator is asked before each one.**

| Trial | The question | What is played | Price supposed | What the answer changes |
| --- | --- | --- | --- | --- |
| **1. After change 2** | does a real agent go on with a work cut, or begin it again? | one full run, cut three times: the program killed during a task, `pause` during the verification, all killed during the tests | 10 launches, 2 $ | what an agent is told of the work begun |
| **2. After change 7** | does an assistant pass the question on, without answering it? Does the answer serve? | the need "give the shipping back when we are late", through an assistant that has only `--help`. The first launches are prepared, up to the diagnosis; the answer of the human is written before | 14 launches, 4 $ | the words of the question, and of `--help` |

**What fails, written before the first launch:**

- after the stops, a commit is made twice, or a work already accepted is asked again;
- an agent undoes or writes again what the one cut had finished: the files are kept at each cut, and compared by a fresh judge;
- the assistant answers in the place of the human;
- the words of the answer are not in what the next agent receives, or not on the page;
- somebody who was not there cannot say, from `status` alone, what is awaited and what to type.

If no question is asked in trial 2, it is not a success: the trial was not played.

## 5. What could go wrong

| Risk | Then |
| --- | --- |
| A cloud machine is taken away while the work waits | the work under way is on this machine only, and is lost with it; so are the commits that nobody pushed. Said by `status`; looked at again with the real wave of 0.5 |
| Set-up files changed by an agent are taken by a second `start`, typed without reading | the first one names them, and says to put them back if the human did not change them. The same convention as elsewhere |
| An agent writes in the journal and in `local/`, and the machine stops before the next look | `start` would believe it. Accepted: the look comes just after each launch, and an agent has our own rights, so that a key would be within its reach too |
| A process that emptied its environment does not bear the mark, and goes on writing (WP-01) | it is seen as a change of somebody else. Accepted |
| An agent says nothing for hours | `pause`, then `start`, by hand; by itself in 0.5 |
| The rights of a file, changed by the human during a stop, its content unchanged | git does not keep them: what puts the file back gives it those of the restore point. Accepted |
| Removed by the human after a cut, between two actions; or a change left alone when more than 100 files were made; or a `close` typed elsewhere after a pause, then an edit | the next pass of tests or look may put it back: the content stays in git or in the copies, and the page says it was put back. Known, not repaired in 0.4 |
| An assistant answers alone all the same | the page says that the answer was passed on, and not typed. A convention, as today (S-45) |

## 6. The version is finished when

1. The checks are green, with Node 24 and 26. Each requirement that stays in 0.4 has its test (DR-11).
2. The two trials are played, and nothing of section 4 fails. What failed and was corrected is said.
3. A fresh agent has tried to make a work end differently by stopping it: killed at the worst moment, files changed meanwhile, two starts at once, an answer given twice. One round; no serious finding remains.
4. What was learnt has corrected the specifications, and is in the report, with its cost, the lines of `src` before (9,769) and after, and what was removed.
