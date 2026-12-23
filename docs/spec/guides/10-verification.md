# Verification of a run

**Question:** is what was asked true, and only that? **Used by:** the script: with your "yes", the change is committed.

The script has already run the tests and the commands. You read what it cannot judge. This guide is for the validator; what it judges is in [task](09-task.md), "Verify".

## Template

> **Checks by reading**
> - K5 yes. *`README.md:34`, the command and an example*
> - K6 no. *`src/pages/invoices.js:58`: the message is shown, but the button stays blocked*
>
> **Findings**
> - F1 serious. The name of the customer goes into the file as it is. *`src/export.js:12`, on K1.* A comma in a name shifts the columns. Right when: a name with a comma comes out in one column
> - F2 noted. `formatDate` exists already in `src/dates.js`. *`src/export.js:20`*
>
> **List of the script:** `src/columns.js`, outside the plan: justified, used twice. **Tests renamed:** none

## Verify

1. Read first what was asked: the promise of the run, the requirements, the checks. Then only the change: whole, not in samples.
2. For each check by reading: `yes` or `no`, with the place that shows it. `cannot tell` is honest, and counts as no.
3. For each check proven by a test, open the test: **would it pass with the code wrong?** Then it proves nothing.
4. Follow the change to those who use it: who calls this function, reads this file, relies on this order?
5. Try in thought the inputs that hurt: empty, one, very many, strange characters, twice, in the wrong order, refused.
6. Go through the list of the script: each file outside the plan, each test touched, is justified or is a finding.
7. For a light run, nobody read before you: are the facts, the cause and the checks themselves right?

| | Serious when |
| --- | --- |
| A check | the answer is no, or its proof proves nothing |
| The change | a user gets a wrong result, loses something, or sees what they should not; something that worked no longer does |
| What was not asked | it changes a behaviour |
| The rest | `noted` |

**Traps:** believing the message of the commit or the names of the tests; asking for a better design now; a doubt written as a certainty: say "cannot tell".
