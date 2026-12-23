# Task, light work

**Question:** make this change, and prove it. **Used by:** the script, which runs the check; the reader of the change; those who will maintain it.

## Template

The product is **the change in the files**. With it:

> **Did:** `toLine` writes the seven columns; a value that holds a comma, a quote or a line end is put between quotes
> **Tests written:** `export › seven columns`, `export › no invoice`
> **Files added to the plan:** `src/columns.js`: the list was inside the page, and is now used twice

For a light work, first the design in two sentences and the subject of the commit.

## Produce

1. Read the files to change, one of their neighbours, and the tests near them. Write as they are written: names, form, errors, comments.
2. **Test first** (test-driven development): write the test with the exact name given. See it fail for the right reason, then make it pass. A **characterization test** expects what the code gives today, even wrong, and passes at once: break the code for a moment to see it fail.
3. A good test calls what a user or a caller calls, and looks at what comes out. It fails if the behaviour is wrong, and not if the code is only written otherwise.
4. Change what the task asks. A file outside the plan is touched only if the task is impossible without it, and is said.
5. Never silence a failure.
6. Tests green, **refactor** what you wrote, and only that: no copy, nothing that your change made useless, no trace of your search (prints, trials, commented code).
7. When it is a rework: understand why it was refused before you change anything. If your first idea was wrong, take it out, do not go round it.
8. If the task cannot be done as planned, stop and hand back, with what you saw.

## Verify

| Question | Serious when |
| --- | --- |
| Does the code do what the check asks, in the edges too? | one input gives a wrong result: name it |
| Does each test fail if the code is wrong? | it would pass all the same |
| Was a test made weaker, skipped, removed? | always |
| For a test repaired: was it the code or the test that was wrong? Is what the test wanted kept? | the test now accepts the defect |
| Does the change hold something that nobody asked for? | it changes a behaviour |
| Does the project already have what was written? | written twice, with the same rule behind |
| Can a failure pass in silence, data be lost, a right be got round? | always |
| Does a document of the project now say something false? | a user or a developer would be misled |

**Usual defects:** changing a test so that it passes; a special case for the value in the test; a copy of what the project already has; a large tidying in passing.
