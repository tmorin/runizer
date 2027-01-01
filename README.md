# Runizer

Runizer takes a software change from the need to a verified result, on its own, with the coding agent you already use.

**An agent codes; a program orchestrates and checks.** A need becomes a *wave*, cut into *runs*, cut into *tasks*. Each has its check. What a script can check, a script checks; what an agent does, another agent reads. What was asked, designed, tried, refused and proven stays in your project, beside the code.

## Where it is

**In development: not released, and not on npm.** It works from its sources, on Linux, with Claude Code. It is being made version by version: see the [roadmap](docs/roadmap.md) for what is there and what is not.

## Try it

It needs Node 24 or 26, git, and Claude Code installed and logged in. **It launches agents on your own account: a small change takes a few launches, a wave takes many.**

```sh
git clone https://github.com/tmorin/runnizer
cd runnizer
npm ci
npm run build
node dist/cli/main.js --help
```

Then, in the folder of a project that has tests, on the branch to start from:

```sh
node <folder of runnizer>/dist/cli/main.js start --run "<one small change>"
```

It works on a branch of its own, and pushes it only if the settings say `exit: push`. At the end, it says which lines keep the work, and which drop it.

**The agents change files and run the tests of your project on your machine, with the rights that you gave to Claude Code there.** Runizer is not a sandbox: begin with a project that you can afford to lose. What protects from a command that cannot be undone is what Claude Code is not allowed to run (its deny rules), and accounts and keys that are not on the machine; a rule on a command does not see what a script run by `node` or `npm` does. Runizer itself runs such a command when the plan names it: once, on the yes that you type, or on `actions.allow` of the settings.

## Drive it by MCP

So that your assistant drives it by tools, without a shell, add it once, for all your projects (with Claude Code; Runizer never does it for you):

```sh
claude mcp add --scope user runizer -- node <folder of runnizer>/dist/cli/main.js mcp
```

The assistant calls `start`, then `follow`, which replies when the work stops. **An assistant can answer a question and raise the limit of cost:** keep the approval of your harness on the tool `answer` (in Claude Code, an `ask` rule on `mcp__runizer__answer`). It cannot give the yes to what cannot be undone, nor loosen a protection: only you can, in a terminal. A time limit that you set on the calls of MCP (`MCP_TOOL_TIMEOUT`, or `timeout` of the server) cuts `follow`: the work goes on, and the assistant calls it again.

## Follow it on a page

`runizer dashboard`, typed in the folder of the project (`node <folder of runnizer>/dist/cli/main.js dashboard`), writes `.runizer/local/dashboard.html` and ends: whether you are awaited, what moves, each criterion with its proof, the runs. Open it in a browser. It does not change by itself: type the command again. It stays on your machine, never committed, until you or your assistant show it.

## To read

- [The vision](docs/vision.html), one page, to be opened in a browser
- [What each document holds](docs/CLAUDE.md)
- [The rules of the project](CLAUDE.md)

## License

[Apache 2.0](LICENSE)
