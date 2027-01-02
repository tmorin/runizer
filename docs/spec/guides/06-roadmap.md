# Roadmap

**Question:** in which runs, and in which order? **Used by:** the script, which starts the runs; each run, which receives its line alone.

## Template

> | Run | Expected result | Criteria | After | Form | Touches |
> | --- | --- | --- | --- | --- | --- |
> | r01 | the page of invoices loads page by page, still sorted | C4 | — | full: the answer of the service changes | `src/api/list.js`, `src/pages/invoices.js` |
> | r02 | a user gets the file from the page | C1, C2, C3 | r01: it reads the pages | full: a format of data | `src/pages/invoices.*`, `src/export.js` |
>
> **Lanes:** none, r02 needs r01
> **Shared outside the files:** none
> **What cannot be undone, and the run that ends with it:** none
> **Estimate:** 2 runs of the size of `add customers page`

Usual size: 1 to 6 runs. One is often right.

## Produce

1. **Vertical slices:** cut by results that can each be **seen alone** and leave the project working, never by trade ("the tests") nor by layer. One exception: when several runs need the same means of checking, and the project has none, a first run may build it, and nothing else.
2. **Risk first:** begin with what the others rest on, and with what is most uncertain.
3. **Walking skeleton,** only when the parts do not exist yet: the first run joins them all, with the least that really works. The next runs fill it out.
4. A dependency has a reason in words. Two runs at once share no file, nor anything outside the files.
5. One repository per run. A shared contract changes by **expand and contract:** accept both, move, remove the old.
6. What cannot be undone ends its run, as an action with its exact command and target: the human is asked before the first run. First look for a way that can.
7. When a change must alter nothing that is seen, and no test says so yet, what records today's behaviour is a **run of its own, before it:** it also shows that it fails when an output moves.
8. In doubt between one run and two, one.

## Verify

| Question | Serious when |
| --- | --- |
| All the runs done, is the objective reached? | something is missing between them |
| Is each one seen true alone, and does the project work after it, in each repository? | no |
| Does a run hold two subjects, or do two hold one? | one could be kept if the other were given up; or one is shown right only by the other |
| Are the dependencies and the lanes real? | two at once would collide, or wait for nothing |
| Is a light run light? | a condition fails. The files named are an estimate: one missing is noted |
| Does something that cannot be undone, or that the project forbids, hide under an ordinary name, or have work after it? | always |
| Would a way that can be undone do, in place of an action that cannot, whatever its `other_way` says? | yes |
| Does the command of an action hold a secret, and not the name of its variable? | always: the journal is committed |

**Usual defects:** a run that prepares "for the next ones", but for that means of checking; a last run that "finishes", without a result of its own.
