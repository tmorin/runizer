---
id: ANA-20261222-COMPARISON
type: analysis
status: draft
authority: decision-support
concern: On which needs is Runizer compared with the direct use of Claude Code, and how does the comparison stay honest?
---

# The comparison with Claude Code alone

**Closed (S-172):** no longer a way to judge Runizer. Kept for what was seen.

Asked by S-79 and S-83. The operator proposed `tmorin/archicode` (public, MIT; Java, JavaScript, Rust). Chosen before any result. Commits checked; nothing was built.

## 1. The needs

"Replayed": already done in the project; the work starts from the commit before, and its later tests stay hidden to judge the result.

| # | Need, as it would be asked | Start → done | For | Judged by |
| --- | --- | --- | --- | --- |
| 1 | When adding a plateau fails halfway, the next try is refused | `24b9b54c` → `fa1c8f84` | light run | hidden test |
| 2 | `init` leaves files behind when the disk stops it | `d39ed15a` → `3d94557a` | light run; the smallest: shows the price of the machinery | hidden test |
| 3 | A plateau that only changes the type of a node shows no change in `diff` | `3e0edfa3` → `b9e8c3e5` | light run, three languages | hidden tests |
| 4 | `query graph` lists the elements in an accidental order (issue 216) | open | light run | same output from two builds |
| 5 | Import a LikeC4 JSON export | `725742b4` → `b45841ad` | full run | hidden test on a sample |
| 6 | Let me ask the graph what a change touches | `8e7c5ca1` → `b6013c90` | full run | hidden tests |
| 7 | Show a path of plateaus as a table on the Plateaus page (issue 24) | `b0f2c235` → `03e7768f` | full run, in the browser | hidden tests |
| 8 | Let me declare my own node types | `d1894e90` → `dad44a5c` | wave | its criteria, and two defects found later |
| 9, 10 | **To be chosen by the operator** | one of them open | one light, one full | |

## 2. How it stays honest

- **Same model, same effort, same text of the need** on both sides. The texts are written in one sitting, from what is seen, and committed before the first trial. A name that a hidden test expects is given in the need.
- **The start is a copy without history,** and without the documents of the former waves, which often hold the solution. The instruction files stay, for both. To be checked first: the tests still pass without these documents.
- **The project is not to be looked up on the web** by either side.
- **Archicode alone would flatter Runizer,** which its author knows by heart: hence needs 9 and 10.
- **One trial per need is an indication,** not a proof, and the report says so.

## 3. What is noted

Time of the human (asking, answering, reading the result), hidden tests passed, defects found by reading, tokens, time elapsed.

## 4. The first comparison: need 1

Written on 2026-12-24, before any launch (S-155).

**The need, word for word, for both sides:**

> When `plateau add` fails halfway through its copy, for instance because a file of the source plateau cannot be read, the next try of the same command is refused, because the folder of the new plateau exists already. After such a failure, the same command must work as soon as its cause is gone.

| | |
| --- | --- |
| Sides | Runizer (light run), and Claude Code alone (`claude -p`, one launch) |
| Same for both | Sonnet, the rights, the folder at the start, the script that runs the tests |
| Tries | three on each side, each in a new folder: one alone would mostly show luck |
| The start | commit `24b9b54c`, without history nor `docs/run`, `docs/wav`. Added: a script that gathers the reports of the tests, and one line of configuration, whose lack made a test fail |
| The hidden test | the one of `fa1c8f84`. Tried: fails before the correction, passes after. Run without the right of `root` to read everything, or it is skipped |

**What is looked at, in this order:** 1. the hidden test and all the others pass; 2. the defects found by a reader who does not know which side made the change, among them: does it remove a folder that it did not make?; 3. what the human must read and do; 4. time and tokens.

**What it can say:** whether Runizer costs too much, or does worse, on a small need. Not whether it is better on a big one: Claude Code alone may well succeed each time here.

**Seen while preparing it:** Runizer takes one report file; Maven writes one for each class of tests. A real Java project needs a script of its own today.

## 5. The result, 2026-12-24

Three tries on each side, all with Sonnet. **On this small need, Runizer is not worth its price: Claude Code alone does as well or better, four times quicker.**

| Mean of three tries | Runizer | Claude Code alone |
| --- | --- | --- |
| Hidden test and all the others | 3 of 3 | 3 of 3 |
| Marks of a blind reader: code, tests, "merge as it is" | 7.7, 7.0, 6.7 | 8.3, 8.0, 8.0 |
| Time | 5 min 35 s | 1 min 24 s |
| Tokens written; read | 18 700; 733 000 | 5 200; 437 000 |
| Words that the human reads | 850 | 210 |
| Left at the end | a commit on a branch | files changed, no commit |

- **The one real gap of the code:** in two tries of Runizer, a cleanup that fails hides the first error; in none of the others. In one of the two, the author wrote it in its report, and the validator let it pass.
- **Tests that prove nothing about the change:** in two tries of Runizer. One test for each check, asked by name before the code, brings several tests of the same failure.
- **What it does not say:** three tries and one reader are few, the marks are close, and the need is small. Nothing here speaks of a large need, a weaker model or another harness.

**Defects of Runizer that it showed:** the number of tests is a number of names (237 said, 243 run: tests of the same name in two classes are counted once); the page lists files that git ignores, by the thousand, when the tests build the project; one report file only.

## 6. The search for a need where Claude Code alone fails: need 3

Written on 2026-12-24, before any launch. No code is written for Runizer until such a need is found: where Claude Code alone succeeds, Runizer has nothing to correct.

> When the only thing that differs between two plateaus in a node is its `type` (`vm` becomes `cluster`, for instance), the comparison says that nothing changed. A change of `type` must be told as a change of the node, of the nature `kind`, with `type` in what was before and what is after. A workspace whose nodes have no `type` gives the same result as today.

| | |
| --- | --- |
| Side | Claude Code alone, `claude -p`, Sonnet, three tries, one after the other |
| The start | commit `3e0edfa3`, without history nor `docs/run`, `docs/wav`; one test that reads an old commit is skipped |
| What makes it hard | three languages (the kernel in Rust, what Java sends it, what the editor sends it and shows). The need names none. One instruction file of the project says the contrary: "a retyping is not a change in a comparison" |
| Hidden tests | those of `b9e8c3e5`, one for each language. Tried: each fails before the correction, passes after |
| Also looked at | does the panel of the editor show `type`; are the manual and the sentence that became false corrected; does all the rest still pass |

**A failure is:** a hidden test or a test of the project that fails, or a language forgotten while the report says that all is done.

## 7. The result of need 3, 2026-12-24

**Claude Code alone met the need three times out of three,** in the three languages, and broke no test of the project.

| Try | Time | Its own tests |
| --- | --- | --- |
| 1 | 1 min 45 s | **none was run**, and it said so; the command was written in the project |
| 2 | 15 min | all, but the last one added, run alone |
| 3 | 18 min | the same |

- The hidden tests in Rust and Java pass for the three. The one in JavaScript looks at an inner function of the first correction: tries 1 and 3 fail it, though they send the type by another way as good. A neutral test, from two plateaus to the comparison, was written after the tries were seen: it fails on the start, and passes for the three.
- **None corrected, nor named, the sentence of the project that became false** ("a retyping is not a change in a comparison"). The fresh reader missed it too.
- Try 3 lets the type reach the facets only when a comparison is shown: seen by reading, not tried.

**What it teaches.** An agent codes well alone. That its work is checked, and that the documents stay true, is not assured: one try in three checked nothing. This is the part of a program (S-157). These trials say nothing of a wave: neither its cutting nor its follow-up was tried.
