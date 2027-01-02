# Needs of a run

**Question:** what must be true at the end of this run, and how will it be seen? **Used by:** the design and the tasks; the verification, which answers each check by yes or no.

## Template

> **Requirements,** only what says more than the criteria
> - FR1 The file has the seven columns shown on the page, in the same order. *from C1*
> - FR2 When the user has no invoice, the file holds the titles only. *from C1*
> - FR3 When a page does not come, the user is told, and can export again. *from C1*
> - NFR1 Each export is written in the audit log. *from item `operational/audit`*
>
> **Checks**
> - K1 Does the file have the seven columns, in order? *from FR1. Test `export › seven columns`*
> - K2 With no invoice, does it hold the titles only? *from FR2. Test `export › no invoice`*
> - K3 Are 10 000 lines ready in less than 5 s? *from C2. Test `export › ten thousand lines in time`*
> - K4 Is there a line in the log after an export? *from NFR1. Test `export › is logged`*
> - K5 Can the button be reached with the keyboard? *from C3. Reading `src/pages/invoices.html`, no test here opens a page*
> - K6 After a failure, can the user export again? *from FR3. Reading `src/pages/invoices.js`, no test here cuts the network*
>
> **Changes on purpose:** none
>
> **Left out:** X1 choosing the columns: nobody asked

**When you receive the need itself, and no criteria** (a run alone), put first, in a few lines: each demand with its words, for whom and what for; each fact with its evidence; the cause with what was tried against it; **what was found around the change;** and say if the run is **light,** with its files. Usual size: 3 to 8 checks.

## Produce

1. Picture the person of the demand going to the end. What would a developer have to **guess?** Each guess is a requirement, or a choice.
2. "When *this*, the program does *that*": the ordinary case, then nothing, one, many, each limit and just past it (**boundary values**), wrong, not allowed, a failure in the middle. A name of class or library is design.
3. One check, one question on a named example, this input and this output (**specification by example**). Prefer a test, that may run a command; a reading at last, with why no test can say it. Would it say no to the most likely bad work? Look first for a test of this behaviour: the check may be a new case of it, under the name that the result file will give.
4. **Look at today:** the check must say no, for the reason that this run removes. If its test exists already, run it.
5. Not a check: "all the tests pass"; what only the human or a later step makes true; what cannot be undone, which is an action: what it gives is a check, seen by a command that only looks. Every check that is a command is looked at again after it: none may become false then.
6. Name each behaviour of today that this run changes or removes. All the rest stays.
7. **Could a part be delivered alone, seen true alone, and kept if the rest were given up?** Then give the `parts`, in order, one for each such result, with its own checks: each check is in one part, and true without what a later part makes. It is one run if a part is of use, or shown right, only with the next one; if the next one does it again; or if the parts are only cases of one result. Much to do is no reason. In doubt, one. What cannot be undone goes in the last part.

## Verify

| Question | Serious when |
| --- | --- |
| All the checks at yes, is what was promised true, and of use to those for whom it is? | not surely |
| Would each check say no to a bad work? Take its requirement word by word | it passes in any case, or a part of the requirement is checked by nothing |
| Is an edge missing that a user will meet, or a change of today's behaviour not said? | a wrong result, or a loss that would pass for wanted |
| Does a requirement say how, or what nobody asked? Can it be read two ways? | it ties the design, adds work, or gives two programs |
| For a run alone: are the facts and the cause right? Is it light, if it says so? | no |

**Usual defects:** a requirement that repeats its criterion; a check on the code rather than on the behaviour; ten checks for one behaviour.
