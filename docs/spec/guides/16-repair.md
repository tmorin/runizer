# Repair of two works that do not fit

**Question:** how do both sides stay true? **Used by:** the run or the wave, which goes on from the result.

## Template

The product is **the change in the files**. With it:

> **Sides**
> - The run: export the invoices, sorted by date. *Kept by: the sort moved into `list()`*
> - The origin: the list accepts a filter. *Kept by: the filter comes first, then the sort*

## Produce

1. For each side, find the **intention:** the result of the run, the message of the commit, the tests that came with it. Write what makes both true; it is often neither text.
2. **Semantic conflict:** look also where git sees none. A function renamed on one side and called on the other; a value or a default changed on one side, on which the other relies.
3. The tests of both sides stay, and pass. One changes only if the other side changed that behaviour on purpose: say it.
4. If the two intentions cannot both hold, hand back.

## Verify

| Question | Serious when |
| --- | --- |
| Is the intention of each side right, and still true? | one is lost, or weakened |
| Do the tests of each side still run, unchanged unless the other side changed that behaviour on purpose? | one was made weaker or left out |
| Is there a disagreement without a conflict of lines? | something relies on what changed |
| Does the repair do more than repair? | a behaviour changes for neither side |

**Usual defects:** taking one side whole; both codes kept one after the other.
