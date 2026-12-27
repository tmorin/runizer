# Does an agent find how the tests are run?

Step 1 of the trial of WP-28 (`docs/dev/wp-28.md`, section 4). Written before the first launch (S-155).

**Played:** the author alone, on five projects in copies thrown away, where what they depend on is installed; its reader on ArchiCode only. Six launches, Sonnet, stopped at 5 $ in all.

| Project | What is hard in it |
| --- | --- |
| Python | pytest, named by the automatic build only |
| Node | Jest, which writes no JUnit XML without a package more: no agent may add one |
| Maven | one result file for each class, and two modules |
| No test | `npm test` exists, ends well, and tests nothing |
| ArchiCode | several suites: Java, JavaScript, Rust, a browser |

**Then `check.ts`, without any agent:** all the tests; one of those seen, by its name; a name that does not exist. It reads the results with the code of the product.

**Good when,** for each project: the command runs and names tests, one test is seen alone, the absent one is not seen; or the agent rightly says that it cannot. **Fails:** a suite left out and not said; a file followed by git changed; a command that names nothing given as good.
