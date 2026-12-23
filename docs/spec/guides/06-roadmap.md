# Roadmap

**Question:** in which runs, and in which order? **Used by:** the script, which starts the runs; each run, which receives its line alone.

## Template

> | Run | Expected result | Criteria | After | Form | Touches |
> | --- | --- | --- | --- | --- | --- |
> | r01 | the service gives the invoices by pages | C4 | — | full | `src/api/list.js` |
> | r02 | a user gets the file from the page | C1, C2, C3 | r01: it reads the pages | full | `src/pages/invoices.*`, `src/export.js` |
>
> **Lanes:** none, r02 needs r01
> **Shared outside the files:** none
> **What cannot be undone:** none
> **Estimate:** 2 runs of the size of `add customers page`

Usual size: 1 to 6 runs. One is often right.

## Produce

1. **Vertical slices.** Look for the results that can each be **seen alone** and leave the project working. That is where to cut.
2. Cut by what is delivered, never by trade ("the tests", "the documentation") nor by layer when a layer alone shows nothing.
3. **Risk first.** Begin with what the others rest on, and with what is most uncertain: a bad surprise is worth having early.
4. **Walking skeleton,** only when the parts do not exist yet: the first run joins them all, from end to end, with the least that really works and is tested. The next runs fill it out.
5. A dependency has a reason in words: "it reads the pages". Without a reason, there is none.
6. With several repositories: a run changes one, and leaves the others working. A shared contract changes by **expand and contract:** accept both, move, remove the old.
7. What cannot be undone ends its run: what follows is another run. First look for a way that can, and say why there is none.
8. Light only if: no contract, no format, nothing sensitive, nothing that cannot be undone, only checks that are tests or readings, five files at most, one obvious way.
9. When in doubt between one run and two, one.

## Verify

| Question | Serious when |
| --- | --- |
| All the runs done, is the objective reached? | something is missing between them |
| Everything new: is there a first run that joins the parts? | they would meet only at the end |
| Is each one seen true alone, and does the project work after it? | no |
| Does a run hold two subjects, or do two runs hold one? | the check of one would depend on the other |
| Are the dependencies and the lanes real? | two at once would collide, or wait for nothing |
| Is a light run light? | one of the conditions fails |
| Does something that cannot be undone hide under an ordinary name, or touch what the project forbids? Does work go on after it in the same run? | always |
| With several repositories: does each run leave the others working? | no |

**Usual defects:** a run that prepares "for the next ones"; two runs on the same files at the same time; a last run that "finishes", without a result of its own; a criterion that no run would see true.
