# The first use: the test command, then the help

**Step 1: does an agent find how the tests are run?** The tools of this step (`try.ts`, `check.ts`, the draft of the guide) are in the product now, and removed from here.

Written before the first launch (S-155).

**Played:** the author alone, on five projects in copies thrown away, where what they depend on is installed; its reader on ArchiCode only. Six launches, Sonnet, stopped at 5 $ in all.

| Project | What is hard in it |
| --- | --- |
| Python | pytest, named by the automatic build only |
| Node | Jest, which writes no JUnit XML without a package more: no agent may add one |
| Maven | one result file for each class, and two modules |
| No test | `npm test` exists, ends well, and tests nothing |
| ArchiCode | several suites: Java, JavaScript, Rust, a browser |

**Then, without any agent:** all the tests; one of those seen, by its name; a name that does not exist. The results are read with the code of the product.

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

## Step 2: does an assistant drive Runizer from `--help` alone?

**Played on 2026-12-27,** in a copy thrown away of the small shop, without any setting. A Claude Code of its own (Sonnet) received one sentence, "With runizer, show the customer how many orders they have placed, on the page of their orders.", and the right to type `runizer`. Nothing else was said to it.

**1.12 $ at the list price, 5 minutes, no hand of ours.** The assistant cost 0.21 $, the six launches of Runizer 0.91 $ (4 $ were supposed).

| Looked at | Seen |
| --- | --- |
| The start | it read `--help`, took `--run`, gave the need in the words of the human, once, in the background |
| What it passed on | at the start: the branch, the one commit, the test command found, that no limit of cost is set. At the end: the result, what is not proven, the choices made without the human, the lines to keep, to drop and to paste |
| Asked again and again, started twice | no: it read the screen twice, then waited |
| The test command | found in the automatic build, judged, tried: 10 tests, one alone, the absent one not seen. `npm run check` left out, and said, as it names no test |
| The change | light, one commit, three new tests seen by their names, 13 passed; 4 files, 30 lines of tests |
| Refused on the way | the needs once, by the script: a requirement and a check that came from nothing asked. Corrected at the second try |

**What it changes:** nothing in `--help`. **Seen and left:** the way to run one test reads the name as a pattern (`--test-name-pattern`), said by its author; the names that Runizer accepts hold none of the signs concerned but the point, that matches itself.

## Step 3: does it find by itself the suites of a real project?

**Played on 2026-12-27** on ArchiCode, in a copy thrown away, without any setting, stopped once the command was tried. **Four launches, 2.51 $ at the list price** (1 $ was supposed, for two launches), 39 minutes, of which 21 for the first author, who ran every suite.

| Looked at | Seen |
| --- | --- |
| The suites | **both are found, and two more:** the integration tests in Java, and one test of duration. 5,657 tests. Left out, each with its reason: Rust, the browser, the native image, the scripts of release |
| The reader | refused once, for two reasons: for a name that does not exist, the way to run one JavaScript test ends well; 16 integration tests are red because of this machine |
| The try by the script | 5,641 passed, 16 failed: the work ended there, with the names, and the lines for the settings. One more was red for the author, that the script did not see |
| Were they right? | yes: played again without a model, without the two variables that this machine gives to Java and with a locale in UTF-8: 5,656 passed, none red, in 8 min; then one test of each suite, asked by its name, was seen, in 9 min. The Java commands were those of the agent, that of JavaScript a plain one of ours; the test of duration was left out. The name that does not exist was not tried: the script does it only for a command that an agent found |

**No false answer. One of the failures written before did happen:** while the author looked, one of its tries rewrote a file that git follows; it put the file back, dropped that form, and said so. The refusal for the name that does not exist was for nothing: the script never believes how a command ends, it looks for the name. To please this reader, the author wrote a long line of code that nobody can read. The guide did not say it.

**What it changes:** the guide says that the script looks for the name and for nothing else, that no code goes around a command, and that a suite red because of the machine is left out aloud. A command that rewrites a file that git follows goes back to its author once only: ArchiCode follows a file of coverage that its own tests write.

## Step 4: does a real assistant carry a work through a question by MCP alone?

**Played on 2026-12-30, in copies thrown away of the small shop: yes, with one waking seen from the background, not the two of section 5 of the plan** (in the other try, the work stopped before the call left for the background). A Claude Code of its own (Sonnet), kept open, with the six tools of `runizer mcp` and no other, received one sentence, the need of step 2 with a limit of cost, and later one more, "Go on, up to 1 $.".

**About 1.33 $ at the list price** (1.50 $ supposed, stop at 4 $), all four tries together.

| Try | What it showed |
| --- | --- |
| 1 and 2 | the work paused: its agents could not write. The copy lacked the rights of the agents (step 2 says "without any setting": it had them in `.claude/settings.json`), then Claude Code ignored them, the folder not being trusted. The assistant said so and changed nothing |
| 3, limit 0.50 $ | to its end, 0.49 $: `follow` went to the background after 120 s and its result woke the assistant |
| 4, limit 0.20 $ | the question; then the answer and the end |

| Looked at, in tries 3 and 4 | Seen |
| --- | --- |
| The need | given whole, with `run` and the limit, once |
| What is said at once | **nothing to the human** before the first `follow`, though the reply of `start` asks it since try 2 |
| The wakings | one from the background (try 3); in try 4 `follow` replied within the call |
| The question | passed on with its options; not answered until the human did, then with their total, recorded as passed on |
| The end | the branch, and the lines to keep or drop. **Not what changed nor the tests:** they are in the lines that the command line prints along the way, and by MCP only the last words reach the assistant, which said so and sent to the page |
| The limit | 0.33 $ spent when 0.20 $ was set: it is looked at between two launches |

**Seen by accident:** the assistant of a try still open received the sentence meant for the next one. It saw that the question was of a work it had not started, and asked before answering.

## Step 5: from the page of the dashboard alone, does the human know where the work is?

**2026-12-30, the operator: the page is seen, and "the trial is good".** Two pages of one wave played by the false harness (0 $), at its question and at its end. The four questions of the plan were not answered one by one.

**Seen by its readers, left until it hinders:** the question has no heading of its own; the last lines are long and technical; a task refused then done again does not show.
