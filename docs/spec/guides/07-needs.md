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
> - K3 Are 10 000 lines ready in less than 5 s? *from C2. `node bench/export.js 10000`, exit 0*
> - K4 Is there a line in the log after an export? *from NFR1. Test `export › is logged`*
> - K5 Can the button be reached with the keyboard? *from C3. Reading `src/pages/invoices.html`, no test here opens a page*
> - K6 After a failure, can the user export again? *from FR3. Reading `src/pages/invoices.js`*
>
> **Changes on purpose:** none
>
> **Left out:** X1 choosing the columns: nobody asked
> **Advice kept:** from r01, sort by date before cutting into pages. **Left:** none

**When you receive the need itself, and no criteria** (a run alone), put first the demands, the facts and the cause, as in guides 01 and 02, in a few lines; the test command if it is not known; and say if the run is **light:** no contract, no format of data, nothing sensitive, nothing that cannot be undone, only checks that are tests or readings, five files at most, one obvious way. A light run names its files. Usual size: 3 to 8 checks.

## Produce

1. Start from the criteria promised, and from what the demands are for: picture that person doing it to the end. Ask what a developer would have to **guess**: each guess is a requirement, or a choice.
2. Write a requirement as: "when *this*, the program does *that*". The ordinary case, then the edges: nothing, one, many, each limit and just past it (**boundary values**), wrong, not allowed, a failure in the middle.
3. Say what is seen from outside. A name of class or of library is design.
4. One check, one question on a named example, this input and this output (**specification by example**), answered by yes or no. Prefer a test; a command; a reading at last, and say why.
5. For each check, imagine the most likely bad work: does the check say no?
6. **Run each command now.** It must say no, for the reason that this run removes. If it says no for another one (a file outside the run, tests already red, a command missing), write it otherwise. One that takes long is said `lasts`, and not run.
7. A test not written yet is named exactly as it will be.
8. Not a check: "all the tests pass", the script always sees to it; what only the human or a later step makes true (commit, push, approval); what cannot be undone, which is an action.
9. Name each behaviour of today that this run changes or removes. All the rest stays.

## Verify

| Question | Serious when |
| --- | --- |
| All the checks at yes, is what the run promised true, and of use to those for whom it is? | it may still be false, or of no use |
| Would each check say no to a bad work? | it passes in any case |
| Does the test command run here, and name the tests? | no |
| Are there several subjects? Is a change of today's behaviour not said? | the run is to be cut; a loss would pass for wanted |
| Is an edge missing that a user will meet? | the result would be wrong, or lose data |
| Does a requirement say how, or what nobody asked? | it ties the design, or adds work |
| Can two developers understand a requirement in two ways? | they would build two things |
| For a run alone: are the facts and the cause right? Is it light, if it says so? | no |

**Usual defects:** a requirement that repeats its criterion; a check on the code rather than on the behaviour; "works correctly"; ten checks for one behaviour.
