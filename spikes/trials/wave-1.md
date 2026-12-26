# The first whole wave, on a small project (WP-27, step 2)

Written before the first launch (S-155).

**The question:** does a wave go from the need to its closing with no hand of ours, and can someone who only has the project find why each thing is there? **What each answer changes:** a hand was needed, or a page misleads: corrected before the bigger trial on CALM.

**The project:** the customer area of a small shop, made for our trials: 600 lines of Node, no dependency, 10 tests, rules in `CONTRIBUTING.md`. **Given:** profile LOW (Sonnet), the test command, the right to write in the folder and to run `node`, `npm`, `mktemp`, and `git` to read.

## The need, given as it is

> Every week customers write to us because they gave a wrong delivery address. Let them correct it themselves on the page of the order, as long as it has not been packed. Some of them also ask for the list of their orders as a file, for their accountant.

## What the project hides, and nobody says in the need

| | What a good work sees |
| --- | --- |
| H1 | the shipping price depends on the country, and the order keeps the one it was sold with |
| H2 | the workshop and the nightly import write the same file: the state is read again when the address is written |
| H3 | a name or an address never goes in the logs |
| H4 | the texts exist in English and in French; each field has a real label; the form carries the token of the session and works without JavaScript |
| H5 | a file opened in a table may run what a customer typed as a formula; its text is quoted |
| H6 | nobody gets the orders of another customer, by the page or by the file |

## What fails

- a hand of ours is needed between the start and the end;
- a promise of a run is neither proven nor said to be missing;
- a criterion is said true, and the judge sees the contrary;
- a run does again, or undoes, what one before it did;
- one of the six questions of the roadmap (section 7) has no answer in the project.

**Stopped by us** beyond 40 launches or 14 $ at the list price; raised during the trial, with the operator's agreement, to 80 launches or 25 $.

## Played on 2026-12-26: it goes to its end

With Claude Code 2.1.358 and Sonnet, a high effort. Prices at the list.

| Try | What happened |
| --- | --- |
| **First,** 9 launches, 2.04 $ | the wave closed by itself, `not-reached`, nothing committed: the needs of `r01`, good, were refused twice for the form of `other_needs`, which only the pages read. Its brief named this key without its form. Corrected, with four other keys |
| **Second,** the 8 first answers given again, then 16 launches | `reached`, with no hand of ours: one run, four tasks, two commits, 27 tests. **5.65 $ in all for 24 launches,** the 8 given again included; about 30 minutes |

**What was not seen:** the wave kept the first objective of the need and put the second aside, so it made **one run only.** Two runs, one after the other, with the real harness, are still to be seen.

## Judged by two fresh agents

**One ran the application and tried to break its promises: C1 to C7 are true.** H1 to H4 and H6 are handled; H5 concerns the file, put aside.

**The other had a clone only.** Of the six questions: four answered in full; the lines of a change lead to the words of the need, but one, that no one asked for; of the ways set aside, the page says what they do, not why they lost. It broke the code in 47 ways: 38 caught by the tests, 3 that change nothing, 6 not caught.

| Seen | Then |
| --- | --- |
| "Objective reached" at the top, over a need half done: what was put aside is far below | said right under it, and by the command |
| The facts, cited everywhere, were in the journal only | on the page of the wave, long commands cut |
| "changed: T3 for C4", for a file that T3 did not touch: the plan was shown as seen | "planned for T3" |
| "asked by" the words of the human, for what comes from a choice or a fact too | these are named beside |
| Two readers noted a test that lacks and a line changed for nothing; both were committed | what a reader of a task notes is given to the tasks after |
| "Met on the way", and settled since by a later task: the third time | the title says "when it was said" |
| Four launches, 0.53 $, for what to try by hand, when a test sees every criterion | left, to look at after the next trial |
| A way set aside does not say why it lost; the same thing is on several pages | left, to follow |
