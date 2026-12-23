# Repair of two works that do not fit

**Question:** how do both sides stay true? **Used by:** the run or the wave, which goes on from the result.

## Template

The product is **the change in the files**. With it:

> **Sides**
> - The run: export the invoices, sorted by date. *Kept by: the sort moved into `list()`*
> - The origin: the list accepts a filter. *Kept by: the filter comes first, then the sort*

## Produce

1. For each side, find the **intention**: what does this change want to make true? Read the results of the runs, the messages of the commits, the tests that came with it. Not only the lines in conflict.
2. **Semantic conflict:** look also where git sees none. A function renamed on one side and called on the other; a value or a default changed on one side, on which the other relies.
3. Write what makes both true. It is often neither of the two texts.
4. The tests of both sides stay, and pass. If one has to change, it is because the other side changed that behaviour on purpose: say it.
5. Change nothing else.
6. If the two intentions cannot both hold, hand back and say why: the human wanted one of them.

## Verify

| Question | Serious when |
| --- | --- |
| Is the intention of each side the right one, and is it still true? | one is lost, or weakened |
| Do the tests that came with each side still run, unchanged? | one was made weaker or left out |
| Is there a disagreement without a conflict of lines? | something calls what no longer exists, or relies on what changed |
| Does the repair do more than repair? | a behaviour changes for neither side |

**Usual defects:** taking one side whole; a test removed "since it is out of date"; both codes kept one after the other.
