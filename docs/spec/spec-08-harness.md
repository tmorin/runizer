---
id: SPEC-08
type: specification
status: draft
concern: What Runizer asks of a harness, what it gets back, and how a harness drives Runizer
---

# Link with the harness

There are two links, and they must not be confused:

| | Who calls | Through |
| --- | --- | --- |
| **A. Runizer launches its agents** | Runizer calls a harness, without a conversation | one adapter for each harness: sections 1 to 6 |
| **B. The human's assistant drives Runizer** | the harness of the human calls Runizer | the commands, or `runizer mcp`: section 7 |

The two harnesses may be different. Only an adapter holds the name of a harness (PR-16): what is said here of Claude Code and OpenCode is an example, tried on the date given.

## 1. What an adapter does

| Asked of it | It answers |
| --- | --- |
| **Are you there?** | installed or not, version, and whether this version was tried |
| **Launch** | the events below, as they come, then one end |
| **Stop** | when it has ended, or after 10 seconds: then the script kills what bears the mark (CG-16) |
| **What do you know?** | the facts of section 5: never computed elsewhere |

| Id | Who | Requirement |
| --- | --- | --- |
| HA-01 | S | An adapter decides nothing: it translates. It holds no rule of the wave nor of the run, and writes no line in the journal |
| HA-02 | S | The same set of tests passes for every adapter, against its real harness and a simulated model (section 8). An adapter that fails one of them is not delivered |
| HA-03 | S | A version older than the oldest one tried is refused at the start, by name. A newer one is used, and the page says "not tried with this version" |

## 2. What a launch gives to the harness

| | |
| --- | --- |
| Folder | that of the run: the repository, or its copy |
| Brief | the text of `spec-05-agents.md` |
| Form | the outer form (`spec-06-formats.md`, section 8), always the same |
| Model, effort | from the size and the effort asked (CG-30) |
| Tools | the short list, plus `tools` |
| Folders to read | see HA-13 |
| Mark | a variable of the environment, with the name of the launch |
| Session to continue | only for a result to correct (FM-40) |

| Id | Who | Requirement |
| --- | --- | --- |
| HA-10 | S | The brief goes by the standard input or the body of a request, never in the command line: there it is limited in size, and seen by the other users of the machine |
| HA-11 | S | **The short list is made by taking tools away, never by allowing.** With OpenCode, "allow" given at the launch wins over a "deny" of the project (tried): it would bypass a guardrail (CG-18) |
| HA-12 | S | The tools: read, edit, write, run a shell command, search by name, search in the text. Each adapter gives their names. Neither the tool that launches agents, nor the one that asks the human a question, nor the one that opens skills is there. The servers of tools (MCP) of the human are not loaded, unless `tools` names one of them |
| HA-13 | S | **A launch may read** its own folder, the folder of its inputs, and the repositories declared in `repos` (CG-8E). When a harness refuses to read elsewhere than in the folder of the launch, the adapter gives it these folders, and no other. This is the only right that Runizer adds (see section 9) |
| HA-14 | S | The environment is that of Runizer, plus the mark, and without the variables by which a harness says "I am launched from inside myself". It is never written in a log (DR-09) |
| HA-15 | S | The set-up of the human is used as it is: their login, rules, hooks, instruction files of the project. Runizer writes none of it |
| HA-16 | S | A session is kept by the harness, where it usually does. Runizer keeps only its name, and never reads its content there |

## 3. What comes back

**While it moves,** six events. Anything else is kept in `raw/<launch>/` and used for nothing.

| Event | Holds | Used for |
| --- | --- | --- |
| `started` | session, version, model really used | the measures |
| `step` | an answer or a tool finished, tokens | CG-16, the dashboard |
| `refused` | the tool, the words of the harness | CG-19 |
| `busy` | the server of the model does not answer; when it will be tried again | HA-24 |
| `quota` | share used, windows, time when each one starts again | CG-92 |
| `noted` | another model than the one asked, context made shorter | the measures |

**At the end,** one of these:

| End | When | What Runizer does |
| --- | --- | --- |
| `answered` | a result in the outer form | checks it (FM-40) |
| `malformed` | an end without a result, or not in this form | once more (CG-15) |
| `refused`, with `login`, `model`, `right` or `other` | nobody is logged in; the model does not exist or is not allowed; no right to write or to run | a block `missing-access` at once (CG-B9) |
| `quota` | the limit is reached | pause (CG-92) |
| `stopped`, `killed` | by Runizer | CG-16, CG-97 |

| Id | Who | Requirement |
| --- | --- | --- |
| HA-20 | S | **The exit code and the word "success" prove nothing.** Claude Code says `success` with an error; OpenCode ends with 0 and no result when a tool is refused (tried). Only a result in the right form is an answer |
| HA-21 | S | If the harness cannot impose a form, the result is the last text of the agent, which must be JSON alone; JSON between two lines of three backquotes is accepted. Nothing is looked for inside a sentence |
| HA-22 | S | A refusal of login is known at its first sign, and the launch is stopped: a harness may try again for minutes before it says so (tried: Claude Code, 10 tries, on an error 401) |
| HA-23 | S | A refusal of a tool does not end the launch for Runizer. If the harness ends there, without a result, it is `malformed`, and the next launch is told which tool was refused |
| HA-24 | S | The harness tries again by itself when the server is busy. After 10 minutes without a step, the launch is stopped and treated as a quota without a time (CG-92): the wave waits, tries again every 30 minutes, and no round is counted |
| HA-25 | S | The tokens are those of the launch, not of the session continued. What the harness does beside the work (a title, a summary) is counted when it says it |
| HA-26 | S | Events are read as they come, and tolerantly: an unknown event or key is ignored. A known one whose form has changed is said once, as `noted`, with the version |

## 4. Models

| Id | Who | Requirement |
| --- | --- | --- |
| HA-30 | S | An adapter has a model for `small`, `medium` and `large` only if its harness has names that last ("the latest of this size"). Otherwise every size is the model that the human chose in the harness, unless `models` of the settings says more; it is said at the start |
| HA-31 | S | An effort that the harness or the model does not know is left out, and noted in the measures |

Claude Code has such names. OpenCode works with many providers, and has none: without `models.opencode`, all the launches use one model, and the rise of CG-32 plays on the effort alone.

## 5. What each adapter knows

| | Claude Code (2.1.357) | OpenCode (1.19.6) |
| --- | --- | --- |
| Door | `claude -p`, one process per launch | `opencode serve`, one server per launch, on this machine only, with a password made for it |
| Brief | standard input | body of the request |
| Form imposed | yes | yes, by the server; `opencode run` cannot |
| Tools taken away | list of the tools that exist | `deny` for each other tool |
| What is not granted | refused, and the agent goes on | almost everything is granted unless the human says otherwise. "Ask" is refused, and ends the launch |
| Reading elsewhere | refused; given by `--add-dir` | refused; given by `external_directory` |
| Busy server | an event at each try | an event `retry` by the server; nothing by `opencode run` |
| State of the quota | yes, at each launch | no: known only when it is refused |
| Stop | TERM ends all in 2 seconds | TERM left two processes alive, or did nothing during a retry: the mark is needed |
| Session continued | yes | yes |
| Inside itself, says it by | `CLAUDECODE` | `OPENCODE` |
| Set-up files (CG-24) | `.claude/`, `.mcp.json` | `opencode.json`, `opencode.jsonc`, `.opencode/` |
| Skills of a project (AG-30) | `.claude/skills` | the same, `.opencode/skill`, `.opencode/skills`, `.agents/skills` |
| Instruction files | `CLAUDE.md` | `AGENTS.md` |

| Id | Who | Requirement |
| --- | --- | --- |
| HA-40 | S | The adapter gives, for each refusal of CG-B9, the line that the human must type or write, for its harness |
| HA-41 | S | With a harness that grants everything unless told otherwise, the start says so once: "agents may write and run anything here". Runizer does not make it stricter (S-20) |

## 6. When a harness changes

| Id | Who | Requirement |
| --- | --- | --- |
| HA-50 | S | Facts of section 5 are tests, not text: each one has its test in the set of HA-02. A new version that breaks one is seen there, before a human meets it |
| HA-51 | S | A wave goes on with another version of the harness than at its start; the measures hold the version of each launch. It does not go on with another harness (CG-23) |

## 7. The assistant of the human

Requirements CG-94, CG-B0 to CG-BA hold. In addition:

| Id | Who | Requirement |
| --- | --- | --- |
| HA-60 | S | Nothing in this link depends on a harness: any program that can type a command, or that knows MCP, drives Runizer |
| HA-61 | S | The harness Runizer is launched from (CG-26) is known by its variable, whose name the adapter gives; its value is not used. `--harness` and the settings come first |
| HA-62 | S | An assistant whose harness stops a command left open for too long launches `start` again: nothing is lost (CG-B2). `--help` says it |
| HA-63 | S | An assistant without the means to be woken reads `status` when its human speaks; the message of CG-6A tells the human in the meantime |

## 8. Stories to test

For each adapter, with its real harness and a simulated model:

| Story | Expected |
| --- | --- |
| A launch that writes a file, runs a command and answers | `started`, `step`, `answered`; tokens right |
| An end without a result, a sentence around the JSON, an unknown key | `malformed` |
| Two launches in a row, one continues the other | the second has its own tokens |
| The project denies the shell; or one command | the tool is not there, or `refused`; never run |
| The human's rules ask before the shell | `refused`; never a launch that waits |
| Reads in the folder of the inputs, in a repository declared, elsewhere | yes, yes, refused |
| Stopped while a command moves that has left its group | nothing left, in 15 seconds at most |
| The server says 401, 403, 404, 429, 529 | `refused` with `login`, `login`, `model`; `busy`, `busy` |
| The server is busy for 11 minutes (clock replaced) | stopped; the wave waits; no round |
| A brief of 300 000 characters | received whole |
| An unknown event | ignored |
| The tool that launches agents, the skills | not in the list that the model receives |

## 9. What was tried, what was not

Without tokens, 2026-12-23, Linux: `spikes/trials/claude_edges.py`, `opencode.py`, `opencode_server.py`; before: `stop.py`, `real_claude.py`, `grants.py`, `skills.py`.

**What HA-13 gives away.** With Claude Code, a folder added for reading is also open to writing if the human lets edits pass without asking (tried). The script then sees the change and undoes it (CG-8E). Without this right, an agent cannot read a second repository, nor its inputs when it works in a copy: every launch of a lane would fail.

**Not tried:** OpenCode with a real model; its server for a whole launch with tools; the real message of a login or a quota refused (the simulated server only gives the number); servers of tools named by `tools`; what each harness does when the context is full.

## 10. Chosen here

Not settled before, open to correction:

- OpenCode is driven through its server, not by `opencode run`, which says nothing when the server of the model is busy.
- 10 minutes for a busy server.
- A newer version of a harness is used, not refused.
- All sizes are the same model with OpenCode, unless the settings say more.
