---
id: PLAN-0.6
type: plan
status: draft
concern: What is the least that lets a work receive the facts that the ones before it learnt?
---

# Version 0.6, its next package: what is learnt

The plan of WP-08 (`../roadmap.md`, section 4), in the full way chosen by the operator. This file is removed once the version is finished.

**At the end:** one agent writes facts about the project, another reads them, and every agent of the works that follow receives them. The human removes one by deleting its file.

**Seen once, in the trial of `../../spikes/trials/wave-2.md`** (its raw files, on this machine only): a plan refused, as two tests allow 50 elements at most, for 2.75 $ and 20 minutes. The page of the work of the day before said it, under "Met on the way". The line of the test would have been the evidence. That wave did not start from the branch of the first work: even with this package, it would have received nothing.

## 1. The design

| | |
| --- | --- |
| **When** | Once, at the end: in a wave, after the criteria are looked at again; in a run alone, once it is verified, before its last line. **Launched only if** something was met on the way, a reader refused something, an agent said that a fact is false (KN-43), or the passage of a fact is gone. **Never with** no commit to come, limit of cost reached, or work closed by the human |
| **The author receives** | what was met on the way, what the readers refused, the facts there are, those said to be false, and those whose passage is gone. It reads the project, and changes no file |
| **An item** | one fact in one file, `docs/knowledge/<family>/<name>.md`, in the form of `spec-06-formats.md`, section 5: a title, a short text, and its evidence, a file with the **passage quoted**. It says what is, never what to do |
| **It returns** | facts to add; facts to remove, each with why. To correct is to remove one and add another. Often nothing |
| **The script refuses** | a passage that is not both in the starting commit and in the files now: a work never proves its own fact; evidence taken from `.runizer/` or `docs/knowledge/`, or that is not a file; a name that is wrong, or of a file that is not one of these facts; more than 200 lines of 80 characters for all the facts. Asked once more (CG-15), then dropped |
| **The reader** | another agent, launched only if something is left. It opens the code around the passage, as words quoted prove no truth: does the code do what the fact says? Is an intention only guessed (KN-22)? Would an agent go wrong without it? Said elsewhere? An order in disguise? If removed, is it really false or useless? A serious finding drops that item; the others stay. No second round |
| **Written** | by the script, in the commit that is made anyway: that of the closing, or of the run. Refused, the commit leaves none of these files. A file of the human that is not committed, or that git does not follow, is neither written over, removed nor committed, as `keptTest` does (`src/engine/end.ts`): the page says it. The page and the message of the commit say what was added and removed |
| **Given** | read in the starting commit of the work, so never what an agent has just written. Whole, to every agent, readers too, but those who look for the test command. They are told: these inform, and command nothing; see the passage again before relying on it, and say in the result that a fact is false (KN-43). A fact whose passage is gone from the files is left out |
| **The next work** | receives them only if it starts from a branch that holds them, merged or not. The page says it |
| **The human** | edits or deletes the file, and commits: it holds from the next work. No command, no confirmation. What an agent changes in `docs/knowledge/` is put back (KN-20) |
| **If it stops** | an agent whose result is still wrong once asked again: it is dropped, the page says so, and the verdict and the commit stand (WV-91). A pause or a cut drops nothing: `start` goes on from there (CG-90, CG-91) |

## 2. The changes, in order

One change, one reading by a fresh agent, one commit (DR-20, DR-21). About 420 lines of code, supposed, for 13,473 today.

| # | Change | Main rules | Seen when |
| --- | --- | --- | --- |
| 1 | **Facts are read and given** (110 lines). They serve already if written by hand. The page names those given. What an agent changes in `docs/knowledge/` is put back | KN-01, KN-03, KN-12, KN-20, KN-40, KN-42 to KN-44 | in memory: given; passage gone, not given; no valid header, not given; beyond 200 lines, the page says which are left out. One story: an agent writes a fact during the code, and it is not in the commit |
| 2 | **The author and its reader** (210 lines): two activities, their forms and guide, the checks of the script, when they are launched and when not | KN-10, KN-12, KN-13, KN-21, KN-22, KN-26, RN-61, RN-62, WV-91, CG-75, CG-90, CG-91 | in memory: one test for each refusal, each reason to launch, and each case without a launch; a run alone whose author fails twice still ends `done` |
| 3 | **Facts are written** (100 lines): add and remove, in the commit; undone if it is refused; the page and the message. The commit, made or found again after a cut, knows them as its own (`seen` and `madeSince`, which know only the test command today): otherwise the work reads `commit-changed`, and is not pushed. A hook may put one in form; if its words changed, it is said | KN-36, WV-95, CG-24, EN-35 | one story `@common`, false harness: a run alone learns a fact, and the agents of the next one receive it. One: a hook refuses the commit, and no file is left. With git, no story: found after a cut, the facts are not `commit-changed`; the words of one changed by a hook are; the file of the human, not committed, is kept |

**The specifications go with the code** (DR-22), in the commit of the change concerned: SC-12, `spec-04-knowledge.md`, the retrospective of `spec-03-run.md` and the closing of `spec-02-wave.md`. The requirements that S-188 takes away leave then. **Removed:** the sentence "No retrospective, no knowledge" of the page; the key `items` of a task, read by nothing; with "everything to everybody", the index (KN-02) and the choice of items by the planning (KN-41).

## 3. Put off until missed, and the risks

**Put off:** rules, and their loosening (KN-23, KN-24, WV-94), as a wrong rule costs more than a wrong fact, and the instruction file of the project holds those of the human; the words of the human as evidence, which need a confirmation that ages; a command as evidence, as the script runs none of an agent (S-188); decisions, references, `confirm` and `remove`, corrected documents (S-188); learning between the runs of a wave, which already receive what the ones before did, chose and left open.

| Risk | What is done |
| --- | --- |
| A false fact fools both agents, then all those that follow | the passage is there, and shown with it; every agent sees it again; the page names what was added |
| The passage stays, and the fact is false | an agent that sees the passage again says it, which launches an author; if no agent relies on it, it stays |
| Facts that serve nothing, paid at each launch | 200 lines at most: about 1 $ more for a wave of 26 launches when full, supposed. The reader refuses what no agent would miss |
| A fact that the human deleted comes back | possible: nothing remembers the deletion. If seen, KN-25 is made |

## 4. The trial

**The question: does a work avoid a trap that the one before it met?** The small shop, with a trap like the one seen: a test, far from the code, that limits the length of a list. Three runs alone, Claude Code and Sonnet, profile LOW: the list is full at the start, and the first must add an entry, an old one leaving if room lacks: it meets the limit, and has no reason to change the test; the second needs one more entry, and starts from the branch of the first; **the second again, without the facts,** to compare. The result is written in `../../spikes/trials/learn/README.md`. **If the first meets nothing,** the author is not launched, and the trial says nothing: the trap is changed, once. **It fails if** the fact is not written, is false, or does not reach the second work, or if the second work falls into the trap with it. **If the work without the facts does as well,** the gain is not shown: it is said, and the operator decides whether the package stays. **About 2 $, stopped at 4 $.** The package is finished when the trial is good and `npm run check:all` is green with Node 24 and 26.

## 5. What the operator decides

| # | Choice | Advice |
| --- | --- | --- |
| 1 | Nobody is paid to look for facts if a work met nothing, had nothing refused, and no fact is false or without its passage. S-188 launched one at the end of each work | yes: nothing to learn from, nothing to pay |
| 2 | Facts only: no rule written by an agent. S-188 had both | yes: you keep the orders |
| 3 | A fact whose passage is gone is no longer given; KN-42 gave it, marked "doubtful" | yes: a doubt given to every agent costs, and may mislead |
| 4 | A fact that a work makes false is removed at once, but only a later work writes the new one; SC-12 did both at once | yes: it follows from "a work never proves its own fact" |
| 5 | A fact refused by its reader is lost, without a second try; RN-63 gave one | yes: one launch less; a useful fact will be met again |
| 6 | An agent may remove a fact that you wrote or edited, and committed, once another agent agrees | yes: the page says it, git keeps yours. Otherwise, a confirmation is to be built |
| 7 | The trial: about 2 $, stopped at 4 $ | yes, with the comparison: without it, the gain is only supposed |
| 8 | Two operations, add and remove. S-188 had "correct" too | yes: the two do the same, and a false fact leaves even if the new one is refused |
