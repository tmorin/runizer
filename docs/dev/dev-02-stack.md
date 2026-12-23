---
id: DEV-02
type: architecture
status: draft
concern: With what is Runizer written, checked and delivered?
---

# Tech stack, second draft

Rule of choice: LTS first (S-94, DP-07); what the platform provides first; a dependency when our own code would be riskier (S-74); each one is a decision. Versions read from the registry on 2026-12-23. **Each choice was tried together with the others on Node 24,** in a small program (a part is kept in `spikes/trials/stack/`; the figures were measured once).

## 1. What the user receives

| Need | Choice | Why | Set aside |
| --- | --- | --- | --- |
| Language | **TypeScript 7.1** | decided (S-88) | Python, Go, Rust: `../ana/ana-20261222-language.md` |
| Runs on | **Node 26, the active LTS;** Node 24 accepted | 26 is LTS since 2026-10-28, maintained until April 2029. 24 is still maintained, until April 2028: accepting it costs one more line in the automatic checks | Node 22 (ends in April 2027); a version not yet LTS |
| Without Node | **one file made by Node 26 itself** (S-98) | the same program and the same LTS as everywhere else | Bun: no LTS, parts under the LGPL |
| Workflow | **our own engine** | decided (S-89) | DBOS, LangGraph, go-workflows, XState, Restate, Temporal |
| Command line | **`commander` 15.1** | help, unknown CLI commands and options; needs no other package | `parseArgs` of Node (no commands, no help), `yargs` (15 packages), `oclif` (a framework) |
| Settings | **`yaml` 2.9** | loses no key; needs no other package | a reader of our own |
| Forms of data | **`zod` 4.6** | one description gives the type, the check and the JSON Schema that a harness asks for; needs no other package | checks written by hand: three descriptions of the same thing, which end up differing |
| MCP server | **`@modelcontextprotocol/server` 2.6** | the official kit; brings two small packages, and `zod`, already there. Tried with Claude Code | version 1 of the kit (95 packages); a protocol written by hand |
| Dashboard | **`node:http`, one page without a framework** | tried: three screens, live, no dependency (`spikes/trials/dashboard/`) | React and others, Express |
| Storage | **text files** (JSON lines, Markdown, YAML) | readable without Runizer | SQLite |
| Git | **the `git` command** | what the human has, with their set-up | libraries that write git again |

**Four dependencies at run time,** six packages in all. `zod` is new: settings, lines of the journal, results of agents and events of a harness all come from outside and must be checked. Tried: a key unknown, a value not allowed, a number where a text is expected (`1.10`) are refused by their names; it works in the single file; 20 000 lines of journal checked cost 25 ms more than reading them. Each library slows the start of a CLI command: from 34 to 50 ms for Node alone, from 160 to 220 ms with the first three, depending on the machine; the kit of MCP is loaded only by `runizer mcp`. Target: an answer in less than 0.3 s. **The margin is thin.** Tried: the program gathered in one file starts twice as fast; this is done for npm too if the target is missed.

**Who has an LTS?** Only Node. TypeScript, Biome, `commander`, `yaml`, `zod`, and the kit of MCP have none: the last stable version is taken, at an exact number. Tried on Node 26.15 on 2026-12-23: the CLI commands, the settings, the forms, the MCP server, the tests and the types all work.

## 2. What the developers use

| Need | Choice | Why | Set aside |
| --- | --- | --- | --- |
| Tests | **the runner of Node** (`node:test`) | runs TypeScript as it is, nothing to install, as quick as `vitest`. | `vitest` (some thirty packages) |
| Format and lint | **Biome 2.6** | one tool, 2 packages | ESLint and Prettier (some eighty packages or more) |
| Types | **`tsc`, strictest options** | refuses a state forgotten by `decide`. Run on the tests too, as the runner of Node does not check types | |
| Limits between pieces | **rules of Biome,** one per piece | tried for the pure piece; a small test of ours if it is not enough | `dependency-cruiser` (43 packages) |
| Types of Node | **`@types/node`** | needed by `tsc` | |
| Agents in the tests | **a false harness, and a simulated model,** in TypeScript | no token (PR-18). The simulated model of `spikes/llm-sim/` is in Python and short (260 lines): written again, so that one language is enough. The false harness is a program that takes the place of the command `claude` in the PATH of the tests: it receives the same arguments and sends the same events, with results prepared for the test. So the real adapter is tested, and the product has nothing added for the tests | |
| Automatic checks | **GitHub Actions, on Linux,** with Node 24 and 26 | the code is there; no secret | |
| Building | **`tsc`** for npm, **`node --build-sea`** for the single file | the code must first be gathered into one file. `rolldown` (version 1, no script at install), a tool of development (S-103) | `esbuild` (still 0.x, a script at install) |

During development nothing is built: Node reads TypeScript directly, if the code keeps to what can be erased (`erasableSyntaxOnly`: no `enum`, for instance).

**A hole, and how it is closed.** Biome does not see a forgotten `await` on a file operation: a line could be believed written when it is not. `oxlint` sees it (tried), at the price of a second tool. A simpler way: files are used through the calls of Node that wait (`writeSync`, `fsyncSync`), and the others are refused by Biome (DR-07). Only processes are waited for.

## 3. How it is delivered

- **On npm first**, as `runizer` (the name was free on 2026-12-23), published by GitHub Actions without a stored key, with the proof of its origin that npm gives (documented by npm; asks for a public repository). The first publication is made by the operator, at 1.0 at the latest; before, a file made on the machine is installed.
- **At 1.0, also as single files on GitHub**, with their checksums, for Linux, made by Node 26 (S-98). Tried: it works on a machine without Node, CLI commands and MCP server included, and starts in 0.15 s. 156 MB, some 30 MB once compressed. It asks for glibc 2.28 or later, `libatomic`, `libstdc++` and `libgcc_s`: so not Alpine. Before the first one is given, the licences of Node and of the six packages are joined (DR-26); all are compatible with ours. Node still marks this function "active development": the exception to DP-07 is accepted, as only this file depends on it, npm does not.
- **Installed once per machine, at an exact version** (S-113): `npm install -g runizer@<version>`. No script runs at install.
- **The README shows, on its first screen:** what it does; what it needs; the two things to type; what it writes; how to limit the cost; what it never does; how to leave.
- **Versions `0.x`** until 1.0 (`../roadmap.md`): anything may change, and the notes say what.
- **Runizer never updates itself**, sends nothing about its use, and says its version in each journal.

## 4. The folders

```
src/domain/<subject>/   wave, run, loop, question, tests, statement, knowledge, profile, changes
src/<piece>/        one folder per piece of the C4 model, one file `index.ts` for what others may use
src/adapter/<harness>/  the names of a harness are nowhere else
src/agents/guides/  the guides, made from docs/spec/guides by a script, without the ids (GD-02),
                    before the tests and before the package is built; not in git
test/<piece>/       tests of a piece, same folders as src/
test/stories/       whole program, with the false harness
test/tools/         false harness, simulated model
review.md           the last review of the code (DR-21): the hash of what it read (src/, test/ and the
                    settings of the checks), what it broke, its findings. One file, replaced
                    each time: git keeps the others
```
