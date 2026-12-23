# Planning

**Question:** which tasks, in which order? **Used by:** agents that each receive one task, and see neither the others nor your reasons.

## Template

> - T1 Write `toLine` and its quotes, with the tests of K1 and K2. *from D1, K1, K2. Files: `src/export.js`, `test/export.test.js`. Kind: other*
> - T2 Write the file page by page, from the button; log it. *after T1. K3 to K6. Files: `src/pages/invoices.js`, `src/pages/invoices.html`, `bench/export.js` (new), `test/export.test.js`. Item `operational/audit`. Kind: other*
> - T3 Say in `README.md` how to export. *after T2. Files: `README.md`. Seen by: reading. Kind: mechanical*
>
> **Actions that cannot be undone:** none
> **What must not be weakened:** `list › stays sorted`
> **Partial tests:** `test/export*`, `test/list*`. Effect of the change: known
> **Commit:** `feat: export the invoices as CSV`

Usual size: 1 to 6 tasks. One is often right.

## Produce

1. **One behaviour, one task:** it is what one agent does and proves **in one go**: a behaviour with its tests, never "write the tests" apart. Two exceptions, each a task alone, before the change: a **characterization test,** which keeps today's behaviour; a **preparatory refactoring,** which changes no behaviour and no test, and that a choice of the design asks for.
2. Give each one its check. If none fits, the cut is wrong.
3. Order by what each one needs to exist, and give the reason only if it does not show.
4. Name every file it may touch, tests included; say "new" if it is. Search the tests for the old name or value: a file that holds it belongs to the task.
5. Say of the kind: *mechanical*, when nothing is to be decided; *sensitive*, for security, private data, money, loss of data; *hard*, when a wrong first idea is likely. Otherwise *other*.
6. **Which document of the project becomes false,** or lacks the change (README, help, list of changes if there is one; the architecture document named by the design)? It is part of a task.
7. What cannot be undone is an action, with its exact command and target, whatever its innocent name, and why no way that can be undone would do. Nothing comes after it in this run.
8. What must not be weakened is all that judges: tests, expected outputs, lists of exceptions.
9. For the partial tests: who uses what you change? If you cannot tell, the effect is "unknown".
10. The subject of the commit follows the last ones of the project.

## Verify

| Question | Serious when |
| --- | --- |
| All the tasks done, does each check say yes? | one is served by nothing |
| Could an agent do this task from its text alone? | it would have to guess |
| Is each task proven when it ends? | only the end of all would show an error |
| Is there a task that no check, requirement, choice of the design or document asks for? | always |
| Are kind, effect and partial tests right? | something sensitive or wide passes as ordinary |
| Does an action hide in a task? Does it do what the human accepted, and touch nothing forbidden? Does work go on after it? | always |

**Usual defects:** a task by file; a task "clean up"; a check that only the next task can make true; a removal hidden in "migrate".
