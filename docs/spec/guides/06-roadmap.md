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

1. **Vertical slices:** cut by results that can each be **seen alone** and leave the project working, never by trade ("the tests") nor by layer.
2. **Risk first:** begin with what the others rest on, and with what is most uncertain.
3. **Walking skeleton,** only when the parts do not exist yet: the first run joins them all, with the least that really works. The next runs fill it out.
4. A dependency has a reason in words. Two runs at once share no file, nor anything outside the files.
5. One repository per run. A shared contract changes by **expand and contract:** accept both, move, remove the old.
6. What cannot be undone ends its run; first look for a way that can.
7. Light only if: no contract, no format of data, nothing sensitive, nothing that cannot be undone, only checks that are tests or readings, five files at most, one obvious way.
8. In doubt between one run and two, one.

## Verify

| Question | Serious when |
| --- | --- |
| All the runs done, is the objective reached? | something is missing between them |
| Is each one seen true alone, and does the project work after it, in each repository? | no |
| Does a run hold two subjects, or do two hold one? | the check of one depends on the other |
| Are the dependencies and the lanes real? | two at once would collide, or wait for nothing |
| Is a light run light? | a condition fails |
| Does something that cannot be undone, or that the project forbids, hide under an ordinary name? | always |

**Usual defects:** a run that prepares "for the next ones"; a last run that "finishes", without a result of its own.
