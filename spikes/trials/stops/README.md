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
