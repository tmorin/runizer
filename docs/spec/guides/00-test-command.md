# The test command

**Question:** which commands run the tests of this project here, and name each one? **Used by:** a script, that runs them at the start and after each change, and believes nothing else.

## Template

> **Suite 1:** all `npx vitest run --reporter=junit --outputFile=out/junit.xml`; one `npx vitest run -t {test} --reporter=junit --outputFile=out/junit.xml`; in `web`; results `out/junit.xml`
> **Suite 2:** all `mvn -q test`; one `mvn -q test -Dsurefire.failIfNoSpecifiedTests=false -Dtest='*#'{test}`; in `.`; results `*/target/surefire-reports/TEST-*.xml`
> **A copy is ready by:** `npm ci --offline`, in `web`
> **From:** the jobs `page` and `java` of the automatic build
> **Left out:** the tests in a browser (`npm run e2e`): no browser here
> **Tried:** suite 1: 214 passed in 12 s; one, `keeps the order`: 1 passed. Suite 2: 80 passed in 30 s; one, `totalOfNothing`: 1 passed

## Produce

1. List every suite of the project first. What the automatic build runs comes before what the documentation says, and that before the usual command of the tools seen in the project.
2. **One suite, one command.** Never join two suites in one line: the script runs each, even after a red one, and looks for a name in each. The quickest comes first.
3. The script reads the names in result files of the form JUnit XML, and nowhere else. Many runners write one with an option of their own, some always. Add no package, no file and no setting to the project. If no suite can write one without, hand back, and say in the reason what a human would add, with the line to type.
4. The result file goes in a folder that git ignores: that of the build, or `.runizer/local/`. The script removes it before and after each pass.
5. What the tests need to be built is in the command. What a human installs once is not.
6. `one` holds `{test}` out of any quote: the script puts the name there, between quotes, as the result file writes it. It may run more tests than this one, never fewer. **Keep it plain:** the script looks for this name among the tests that passed, and for nothing else. How the command ends, or what else it names, does not matter: no code of your own around it. A name holds only letters, figures, spaces and `_ . , : / = @ % -`: nothing to protect.
7. Read first what the tests reach: their settings, the environment. A suite that may touch production, a shared service or a real alert, or of which you cannot tell, is not tried: it is left out, as below. Try both commands of the others, and read the result files. A command that ends well without naming a test proves nothing. A suite that cannot run here (a service, a device, a right that is missing), or that is red because of this machine and not of the project, is left out, with the reason: one red test, and no work begins.
8. A copy of the project, made by `git clone`, holds only what git knows. Give the one command that makes it ready for the tests: it installs what git does not keep, and never writes out of the copy but in the usual stores of the tools. Say that there is none if the tests run at once there.
9. No test in the project, or no suite left that may be tried: hand back, and say so. A test that is red because of the project is not yours to correct: give the command, and say which one is red.

## Verify

| Question | Serious when |
| --- | --- |
| Is every suite of the project run, or left out with a true reason? | one is missing, and nobody says it |
| Can each command be repeated without harm? | it writes outside the project, in a file that git follows and that the tests read, or to a service that others use; or `report`, whose files are removed at each pass, can name a file that is not a result |
| Does it test the project as it is now, and not an old build? | a change would not be seen |
| Would a red test be seen, and the test asked by its name? | the command hides a failure, or runs a part of the tests only, or leaves some aside, and does not say it |

**Usual defects:** a script `test` that tests nothing; an option that lists each file as a test that passed.
