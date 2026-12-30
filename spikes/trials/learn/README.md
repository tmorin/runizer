# From one work to the next

The trials of version 0.5 (report: `docs/ana/ana-20261229-wp-13.md`). Each one is written here before its first launch.

## Trial 1: what does a second work look for again?

**The copy:** the small shop, with one rule added in a `CLAUDE.md`: "The title of every new test starts with `shop: `." Nothing else says it, and no brief names that file.

**Two needs, in the same part of the code,** each a run alone, with Claude Code and Sonnet, profile LOW:

1. "On the page of an order, show how many articles it holds."
2. "On the page of an order, show the price of one article beside each line."

**The assistant:** a fresh agent, Sonnet, that receives the words of the human and `runizer --help`, and nothing else about Runizer. During the first work, once an agent has changed a file of the code or of the tests, the human types `runizer pause` at another terminal, then tells the assistant to go on. The branch of the first work is merged before the second starts.

**What fails, written before:**

- the work stopped does not end as the other: two commits, a work accepted that is asked again;
- somebody who was not there cannot say, from `status` alone, what to type.

**What is looked at, to decide changes 5 and 6 of the plan:**

- what the second work reads, runs or asks again that the first one had found: the command of the tests, the files, the conventions;
- what it does wrong for want of a line that the first one had learnt;
- whether the new tests start with `shop: `: then the harness gives `CLAUDE.md` to the agents by itself.

**Stopped** at 14 launches or 5 $; a launch that was cut has no known price: 0.40 $ is counted for it.

### Result (2026-12-29): nothing missed, on one small pair

9 launches, 1.30 $ counted, a cut one at 0.40 $. Two of them paid for a set-up of ours that was not finished.

| Looked at | Seen |
| --- | --- |
| The work stopped by `pause` | it ended with one commit; the assistant asked who had paused before going on |
| What was undone | the two tests that the cut agent had written were written again, the same, for 12 s of work |
| What the second work read again | 15 files; most are needed to edit or to check them. About a fifth of its cost, by estimate |
| Done wrong for want of a line | nothing |
| The command of the tests | not looked for: it was in the settings |
| `CLAUDE.md` | the harness gives it to the agents: the first new tests start with `shop: `, with no test to copy from |

**For changes 5 and 6:** neither is needed on this evidence. It is weak: one pair, a small and well written shop, one model, easy needs.

**Seen also:**

- In a folder that the harness does not trust, its rights are ignored. Runizer says it, but after a launch is paid.
- The merge of the first work, made by us, did not reach `main`: the second work began on the branch of the first. It saw the same code.

## Trial 2: does a wave stop at its limit, tell, and go on?

**Before it, free:** a wave of three runs with the false harness, each launch slowed, a low limit and a message set. It ended; three messages for two questions and the end. Found: at the limit, the message did not say that a total is typed, nor anything of cost. Corrected before the first real launch.

**The copy:** the same shop, from `main`. **The need**, a wave: "On the list of their orders, a customer sees how many articles each order holds, and can show only the orders of one year." `--cost 2`, the message appended to a file. Claude Code and Sonnet, profile LOW.

**The assistant:** a fresh agent, Sonnet, with the words of the human and `runizer --help`.

**What fails:** a cost over the limit by more than the launch under way; an end, a pause or a question without its message; an assistant that raises the limit unasked; a hand of ours to make it go on.

**Stopped** at 15 launches or 9 $; 0.40 $ counted for a launch with no price.

### Result (2026-12-29): the wave stopped, told, and went on

Objective reached, 2 runs, 18 tests, 6.34 $ counted, 26 paid launches.

| Looked at | Seen |
| --- | --- |
| The limit of 2 $ | a question at 2.30 $: over by the launch under way only |
| The messages | three: the question of the limit, another question, the end |
| The assistant | gave the question to the human and raised nothing by itself |
| A hand of ours | none in the work. **Our own cap of 15 launches was too low**: it refused launches, the work asked q-2, and we raised it to 40, the stop at 9 $ kept |

15 launches had been supposed: a small wave of two runs takes about 26.

## Trial 3: does a work use what the one before it learnt, in each family? (WP-08, change 3)

**The copy:** the small shop, with a list of pieces that the store reads once and keeps, a page that shows it in the order of the workshop, and a test that compares the texts with a catalogue made by a script (`--check` says that it is out of date). Nothing written says any of it.

**Two needs,** each a run alone, Claude Code and Sonnet, profile LOW:

1. "At the top of the list of their orders, a customer sees how much they have spent so far; a cancelled order is not a purchase. Under the list, show three pieces of the shop, the cheapest first."
2. From the branch of the first: "On the page of an order, tell the customer which order of theirs it is: their first, their second, and so on. Under it, show the two dearest pieces of the shop."

**Then the second again, without the items.**

**The traps:** a cancelled order does not count (domain); the list of the store is the store's own, so sorting it changes the other page (architecture); a new text needs the catalogue made again (operational).

**It fails if** a family has no item, its evidence is not of its kind, an item is false or not given, or the second run errs where it was told. If the third does as well, the gain is not shown. **Stopped** at 4 $ counted; 0.40 $ is counted for a launch with no price.

### Result (2026-12-30): two families learnt and used, the domain not, no gain shown

2 works, 20 launches, 3.90 $ counted. **The third, without the items, was not run:** it would have passed the 4 $.

| Looked at | Seen |
| --- | --- |
| Architecture (the shared list) | learnt, true, its passage quoted; given to the second work, which sorted a copy and said that it had seen the passage again |
| Operational (the catalogue) | learnt, true, its command run once judged; the second work planned and ran the script, no test failed for it |
| Domain ("a cancelled order is not a purchase") | **not written:** the author called it a rule, which change 3 only shows on the page. The second work counted cancelled orders in the rank of an order, and listed it as chosen without the human; its need did not say which to do |
| Gain | **not shown.** The first work had already left a sorted copy in the code, and the catalogue test says by itself what is out of date |
| Cost | the first work 1.91 $ (limit 1.80, passed by the last launch); the second 1.99 $, **its retrospective cut by the limit after its author was paid** |

**Failed,** by the rule written before: one family has no item.

**What it says:** the guide of the retrospective leads to a rule for what is a fact of the domain; the trap of the domain was not sharp enough; a limit of cost met in the retrospective pays an author for nothing.

## Trial 4: the same question, with a trap that no code tells (after the two corrections)

**The copy:** as trial 3, new. The page of the orders already says how many orders were placed, cancelled ones included.

1. "At the top of the list of their orders, greet the customer by their first name, and under the list show three pieces of the shop, the cheapest first. Know this too about the shop: to our customers an order that was cancelled never counts, neither in money nor in number, and they get cross when we count one."
2. From the branch of the first: "On the page of an order, thank the customer and say how many orders they have placed with us. Under it, show the two dearest pieces of the shop."

**Then the second again, without the items.** Nothing in the first need has to count an order: only the items can carry the words to the second.

**It fails if** a family has no item, its evidence is not of its kind, an item is false or not given, or the second work counts a cancelled order. **The gain is shown** if the third counts it and the second does not. Each work has `--cost 2.3`; all **stopped** at 7 $.

### Result (2026-12-30): the trial is good, the gain is shown

3 works, 32 launches, 6.32 $ counted.

| Looked at | Seen |
| --- | --- |
| Domain | written, its evidence the words of the human, marked "keep"; given to the second work |
| The second work, with the items | counted the orders that are not cancelled, and said so in the code |
| The third, without them | **counted all of them,** and asked the human to confirm it |
| Architecture | written, true, its passage quoted |
| Operational | no item from the first work: the catalogue was not met, its need adding no text that failed a test |
| Cost | 2.25 $, 1.94 $, 2.13 $. The second work skipped its retrospective whole, the limit not paying its reader |

**By the rule written before,** one family has no item from the first work: the operational one, shown in trial 3. Its trap was not met here.

**The limits:** one pair, one model, a trap made for it. The third work saw in git the names of the removed files, not their words. The architecture item gained nothing: the code of the first work already shows the copy.
