---
id: DEV-02
type: architecture
status: draft
concern: With what is Runizer written, checked and delivered?
---

# Tech stack, first draft

Rule of choice: what the platform provides first; a dependency when our own code would be riskier (S-74); each one is a decision. Versions read from the registry on 2026-12-23.

## 1. What the user receives

| Need | Choice | Why | Set aside |
| --- | --- | --- | --- |
| Language | **TypeScript 7.1** | decided (S-88) | Python, Go, Rust: `../ana/ana-20261222-language.md` |
| Runs on | **Node 24 or later** | maintained until April 2028. Node 22, written before, stops in April 2027 | Node 22 |
| Without Node | **one file made by Bun 1.5** | decided (S-88). Built and tested from part 1; given to users later (section 3) | |
| Workflow | **our own engine** | decided (S-89) | DBOS, LangGraph, go-workflows, XState, Restate, Temporal |
| Command line | **`commander` 15.1** | help, unknown commands and options; needs no other package | `parseArgs` of Node (no commands, no help), `yargs` (15 packages), `oclif` (a framework) |
| Settings | **`yaml` 2.9** | loses no key; needs no other package | a reader of our own |
| Forms of data | **`zod` 4.6** | one description gives the type, the check and the JSON Schema that a harness asks for; needs no other package | checks written by hand: three descriptions of the same thing, which end up differing |
| Storage | **text files** (JSON lines, Markdown, YAML) | readable without Runizer | SQLite |
| Git | **the `git` command** | what the human has, with their set-up | libraries that write git again |

**Three dependencies at run time, that need no other package.** `zod` is new: settings, lines of the journal, results of agents and events of a harness all come from outside and must be checked. Tried: a key unknown, a value not allowed, a number where a text is expected (`1.10`) are refused by their names; it works in the file made by Bun.

## 2. What the developers use

| Need | Choice | Why | Set aside |
| --- | --- | --- | --- |
| Tests | **the runner of Node** (`node:test`) | runs TypeScript as it is; nothing to install | `vitest` (some thirty packages) |
| Format and lint | **Biome 2.6** | one tool, 2 packages | ESLint and Prettier (some eighty packages or more) |
| Types | **`tsc`, strictest options** | refuses a state forgotten by `decide` (tried) | |
| Limits between pieces | **a test of ours** | a table and some twenty lines | `dependency-cruiser` (43 packages) |
| Agents in the tests | **a false harness, and a simulated model,** in TypeScript | no token (PR-18). The simulated model of `spikes/llm-sim/` is in Python and short (260 lines): written again, so that one language is enough | |
| Automatic checks | **GitHub Actions, on Linux,** with Node 24 and 26 | the code is there; no secret | |
| Building | **`tsc`** for npm, **`bun build --compile`** for the single file | Bun is installed apart from npm, at a fixed version, its checksum verified | a bundler |

During development nothing is built: Node reads TypeScript directly, if the code keeps to what can be erased (`erasableSyntaxOnly`: no `enum`, for instance).

## 3. How it is delivered

- **On npm first**, as `runizer` (the name was free on 2026-12-23), published by GitHub Actions without a stored key if npm still allows it (to be checked).
- **Then as single files on GitHub**, with their checksums, for Linux on x64 and arm64. **To be settled first: the licence.** Bun holds parts under the LGPL (JavaScriptCore, tinycc), which ask that a user may link the program again with their own version. Runizer being open source, this looks possible; the conditions must be read and the notices joined.
- **Versions `0.x`** until part 4 is finished: anything may change, and the notes say what.
- **Runizer never updates itself**, sends nothing about its use, and says its version in each journal.

## 4. The folders

```
src/<piece>/        one folder per piece of the C4 model, one file `index.ts` for what others may use
src/adapter/<harness>/
test/<piece>/       tests of a piece
test/stories/       whole program, with the false harness
test/tools/         false harness, simulated model
```
