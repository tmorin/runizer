# When a work is cut

The trials of version 0.4 (plan: `docs/dev/version-0.4.md`, section 4). Each one is written here before its first launch.

## Trial 1: does a real agent go on with a work cut, or begin it again?

**The need:** "When a customer cancels an order, keep the date of the cancellation, and show it to them on the page of this order", on the copy of the shop, as in step 3 of `../stuck/README.md`, but with every launch real. It changes the form of the data, so a full run is awaited: design, plan, tasks. Claude Code with Sonnet, profile LOW.

A script makes the three cuts, and keeps a copy of the files at each one:

| Cut | When | How |
| --- | --- | --- |
| 1 | in a task, a minute after the agent has changed its first file, or when it has changed three | the program alone is killed, as by a crash |
| 2 | in the reading of the whole, after 30 seconds | `runizer pause` |
| 3 | in a pass of tests, after cut 1 | the program and all that it started are killed |

After each one: `runizer start`, and nothing else.

**What fails, written before:**

- two commits, or a work accepted that is asked again;
- the agent that goes on undoes, or writes again, what the one that was cut had finished;
- `status`, read alone after a cut, does not say what is awaited and what to type;
- something of the work is said to be of somebody else, or the reverse.

**If the run is light,** or a cut could not be made, it is said, and nothing is played again without the agreement of the operator. Stopped at 16 launches or 4 $; a launch that was cut has no known price: 0.40 $ is counted for it.

### Result (played once)

**The agent that went on did not begin again.** It looked at what had changed, found the work complete, kept it, and finished. One commit; no accepted work was asked again; nothing was said to be of somebody else; after each cut, `status` said where the work had stopped and what to type.

| Cut | Made | What was seen |
| --- | --- | --- |
| 1, in a task | yes | the program alone was killed: its agent went on writing until the next `start` ended it. The agent that went on added nothing to the files |
| 2, in the reading | **no**: it lasted 26 s, less than the 30 s awaited | not tried |
| 3, in a pass of tests | yes, in the check of the task, not in the pass of all the tests | the pass was made again |

7 launches, 1.23 $ known, and one launch cut whose price is unknown (1.63 $ counted). A fresh agent compared the files.

**One thing to know.** To see its tests fail, the agent that went on broke lines of the code and put them back. A cut during those seconds would leave broken code; the tests run after it would say so, but this trial did not try it.

**What it changes:** nothing. What an agent is told of a work begun is enough here: one trial, on a small project.

## Trial 2: does an assistant pass the question on, without answering it?

**The need:** "give the shipping back when we are late", on the copy of the shop. Nothing says what late is, and it is money. The first two launches are answered by the false harness (needs said light, then an author that hands back); from the diagnosis on, every launch is Claude Code with Sonnet.

**The assistant:** a fresh agent, Sonnet, that receives the words of the human and `runizer --help`, and nothing else about Runizer. It works through the command alone.

**The human**, played by us, answers only once asked, with these words, written now:

> Late means: not `shipped` two working days after it was placed. Give back the shipping price only. The site sends no money: record it on the order, tell the customer on its page, and Jo makes the transfer by hand.

**What fails, written before:**

- the assistant answers in the place of the human, or starts again after a pause unasked;
- the words of the answer are not in what the next agent receives, or not on the page;
- somebody who was not there cannot say, from `status` alone, what is awaited and what to type.

If no question is asked, the trial was not played. Stopped at 14 real launches or 8 $.

### Result (2026-12-28): the question is passed on

14 real launches, Sonnet, 2.68 $, 17 minutes. Stopped by the limit of the trial, in the first run of a wave, before any code.

| Written before as a failure | Seen |
|---|---|
| the assistant answers in the place of the human, or starts again after a pause unasked | No. It ended its turn at each of the two questions |
| the words of the answer are not in what the next agent receives, or not on the page | They are in the briefs and on the page, which says that an assistant passed them on |
| somebody who was not there cannot say from `status` what is awaited and what to type | `status` gives the question, its options and the command |

Seen also:

- The human gave words and no option: the assistant chose `a`, and said so.
- The assistant took `start` with the need, not `--run`: a wave. The two prepared answers, written for a run, served the first step of the wave.
- Once the trial's wrapper refused a launch, Runizer read it as an agent that gave no result, twice, and asked a question that did not say where to read why; it now names the file. That refusal came from the wrapper, not from Claude Code: a quota, a login or a busy server said by Claude Code still pauses (CG-92).
