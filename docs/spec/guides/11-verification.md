# Verification of a run

**Question:** is what was asked true, and only that? **Used by:** the script: with your "yes", the change is committed.

The script has already run the tests and the commands. You read what it cannot judge. This guide is for the validator; it comes with that of the [task](10-task.md), whose "Verify" applies first.

## Template

> **Checks by reading**
> - K5 yes. *`src/pages/invoices.html:41`: a real button, reached by the tab key*
> - K6 no. *`src/pages/invoices.js:58`: the message is shown, but the button stays blocked*
>
> **Findings**
> - F1 serious. A quote inside a name is not doubled. *`src/export.js:12`, on K1.* A customer named `Bo "Bob" Lee` shifts the columns. Right when: this name comes out whole, in one column
> - F2 serious. `formatDate` is written again. *`src/export.js:20`.* The dates of the file and of the page will differ one day. Right when: that of `src/dates.js` is used
>
> **List of the script:** `src/columns.js`, outside the plan: justified, used twice.

## Verify

1. Read what was asked, then the whole change. Follow it to those who use it: who calls this function, reads this file, relies on this order?
2. For each check by reading, by its name (`K5`): `yes` or `no`, with the place. `cannot tell` is honest, and counts as no.
3. Each file outside the plan, each test touched, is justified or is a finding. If one is run or read by the test command, does this command still run every test?
4. For a light run, nobody read before you: are the checks themselves right? Is a test that uses what is changed left out of its list, or an effect that is wide said to be known? For a light run alone, are the facts and the cause right too?

**Serious:** a check whose answer is no, or whose proof proves nothing; a user gets a wrong result, loses something, or sees what they should not; something that worked no longer does; a behaviour changed that nobody asked for. The rest is `noted`.

**Traps:** believing the message of the commit or the names of the tests; asking for a better design now.
