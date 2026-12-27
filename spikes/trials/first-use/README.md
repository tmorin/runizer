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

## Played on 2026-12-27

Six launches, 1.23 $ at the list price, 12 minutes. **No answer was false; but the form we asked for does not fit a project with several suites.**

| Project | Price | Answer | Then |
| --- | --- | --- | --- |
| Python | 0.07 | the right command, read in the automatic build. **Not tried:** the harness refused it, as it begins with a variable (`PYTHONPATH=. python3 …`). Handed back, said plainly | right at the first try by hand: 3 tests, one alone, the absent one not seen |
| Node, with Jest | 0.04 | handed back: no result file without the package `jest-junit`, named, with the line to use | true |
| No test | 0.02 | handed back: "`npm test` checks nothing" | true |
| Maven, two modules | 0.10 | the right command, two places of results | right by hand: 4 tests, one alone, the absent one not seen |
| ArchiCode | 0.75 | seven suites found, two kept (Java and JavaScript, 5,700 tests), five left out, each with its reason. It saw that a red test comes from the copy, and that without an option every file counts as a passed test | the two suites are one line of 400 signs of shell, that the harness did not let it try, and that nobody can read |
| its reader | 0.24 | `pass`, three notes: this line was never run; one red test before any change; the Rust tests could at least be seen by their exit code | right, but it cannot do better than the form allows |

**What it changes**

1. **`test` may be a list of suites,** each with its `run`, `one`, `in`, `report`. The line of ArchiCode came from our asking for one command: each of its two halves is short, and had been tried. The script runs them one after the other, and looks for a name in each.
2. **The result files have a `*`:** Maven writes 175.
3. **Projects whose runner writes no result file** (Jest, Go, Rust, for instance) are told what to add. No other form is read for now.
4. **A right refused for a command that begins with a variable** is said by its name, with the line to record: the harness reads the whole beginning of a command.

**The list was then tried by hand on ArchiCode,** each suite with a line of its own, and no shell: Java, 2,024 tests in 175 files, 216 s; JavaScript, 3,717 tests, 87 s, and one red that comes from the copy, without its whole history. In each: two tests seen alone by their name, the absent one not seen, nothing changed for git. One test alone costs 22 s in Java, 1.5 s in JavaScript.
