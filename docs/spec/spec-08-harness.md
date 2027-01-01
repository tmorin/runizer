---
id: SPEC-08
type: specification
status: accepted
concern: What Runizer asks of a harness, and what it gets back
---

# Link with the harness

Runizer launches its agents through a harness, without a conversation. What knows a given harness is its **adapter**: one command, one way of reading what comes out, and a few facts. It decides nothing (PR-16).

The other link, where the assistant of the human drives Runizer, is in `spec-01-common.md` (CG-94, CG-B0 to CG-BA). It depends on no harness.

## 1. A launch

**It receives** a folder, a brief, the outer form of the result, a model and an effort, the short list of tools, folders to read, and a mark in its environment.

**It gives back,** as it moves: each step finished, the tokens, the tools refused, the share of the quota if the harness knows it. Everything else is kept raw, and used for nothing. **It ends in one of three ways:**

| End | When | What Runizer does |
| --- | --- | --- |
| `answered` | a result in the outer form | judges it (FM-40) |
| `no-result` | anything else, whatever the harness says | once more, then the loop stops (CG-15). If a tool to write or to run was refused, CG-B9 |
| `unavailable` | quota, login, model unknown, server that refuses or is busy | pause, with the words of the harness, and another try (CG-92) |

| Id | Who | Requirement |
| --- | --- | --- |
| HA-20 | S | **The exit code and the word "success" prove nothing** (tried): Claude Code says `success` with an error, OpenCode ends with 0 and no result after a refusal. Only a result in the right form is an answer |
| HA-21 | S | If the harness cannot impose a form, the result is the last text of the agent, which must be JSON alone; JSON between two lines of three backquotes is accepted. Nothing is looked for inside a sentence |
| HA-10 | S | The brief goes by the standard input, never in the command line: there it is limited in size, and seen by the other users of the machine |
| HA-11 | S | **The list of tools is made by taking away, never by allowing.** With OpenCode, "allow" at the launch wins over a "deny" of the project (tried): it would bypass a guardrail (CG-18) |
| HA-12 | S | At most six tools: read, edit, write, run a shell command, search by name, search in the text. The servers of tools (MCP) of the human are not loaded, unless `tools` names one, whole: with Claude Code, `mcp__<server>`. The others do not even start, but those that the settings of the harness already allow by a list (`allowedMcpServers`), as the two lists add up; one that the human has refused in the harness stays refused (tried). A server whose name holds anything but letters, figures, `_` and `-` cannot be added |
| HA-13 | S | **A launch may read** its own folder, the folder of its inputs, and the repositories declared (CG-8E, S-135). When the harness refuses to read elsewhere, the adapter gives these folders and no other. What a launch writes there is put back (CG-14, CG-8E) |
| HA-14 | S | The environment is that of Runizer, plus the mark and the life of the cache if this variable is not set (it wins over the setting `promptCacheTtl`), without the variables by which a harness says "I am launched from inside myself". It is never written in a log (DR-09) |
| HA-30 | S | An adapter gives a model for `small`, `medium` and `large` only if its harness has names that last. Otherwise every size is the model that the human chose there, unless `models` says more; it is said at the start |

## 2. What each adapter knows

| | Claude Code (2.1.357) | OpenCode (1.19.6) |
| --- | --- | --- |
| Command | `claude -p` | `opencode run` |
| Form of the result | imposed; a schema that holds `$schema` is refused (tried) | not imposed: HA-21 |
| Rights without any set-up | refuses to write and to run | allows almost everything |
| Tool refused | seen; the agent goes on | seen; if the human had to be asked, the launch ends there |
| Reading elsewhere | `--add-dir` | `external_directory` |
| Quota, busy server | said | **nothing is said**: 30 minutes without a step while no tool moves is `unavailable` there, not a silent agent (CG-16) |
| Stop | TERM ends all | TERM leaves processes: the mark is needed |
| Models by size | `haiku`, `sonnet`, `opus` | none |
| Set-up files (CG-24), at the top of the project, where a launch is made | `.claude/` without `.claude/worktrees/`, `.mcp.json` | `opencode.json`, `opencode.jsonc`, `.opencode/` |
| Skills of a project (AG-30) | `.claude/skills` | the same, `.opencode/skill`, `.opencode/skills`, `.agents/skills` |
| Life of the cache | 5 minutes, by `CLAUDE_CODE_PROMPT_CACHE_TTL`: an hour, the default with a subscription, costs more to write. To measure again with runs, where a launch may wait for tests | not known |
| Variable that says "inside me" (CG-26) | `CLAUDECODE` | `OPENCODE` |

| Id | Who | Requirement |
| --- | --- | --- |
| HA-02 | S | Each fact of this table is a test, run with the real harness and a simulated model. It is how a change in a new version is seen. The version is written in the measures; none is refused |
| HA-41 | S | **Claude Code ignores the permissions written in a project whose folder was never trusted by the human** (tried), and says it on the error output only. The adapter reads it, and CG-B9 gives the line to type. A copy made by `git worktree` keeps the trust; a clone does not |
| HA-42 | S | **The login of a subscription may stop working without a conversation.** The documentation of Claude Code (read on 2026-12-23) says that `--bare`, which does not use it, "will become the default for `-p` in a future release", without a date nor a way out. Then every launch is `unavailable`, with the words of the harness |

## 3. Stories to test, for each adapter

| Story | Expected |
| --- | --- |
| Writes a file, runs a command, answers | `answered`; tokens right |
| No result, a sentence around the JSON, a key too many | `no-result` |
| The project denies the shell, or one command; the human's rules ask before it | never run, never a launch that waits |
| Reads in the inputs, in a repository declared, elsewhere | yes, yes, refused |
| Stopped while a command that left its group moves | nothing left, in 15 seconds at most |
| The server says 401, 403, 404, 429, 529 | `unavailable`; for OpenCode, at the latest after 30 minutes |
| A brief of 300 000 characters | received whole |

## 4. What was tried, what was not

Without tokens, 2026-12-23, Linux: `spikes/trials/claude_edges.py`, `opencode.py`; before: `stop.py`, `real_claude.py`, `grants.py`, `skills.py`.

**What HA-13 gives away:** if the human lets edits pass without asking, a folder given for reading is also open to writing (tried with Claude Code). The script puts it back.

**Not taken:** the server of OpenCode (`opencode_server.py`). It imposes a form and says that the model is busy; but its password can be read by the agent, which could then grant itself rights, and a permission asked there waits for ever.

**Not tried:** OpenCode with a real model; a real quota or a real login refused; servers of tools named by `tools`, with a real model; a context that is full; a third harness.

## 5. Identifiers no longer used

HA-01, HA-03, HA-15, HA-16, HA-22 to HA-26, HA-31, HA-40, HA-50, HA-51, HA-60 to HA-63 (S-132): removed, or said elsewhere.
