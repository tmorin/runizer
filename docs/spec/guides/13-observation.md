# Observation

**Question:** at the end, is each criterion true? **Used by:** the final page: this is what the human will believe.

The script has already observed the criteria that have a command. This is for the others.

## Template

> - C3 yes. *`src/pages/invoices.html:41`: a real button, reached by the tab key, with its name*
> - *Or:* C3 cannot tell. *It would need the page open and a keyboard, and neither is here*
>
> **To try by hand**
> 1. Open the invoices of a customer who has some, choose "Export": the file opens in a spreadsheet, one line for each invoice
> 2. The same with a customer who has none: titles only

Usual size: one line for each criterion, 1 to 5 things to try.

## Produce

1. Look at the project **as it is now**. What the runs said of themselves is not evidence.
2. Take the criterion word by word. True in part is no.
3. Prefer what is seen working to what is read in the code. Give the place, or what was seen.
4. `cannot tell` when it cannot be seen from here: say what would be needed.
5. "To try" follows the use that the demands name, and is for a human who does not know the work: where to go, what to do, what they should see. First what matters most, and what no test proves.

## Verify

For a criterion that is false, or a test newly red, also name the finished run that promised or broke it, or say that none did.

| Question | Serious when |
| --- | --- |
| Does the place really show this criterion, and all of it? | the answer would change |
| Is a "yes" only a likely? | always: it is "cannot tell" |
| Could the human do what is to be tried, with these words? | they would not know where, or what to see |

**Usual defects:** "yes" because the code looks right; a criterion made softer so that it is true; a list to try that asks to run the tests again.
