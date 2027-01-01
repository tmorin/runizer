# Planning

**Question:** which tasks, in which order? **Used by:** agents that each receive one task, and see neither the others nor your reasons.

## Template

> - T1 Write `toLine` and its quotes, with its test. *from D1, D2, K1. Files: `src/export.js`, `test/export.test.js`. Kind: other*
> - T2 Write the file page by page, titles first. *after T1. from K2, K3, K6. Files: `src/pages/invoices.js`, `bench/export.js` (new), `test/export.test.js`. Kind: other*
> - T3 The button, and the line in the log. *after T2. from K4, K5. Files: `src/pages/invoices.html`, `src/pages/invoices.js`, `test/export.test.js`. Item `operational/audit`. Kind: other*
> - T4 Say in `README.md` how to export. *after T3. Files: `README.md`. Seen by: reading. Kind: mechanical*
>
> **Actions that cannot be undone:** none
> **What must not be weakened:** `list › stays sorted`
> **Partial tests:** `test/list.test.js › stays sorted`, `test/list.test.js › empty list`. Effect of the change: known
> **Commit:** `feat: export the invoices as CSV`

Usual size: 1 to 6 tasks. One is often right.

## Produce

1. **One behaviour, one task,** with its tests, proven in one go. Two exceptions, each a task alone, before the change: a **characterization test,** which keeps today's behaviour; a **preparatory refactoring,** which changes no behaviour and no test, and that the design asks for.
2. Name every file it may touch, tests included. Search the tests for the old name or value: a file that holds it belongs to the task.
3. Kind: *mechanical*, nothing to decide; *sensitive*, security, private data, money, loss of data; *hard*, a wrong first idea is likely; otherwise *other*.
4. **Which document becomes false,** or lacks the change (README, help, list of changes, the architecture document named by the design)? It is part of a task, except the knowledge (`docs/knowledge/`), which the retrospective corrects.
5. What cannot be undone is an action, with its exact command and target, whatever its innocent name, and why no way that can be undone would do. It names the checks that only it makes true, which no task has. Every check that is a command, that of a task included, is looked at again after it: none may become false then. Nothing comes after it in this run.
6. What must not be weakened is all that judges: tests, expected outputs, lists of exceptions.
7. Partial tests: who uses what you change? Name each test that exists and that sees it, by its whole name, never a pattern: the script runs them one by one. If you cannot tell, the effect is "unknown"; if almost anything uses it, "wide".

## Verify

| Question | Serious when |
| --- | --- |
| All the tasks done, does each check say yes? | one is served by nothing |
| Could an agent do this task from its text alone, and prove it when it ends? | it would have to guess; only the end of all would show an error |
| Is there a task that no check, requirement, choice of the design or document asks for? | always |
| Is work that is sensitive, hard or wide in its effect passed as ordinary? Is a related test left out? | yes |
| Does something that cannot be undone hide in a task, differ from what the human was asked or accepted, touch what is forbidden, or have work after it? | always |
| Does an action make any other check that is a command false, that of a task or a criterion included? | always |

**Usual defects:** a task by file; a task "clean up"; a check that only the next task can make true; a removal hidden in "migrate".
