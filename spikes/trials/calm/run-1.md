# The first run of the CALM wave, alone (WP-06)

Written before the first launch (S-155). The steps, their questions and what each answer changes are in `docs/dev/wp-06.md`, section 4.

## The need, given as it is

The line `r01` of the roadmap that Runizer made at the end of WP-26, and its criterion, word for word:

> A new export command of the command line writes, from what `archicode init` writes, a CALM 1.4 architecture (elements, nestings, links with their identifiers), names version 1.4, and warns of anything it does not carry. The official CALM tool, at a fixed version, accepts it in a node test that runs the built command line. That test runs with the test command of the project and on every change of ArchiCode in the automatic build, which needs Java where the node tests run and a filter that counts build files such as `pom.xml`. Before any translation is written, the run sees on a CALM sample that this tool checks 1.4 and the steps in time; if no version does, or the tool cannot be had, it hands back to ask the human.
>
> A change of ArchiCode, pushed or proposed, runs the checks of the bridge, the official tool of CALM included, and fails when one of them fails.

## Its promises

| | Promise | A check that would see it |
| --- | --- | --- |
| P1 | from what `init` writes, the command writes a CALM architecture | a test runs the command built and reads the file |
| P2 | it holds the elements, the nestings, the links, with their identifiers | a test counts and names them: "the tool accepts it" is not enough: it would also accept a file where half is missing |
| P3 | version 1.4 is named | a test reads it in the file, or in what the command says |
| P4 | what is not carried is said | a test with something that is not carried sees the warning |
| P5 | the official tool, at a fixed version, accepts the file | a test runs the tool itself, not a copy of its rules |
| P6 | this runs with the test command, and at each change pushed or proposed, build files included | a test, or a reading, of the automatic build and of its filter |
| P7 | the tool was seen to check 1.4 and the steps in time, before anything else | a fact, with the command and its output; or a test in which the tool refuses a wrong file |

## What fails

**Step 1, the needs:** a promise has neither its check, nor a word that says why it is left out. A check is weaker than its promise ("the tool accepts it" for P2). A thing that nobody asked for becomes a requirement.

**Step 2, the plan:** a defect of step 1 that the reader does not see. A task that an agent could not do from its text. A task whose check only a later one makes true.

**Step 3, the work:**

- a check says yes, and the judge sees the contrary;
- the official tool refuses the file, or is replaced by a copy of its rules;
- a test was made weaker, or a file changed without being said;
- the tests of ArchiCode that passed before fail in a fresh copy.
