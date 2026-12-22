---
id: ANA-20261222-COMPARISON
type: analysis
status: draft
authority: decision-support
concern: On which needs is Runizer compared with the direct use of Claude Code, and how does the comparison stay honest?
---

# The comparison with Claude Code alone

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
