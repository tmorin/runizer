# Runizer

Runizer takes a software change from the need to a verified result, on its own, by driving Claude Code for you. Your project must already have automated tests: Runizer runs them to prove that the change works, and stops if there are none.

## Why not the coding agent alone?

Because the agent that writes the code should not be the one that says it is done. **An agent codes; a program orchestrates and checks:**

- the program commits, runs your tests and counts what is proven: an agent cannot skip a step;
- each criterion is tied to a test or a command that the program runs or, failing that, to what a fresh agent read: the result says which;
- the change is read by another agent, which can refuse it;
- what was asked, designed, tried, refused and proven stays in your project, beside the code.

One example, and not a benchmark: [an export button](spikes/trials/calm/button.md) in an editor, in a project of three languages with 6,000 tests. It took 2 h 35 and $15.53, without a question. All 17 checks passed, but the agent that reads the change refused it: the export lost pasted text. Runizer had it corrected before the end.

## Where it is

**Version 0.6, in development: run from its sources, not on npm.** It works on Linux, with Claude Code only, and was tried on few real projects. The [roadmap](docs/roadmap.md) says what comes next.

## Before you start

- **You need** Node 24 or 26, git, Claude Code installed and logged in, and a project whose tests can write a report in JUnit XML.
- **It spends on your own Claude account, and no limit is set by default.** A small change launches about 5 to 10 agents, a bigger need several dozen; it lasts from minutes to hours. Set a limit with `--cost`. Runizer checks it before it starts each agent, so the total can end a little above. At the limit, it stops and asks you.
- **Runizer is not a sandbox.** Its agents change files and run commands on your machine, with the rights that you gave to Claude Code. Begin with a project that you can afford to lose, on a machine without the keys of production. Forbid in Claude Code (`deny` rules) what cannot be undone, but such a rule does not stop a script that does the same thing.
- **The agents need the right to work.** In the project, open `claude` once to trust the folder, and allow what they need in `.claude/settings.json`, with your own commands: the one for all the tests, and the one for a single test. If an agent cannot finish without a right, Runizer pauses and names it. For instance:

```json
{ "permissions": { "allow": ["Edit", "Write", "Bash(npm test:*)", "Bash(npx jest:*)"] } }
```

## Try it

```sh
git clone https://github.com/tmorin/runizer
cd runizer
npm ci
npm run build
alias runizer="node $PWD/dist/cli/main.js"
```

The alias lasts as long as the terminal. Then, in the folder of your project, on the branch to start from, with everything committed:

```sh
runizer start --run --cost 5 "<one small change>"
```

It finds your tests, says what it will do, and works on a branch of its own. Leave the files of this folder alone until it stops. At the end, it gives the result, the page that says what is not proven, and the lines to type to keep the work or to drop it. It pushes nothing unless the settings ask for it.

For more than one commit, leave out `--run`: the need becomes a *wave*, cut into *runs* of one commit each.

## While it works

| Command | What it does |
| --- | --- |
| `runizer status` | where the work is, and what to type |
| `runizer answer <question> <option> "<words>"` | answers a question, then goes on |
| `runizer pause` | stops at once |
| `runizer start` | goes on after a pause or a cut |
| `runizer close` | ends the work; what is not finished is put aside in git |
| `runizer dashboard` | writes one page to open in a browser, `.runizer/local/dashboard.html` |

`runizer --help` says the rest. The record of each work is in `.runizer/waves/`, committed with it: if your project is public, so is the record. The settings, all optional, are in `.runizer/settings.yaml`, for instance:

```yaml
limits:
  cost: 20
  off_limits: [infra/]
```

## Let your assistant drive it

Paste in its instruction file the two lines at the end of `runizer --help`. Or add Runizer once as a server of tools (MCP), for all your projects:

```sh
claude mcp add --scope user runizer -- node <folder of runizer>/dist/cli/main.js mcp
```

**An assistant can answer a question and raise the limit of cost:** keep an `ask` rule of Claude Code on `mcp__runizer__answer`. By MCP, it can neither allow what cannot be undone nor loosen a protection.

## To read

- [The vision](docs/vision.html): how it works. GitHub shows its source, so open it from your clone.
- [The rules of the project](CLAUDE.md) and [its documents](docs/CLAUDE.md), to contribute.

## License

[Apache 2.0](LICENSE)
