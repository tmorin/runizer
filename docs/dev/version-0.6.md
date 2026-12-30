---
id: PLAN-0.6
type: plan
status: draft
concern: What is the least that lets the harness of the human drive Runizer by MCP, and hear from it?
---

# Version 0.6, its next package: the MCP server

The plan of WP-14 (`../roadmap.md`, section 4), a real need of the operator (S-195): the way between the harness that the human drives and Runizer. WP-16, WP-15 and WP-07 are done in part: their rest waits for a need (S-191, S-192, S-194). This file is removed once the version is finished.

**At the end:** the human speaks to their assistant; it starts, follows, answers, pauses and closes a work by tools, without a shell, and it is woken when the work stops.

## 1. What was really seen

Read in the documentation of Claude Code, then tried on 2026-12-30 with the real 2.1.358, a simulated model and a server of 30 lines (0 $; both limits of time were made shorter).

| Seen | So |
| --- | --- |
| **A call that lasts goes to the background** after 2 minutes, and **its result wakes the assistant** (tried) | MCP can tell the assistant, as the end of `start` does. `dev-05-interfaces.md`, section 5, and SC-13 say the contrary |
| This is so in a conversation. In `claude -p`, only with `CLAUDE_AUTO_BACKGROUND_TASKS=1`: otherwise the call is waited for (read) | nothing to do: both serve |
| On stdio, a call is cut after **30 minutes without a sign**, or about 28 hours in all (read). A sign of progress is asked for by Claude Code, and received (tried) | a sign is given, more often than that |
| **The human may have set a shorter limit** (`MCP_TOOL_TIMEOUT`, or `timeout` of the server): it cuts the whole call, signs or not (read) | the text of `follow` and the instructions say what to do when it is cut; the README names this setting |
| A command in the background is cut after 2 hours at most in the cloud and without a human (read). This limit is written for shell commands only | MCP should hold longer there: not tried |
| The server is started in the folder of the project, and killed by a signal with the session (tried) | it needs no folder as an argument, and holds no work (S-92) |
| The instructions of the server reach the model at the start (tried), up to 4,096 characters (read) | they hold what `--help` says to an assistant, from the same text |

**Not known:** whether a real call holds beyond 30 minutes with its signs, once in the background: change 2 waits for this proof. And what OpenCode does with a long call. There, `status` always works.

## 2. The design

`runizer mcp`: the same program, on stdio, started and ended by the harness. A new piece, `mcp`, beside `cli`, as `dev-01-c4.md` draws it: it adds no rule.

| Tool | Does | Answers |
| --- | --- | --- |
| `start` (`need`, `run`, `title`, `cost`; or nothing, to go on) | as typed | **at once:** what will be done (CG-B7), or the refusal |
| `answer` (`question`, `option`, `words`), `close` | as typed | at once: taken, or refused |
| `pause`, `status` | as typed | as typed |
| **`follow`** | only looks; starts nothing | **when the work stops:** the question, the pause or the end, in the words of `start`. At once if it is already stopped |

- **Why `follow`:** if `start` stayed open, the human would hear what it will do only at the end, and a harness that cuts long calls would take a work begun for a failure.
- **If it is cut,** or the session ends, the work goes on: `follow` again, or `status`. No work depends on a long call; only the waking does.
- **The words are those of the command line,** text and not JSON. The lines to type stay in them, as the human may type them; each has the tool of the same name.
- **No harness is named in `src/`** (PR-16). The README gives the line for Claude Code, typed once by the human, never by Runizer (S-115), for all their projects: `claude mcp add --scope user runizer -- <the command of runizer> mcp`. Not in the `.mcp.json` of the project: it is a set-up file, and to change it pauses a work (CG-24). The agents of Runizer do not receive this server (HA-12).

**To be accepted knowingly: an assistant can answer a question, and raise the limit of cost.** CG-75 and S-188 allow it, as on the command line. It is told never to decide it, and the page says "passed on by an assistant"; but Runizer cannot know whether the human was asked. The barrier is the harness: the README advises to keep its approval on `answer` (in Claude Code, an `ask` rule on `mcp__runizer__answer`). A yes to what cannot be undone and a weaker protection are typed (CG-67), once they exist (S-194).

## 3. The changes, in order

One change, one reading by a fresh agent, one commit (DR-20, DR-21).

| # | Change | Main rules | Seen when |
| --- | --- | --- | --- |
| 1 | **One place for what both doors do.** The checks of the arguments and the text of each outcome leave `cli/main.ts`; `start`, `answer` and `close` are cut in two, to begin and to follow. `follow()` can be cancelled, as a call can be, and says "paused" of a work already paused: today, followed from its last line, it is said cut | DR-0B, CG-B1, CG-91 | the stories of the command line are green, unchanged; one test for each of the two corrections |
| – | **The proof of the long call, free:** a real Claude Code, the simulated model, a false tool held more than 30 minutes with a sign every 10, limits by default | | its result wakes the assistant. If not, `follow` is thought again before change 2 |
| 2 | **`runizer mcp`,** its six tools and its instructions; the line in the README. `follow` gives a sign at each line of the work, and at least every 10 minutes. `status` names the tests once they are found, as nobody reads the first lines again. Corrected with it: CG-94, SC-13, spec-06 section 7 (no JSON by MCP), `dev-02-stack.md` (weight of the kit), `dev-05-interfaces.md` sections 1, 2, 4 and 5 | CG-94, CG-96, CG-B4, CG-B7 | one story `@common`, by a client of MCP, with the false harness: start, follow, question, answer, follow, end. One where the server is killed: the work ends all the same |
| 3 | **The real trial** (section 5) | `../roadmap.md`, section 7 | its table is written in `spikes/trials/first-use/README.md` |

**The dependency: `@modelcontextprotocol/server`, already decided** (S-103), loaded by `runizer mcp` only. Three packages more, 14 MB on the disk (measured). By hand it is some 100 lines, and the trial above worked so. But the protocol has just changed its first exchange: Claude Code tries the new one, then falls back on the old one that we wrote. The kit follows that for us, and for the harnesses to come.

**Put off, until missed:**

| What | Why |
| --- | --- |
| A question shown by the harness itself (`elicitation`, in the protocol) | it could be the yes typed of CG-67, which waits (S-194) |
| `--json`; a folder as an argument; HTTP; the tasks and channels of MCP | no user of them today |

## 4. The risks

| Risk | What is done |
| --- | --- |
| The assistant does not call `follow`, or calls `status` again and again | the answer of `start` ends by telling it to call `follow`; the trial looks at it |
| It answers in the place of the human | the same words as `--help`, that held in the trials; the page says "passed on" |
| The session is in another folder than the human thinks (a worktree) | the answer of `start` names the folder |
| Something else than the protocol is written on the output | only the piece `mcp` writes there; the first story sees it |

## 5. The real trial

**The question: with these tools alone, does a real assistant carry a work through a question to its end, woken each time?** Yes: the package is good. Not woken: `status` only, and the README says so. Woken, but it answers or asks again and again: the instructions are corrected, and it is played once more.

The small shop, one need by `start` with `run`, and a limit of 0.50 $, so that a question is sure to come. A Claude Code of its own, kept open, without a shell; we play the human, with one sentence, then the new total. Looked at: the need given whole, what is said at once, two wakings, the question passed on and not answered, the end told whole.

**About 1.50 $** (the same path by `--help` cost 1.12 $), stopped at 4 $.

## 6. The package is finished when

The trial is good, and the checks are green with Node 24 and 26. **Its proof changes in the roadmap:** a run (SC-02) and a question driven by MCP, not a wave (SC-03): a wave passes by the same tools and costs several times more. The first real wave of the operator will show it.

## 7. For the operator to decide

| # | Choice | Advised | Otherwise |
| --- | --- | --- | --- |
| 1 | The tool `follow` (completes S-95: no such wait exists) | yes | `status` only: nothing wakes the assistant |
| 2 | The proof on a run | yes | a whole wave: more money, the same tools |
