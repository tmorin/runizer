# From one work to the next

The trials of version 0.5 (plan: `docs/dev/version-0.5.md`, section 4). Each one is written here before its first launch.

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
