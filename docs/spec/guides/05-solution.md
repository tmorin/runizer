# Solution

**Question:** which way, among several, and why? **Used by:** the roadmap; the human, if the choice is one of theirs.

## Template

> **Options**
> - O1 Do nothing. *cost: none. Leaves C1 and C2 false*
> - O2 Read by pages in the service, and write the file as it comes. *from U1. Cost: 2 runs, `src/api`, `src/pages`. Risk: the order of the pages. Can be undone*
> - O3 Prepare the files at night. *Cost: 3 runs and a scheduled job. Risk: a file one day old. Can be undone*
>
> **Choice:** D3 O2. *from O2, C1, C2. Principle 2, what the project does: `src/api/customers.js` already reads by pages. Set aside: O3, a job to watch for no gain*

Usual size: 2 to 4 options, 5 lines each.

## Produce

1. Begin with the smallest thing that removes the cause. Then look for ways of **another nature**, not variants: elsewhere in the project, with what exists, by taking something away rather than adding.
2. "Do nothing" is a real option: say what it leaves false.
3. For each: does it remove the cause? Which criteria does it make true? The cost in runs, places touched, things to keep alive afterwards. Suppose it was chosen and it failed: why, most likely (**pre-mortem**)? What cannot be undone.
4. Take the principles in order; stop at the first that decides. Name it.
5. If you cannot choose without measuring, **ask for a technical analysis:** one question, and why. When it comes back, choose from it and cite it.
6. If the choice goes against a decision of the project, say which and why. If the human had confirmed it, ask them: it is theirs.

## Verify

| Question | Serious when |
| --- | --- |
| Does the choice remove the cause shown? | it treats the symptom, without saying so |
| Do its criteria really become true? | one stays false |
| Is an obvious option missing, a simpler one above all? | it would probably have won |
| Does the principle named decide? Does an earlier one say otherwise? Is a habit followed that causes a defect? | the choice would change |
| Does a choice that binds several runs rest on a supposition? | a technical analysis was needed |
| Are the costs countable, and those of the project? | they hide what is dear |
| Is something that cannot be undone, or a choice that belongs to the human, passed over? | always |

**Usual defects:** options made to lose; the one already preferred, dressed in advantages; a cost given as an adjective ("light"); a new dependency for a few lines; a solution larger than its cause.
