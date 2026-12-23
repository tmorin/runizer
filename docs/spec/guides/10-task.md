# Task, light work

**Question:** make this change, and prove it. **Used by:** the script, which runs the check; the reader of the change; those who will maintain it.

## Template

The product is **the change in the files**. With it:

> **Did:** `toLine` writes the seven columns; a value that holds a comma, a quote or a line end is put between quotes
> **Tests written:** `export › seven columns`
> **Files added to the plan:** `src/columns.js`: the list was inside the page, and is now used twice

For a light work, first the design in two sentences and the subject of the commit.

## Produce

1. **Test first:** write the test with the exact name given, see it fail for the right reason, make it pass, then **refactor** what you wrote, and only that. A **characterization test** expects what the code gives today, even wrong: break the code for a moment to see it fail.
2. Write as the neighbours are written. Look first whether the project has it already.
3. A file outside the plan is touched only if the task is impossible without it, and is said.
4. Correct every document that your change makes false or incomplete: search the documents for the names of the files changed. Except the knowledge (`docs/knowledge/`): the retrospective corrects it.
5. For a rework: understand why it was refused. If the first idea was wrong, take it out, do not go round it.
6. If the task cannot be done as planned, stop and hand back, with what you saw.

## Verify

| Question | Serious when |
| --- | --- |
| Does the code do what the check asks, in the edges too? | one input gives a wrong result: name it |
| Does each test fail if the code is wrong? Was one made weaker, skipped, removed? | no; always |
| For a test repaired: was it the code or the test that was wrong? | the test now accepts the defect |
| Does the change hold what nobody asked for, or what the project already has? | it changes a behaviour; the same rule is written twice |
| Can a failure pass in silence, data be lost, a right be got round? | always |
| Does a document of the project, outside the knowledge, now say something false, or lack the change? Search them for the names of the files changed | someone would be misled |

**Usual defect:** a special case for the value in the test.
