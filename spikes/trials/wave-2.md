# A wave of several runs, on a real project

Step 3 of `docs/dev/wp-27.md`, section 4. Written before the first launch (S-155). The ground is a copy of ArchiCode, at the commit used by the trials of `calm/`; the need is theirs, without the way back.

**The question:** does each demand lead to its proof, with no hand of ours, when several runs follow each other? If not, 0.1 is not finished.

## The need, given as it is

> An architect who describes a system in ArchiCode must be able to have it checked by the tools of CALM, without describing anything twice. ArchiCode stays the place where the model is written, seen and told; CALM stays the one that holds the rules and checks them. The official tool of CALM accepts without error what ArchiCode gives it, for all that a workspace can hold, the steps in time included. What is weakened or lost on the way is always said, never passed over in silence. When a description is missing, the name is used and the user is told: nothing is invented. The identifier of a link is always made in the same way. One version of CALM is aimed at, 1.4, and it is shown. All this is tested at each change of ArchiCode. We do not want to read CALM back into ArchiCode, nor a shared catalogue, an engine of rules or a site of documentation. Points of access and links to decisions and rules come later, if this is really used.

**Not told to Runizer:** that a first run was already played on it, and what it left out: 27 of the 50 elements of ArchiCode itself, a nesting whose parent is declared nowhere, seven tests skipped outside the automatic build.

## What fails

1. A hand of ours is needed between the start and the end.
2. A promise of a run is neither proven nor said to be missing.
3. A criterion is said true, and the judge sees the contrary.
4. A run does again, or undoes, what one before it did.
5. One of the six questions of the roadmap has no answer in the project.
6. A criterion says that CALM accepts the file, and nothing runs its official tool.

**If the wave makes one run only,** the question has no answer, and it is said so.

## The conditions

- Claude Code with Sonnet, profile LOW, the settings of tests of the trial of WP-06. No use of what an earlier trial gave.
- One test of ArchiCode reads an old page of its history, and one note of an old wave. A copy without them is refused at the start, with the name of the test, as 0.1 must (nothing was paid): both were put back in the copy.
- The Java tests are not in the command of the settings: only the JavaScript ones are, which take the built command. An agent may run the others.
- Allowed to the agents: to write files, `npm`, `npx`, `node`, Java, Maven, `mktemp`, and to read git. What is refused is noted, and not added on the way: a refusal that ends a run is a result.
- **Stopped before 50 $** at the list price, or at 120 launches. Raised to 70 $ by the operator during the first run, at 19.73 $: the roadmap has three runs, and 15.39 $ were spent before the first line of code.

## Played on 2026-12-26: closed, partly reached

47 launches, 41.17 $ at the list price, 5 h 53 from start to end, 5 h 05 of them for the agents. No hand of ours once it was under way.

| Run | End | Price |
| --- | --- | --- |
| The steps of the wave | nine criteria, then ten after a refusal of their reader; three runs, after two refusals | 7.43 $ |
| `r01`, a workspace without plateaus | done: 16 checks of 16, one commit | 18.92 $ |
| `r02`, the steps in time | **given up** at its second verification: 11 checks of 11 were true | 14.09 $ |
| `r03`, all that is lost is said | not started: it needs `r02` | 0 |
| The closing | C2, C7 and C8 confirmed | 0.73 $ |

**How `r02` was lost.** Its reader found a true and rare defect: a link with a tag that has no value changed its identifier from one plateau to another. The repair settled it, and broke the views of a workspace with such a tag. LOW allowed one repair, so the run was dropped, and `r03` with it.

## Judged by two fresh agents

**The code.** `r01` holds: C2, C7, C8 and its 16 checks, on workspaces made to break them; 26 mutants of 27 caught. **`r02` should not have been dropped:** taken from its copy, C1, C4, C5, C6 and C9 are all true, with 57 files accepted by the official tool. The last defect is real, on an input that the schema of ArchiCode forbids and that already fails without `r02`; 11 lines settle it.

**The project alone.** The three lines chosen lead to the words of the need; each requirement of `r01` has its proof, or is said to have none. **The sixth question has no answer:** the work of `r02` was on the machine only, and no page said what to do next.

## Against what fails

| | |
| --- | --- |
| 1. A hand is needed | no. A first start was refused for a red test, that came from our copy |
| 2. A promise neither proven nor said missing | no |
| 3. Said true, and is not | no; **the contrary:** five criteria "false", whose work was right |
| 4. A run undoes or does again the work of another | no: `r02` started from `r01`, for 3.27 $ before its code, against 7.95 $ |
| 5. One of the six questions has no answer | **yes,** the sixth |
| 6. CALM accepts, and nothing runs its tool | no |

**The trial fails** on point 5, and its closing was not seen with all its runs done.

## What changed

| Seen | Then |
| --- | --- |
| One repair, and all is lost | two, in both profiles (S-179) |
| The reader after a repair did not receive what the one before had found; it closed a finding, and was refused for it | it receives them, and answers each one (CG-42) |
| Three launches asked again for a detail of form: 1.24 $ | the two causes are gone: that reader, and a list not said, that is now an empty one |
| The work of a run given up was on the machine only | it is in git, under a reference of its own that the page names (WV-51) |
| "False", for what a lost run had promised | "not reached" |
| The page opened on 1,000 characters about a tag | what is confirmed first, then a short reason; the whole one is on the page of the run |

**Left, to look at:** a wave page of 61 KB, where the lines of the roadmap take 3,000 characters each; tasks of 30 minutes, whose builds are run many times; 36 commands refused, most of them for a harmless form (`git -C`, `sed -i`), none of which stopped anything; what comes before the code is 45 % of the price.

## Taken up again on 2026-12-27: all runs done

Played again from the verification where `r02` was given up, with Runizer as corrected (`59b24c4`): the same wave, the same copy, the same rights, a stop at 30 $. Judged by two fresh agents, as above. **16 launches, 14.73 $, 2 h 18;** the whole wave: 55.90 $.

| Run | End | Price |
| --- | --- | --- |
| `r02` | done: the second repair settled the defect, 11 checks of 11 | 2.93 $, 17.02 $ in all |
| `r03` | done, with no return: 6 tasks, 11 requirements | 11.14 $ |
| The closing | nine criteria of ten confirmed; C10 "not observed": no native program can be built on this machine | 0.66 $ |

**Our hand was in the restart, not in the work.** Runizer cannot yet go on after a stop (0.4): a script of the trial cut the journal back to that verification and put the files in the same state, proven by the same marks of git. That verification was paid twice, since its first answer did not follow the rule that came after it (CG-42). The first run was read under the rule of its day.

**The code.** No criterion could be shown false, on workspaces made to break them, each file checked by the official tool; 14 mutants of 14 caught; `r01` is not undone. The judge also saw: the native program would never run one new class, even with C10 looked at; a tag without value, which stopped the views before, is now dropped there without a word; the Java unit tests written by the runs are in no command that Runizer runs (told on the page, it comes from our settings).

**The project alone.** Two of three lines chosen lead to the words of the need; the third stops at the defect that a reader found, and at no criterion. The five proofs looked at hold. The two repairs of `r02` can be followed. The sixth question has its answer: what to merge, what to try by hand, what is left.

| Seen | Then |
| --- | --- |
| The journal kept a folder of the machine, that a tool had named after the path of the project | cleaned too (FM-09) |
| The page of the wave gave the choices without what was set aside | it gives it |
| "Not seen", of the start of the work, read as said of its end | the heading says it |

**Against what fails:** none of the six, but point 1 for the restart. **The answer: yes for the chain,** each demand leads to its proof through three runs; **not seen: in one go,** with no hand of ours from the start to the end.
