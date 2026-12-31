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

1. Begin with the smallest thing that removes the cause. Then ways of **another nature**, not variants: with what exists, or by taking something away. "Do nothing" is an option: say what it leaves false.
2. For each: the criteria it makes true, the cost in runs and in things to keep alive, what cannot be undone. Suppose it was chosen and it failed: why, most likely (**pre-mortem**)?
3. Take the principles in order; stop at the first that decides, and name it.
4. When the choice needs a measure, **take it yourself,** in your folder for tries, with the smallest thing that answers; what exists is a candidate. A package to try gets a folder of packages of its own there: otherwise it may land in the project. Give the command and the figures; say what you could not measure.
5. Against a decision of the project: say which and why; if the human confirmed it, ask them.

## Verify

| Question | Serious when |
| --- | --- |
| Does the choice remove the cause shown, and make its criteria true? | it treats the symptom; one stays false |
| Is an obvious option missing, a simpler one above all? | it would probably have won |
| Does the principle named decide? Is a habit followed that causes a defect? | the choice would change |
| Does it rest on a supposition that should be measured? | it binds several runs |
| Is something that cannot be undone, or that belongs to the human, passed over? | always |

**Usual defects:** options made to lose; a cost given as an adjective ("light"); a solution larger than its cause.
