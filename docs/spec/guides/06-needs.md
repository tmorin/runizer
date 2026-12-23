# Needs of a run

**Question:** what must be true at the end of this run, and how will it be seen? **Used by:** the design and the tasks; the verification, which answers each check by yes or no.

## Template

> **Requirements,** only what says more than the criteria
> - FR1 The file has the seven columns shown on the page, in the same order. *from C1*
> - FR2 When the user has no invoice, the file holds the titles only. *from C1*
> - NFR1 Each export is written in the audit log. *from item `operational/audit`*
>
> **Checks**
> - K1 Does the file have the seven columns, in order? *from FR1. Test `export › seven columns`*
> - K2 With no invoice, does it hold the titles only? *from FR2. Test `export › no invoice`*
> - K3 Are 10 000 lines ready in less than 5 s? *from C2. `node bench/export.js 10000`, exit 0*
> - K4 Is there a line in the log after an export? *from NFR1. Test `export › is logged`*
>
> **Left out:** X1 choosing the columns: nobody asked
> **Advice kept:** from r01, sort by date before cutting into pages. **Left:** none

For a run alone, first the demands, facts and cause, as in their guides, in a few lines; the test command; the form, and for a light run the files. Usual size: 3 to 8 checks.

## Produce

1. Start from the criteria promised. Ask what a developer would have to **guess**: each guess is a requirement, or a choice.
2. Write a requirement as: "when *this*, the program does *that*". The ordinary case, then the edges: nothing, one, many, wrong, not allowed, a failure in the middle.
3. Say what is seen from outside. A name of class or of library is design.
4. One check, one question, answered by yes or no. Prefer a test; a command; a reading at last, and say why.
5. For each check, imagine the most likely bad work: does the check say no?
6. A test not written yet is named exactly as it will be.
7. "All the tests pass" is not a check: the script always sees to it. What cannot be undone is not a check either: it is an action.

**Traps:** a requirement that repeats its criterion; a check on the code rather than on the behaviour; "works correctly"; ten checks for one behaviour.

## Verify

| Question | Serious when |
| --- | --- |
| All the checks at yes, is what the run promised true? | it may still be false |
| Would each check say no to a bad work? | it passes in any case |
| Is an edge missing that a user will meet? | the result would be wrong, or lose data |
| Does a requirement say how, or what nobody asked? | it ties the design, or adds work |
| Can two developers understand a requirement in two ways? | they would build two things |
| For a run alone: are the facts and the cause right? Is it light, if it says so? | no |
