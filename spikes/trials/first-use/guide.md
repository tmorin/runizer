# The test command

**Question:** which command runs all the tests of this project here, and writes the name of each one?

## Template

> **All:** `npm test -- --reporter=junit --outputFile=.runizer/local/junit.xml`, in `.`
> **One:** `npx vitest run -t {test} --reporter=junit --outputFile=.runizer/local/junit.xml`
> **Results:** `.runizer/local/junit.xml`
> **From:** the job `test` of the automatic build runs `npm test`
> **Left out:** the tests in a browser (`npm run e2e`): no browser here
> **Tried:** all: 214 passed, in 12 s; one, `keeps the order`: 1 passed; `no such test`: none

## Produce

1. What the automatic build runs comes before what the documentation says, and that before the usual command of the tools seen in the project. List every suite of the project first.
2. The script reads names in result files of the form JUnit XML, and nowhere else. Most runners write one with an option of their own; some do always. Add no package, no file and no setting to the project: if the runner cannot do it without, hand back, and say what a human would add.
3. **Several suites:** one command runs them all, one after the other, even when the first has failed. A suite that cannot run here (a service, a device, a right that is missing) is left out, with the reason.
4. What the tests need to be built is in the command. What a human installs once is not.
5. `one` holds `{test}` once, out of any quote: the script puts the name there, between quotes, as the result file writes it. With several suites it looks in each. A name that no test has must give no test passed.
6. Try the three: all, one that exists, one that does not. Read the result files. A command that ends well without naming a test proves nothing.

## Verify

| Question | Serious when |
| --- | --- |
| Is every suite of the project run, or left out with a true reason? | one is missing, and nobody says it |
| Can it be repeated without harm, and does it write nothing outside the project, nor in a file that git follows? | no |
| Does it test the project as it is now, and not an old build? | a change would not be seen |
| Would it see a red test? | a failure is hidden |
