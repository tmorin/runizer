---
id: ANA-20261223-FIRST-USE
type: analysis
status: decided (S-112 to S-118)
authority: decision-support
concern: From "somebody hears of Runizer" to "the first run is finished and understood", with the fewest things to do and no surprise.
---

# The first use

Three fresh agents worked on it: one walked five persons through the documents, one looked at how an assistant learns that a tool exists, one compared a dozen tools. The rights of the agents were then tried. A fourth agent attacked the draft: two recommendations fell, three changed. **Tried**, **read** and **supposed** are told apart. A *harness* is the program that runs an agent (Claude Code, OpenCode). (F-n) marks what section 8 asks.

## 1. In short

**Install, then ask. Nothing else is required.** No `init`, no wizard, no check-up command, no settings file: `start` checks everything before it spends anything, says what it will do, and at the end says how to keep or drop the work.

## 2. The path

| # | Who | What |
| --- | --- | --- |
| 1 | human, once per machine | `npm install -g runizer@0.x.y` |
| 2 | human, to their assistant | "With runizer, fix the date in the invoice footer." |
| 3 | assistant | reads `runizer --help`, then leaves in the background `runizer start --run "Fix the date in the invoice footer"` |
| 4 | Runizer | checks, says what it will do (section 4), works |
| 5 | assistant | is woken by a question or by the end; passes on the question |
| 6 | Runizer, at the end | what is proven, where the page is, how to keep or drop the work |

Without an assistant, the human types the same things. **To try without touching one's folder:** `git worktree add ../try`, then start there (S-97). It makes a branch `try`, from which the work leaves and to which it comes back.

## 3. What `start` checks first

Already there: system, settings, harness, lock, files changed, a repository with a commit, restore point. Four checks are added. **All the problems are shown at once,** each with what was found and what to type; then: "nothing written, no agent launched".

| Added check | Why |
| --- | --- |
| The version of Node | npm only warns |
| The folder is on a branch, not on a lone commit | otherwise there is nowhere to come back to. The refusal gives the line to type: `git switch -c <name>` |
| The name and address of the author of commits, when commits are made | tried: without them the commit fails, at the very end, once all the work is paid. `git var GIT_COMMITTER_IDENT` tells it at once |
| The harness: if the start does not come from one, the only one installed is used, and said; with several, the refusal gives their names (F-9) | typed by hand, a start has no harness "it was launched from", and CG-26 refuses it |

**Not known before the first launch:** whether the harness is logged in, and whether agents have the rights they need. When the harness refuses for one of these two reasons, Runizer stops at the first refusal, repeats the message of the harness, and gives the line to record there. It launches neither a second try nor a diagnosis. Who approves each request by hand has nothing recorded: they meet this once. It concerns only an agent that can write nothing or run nothing at all; for one action refused among others, CG-19 stays.

## 4. What `start` says, each time

For a run alone on its own branch:

```
run 20261223-invoice-footer-7f3a, by claude-code, profile LOW, no settings file
branch  runizer/20261223-invoice-footer-7f3a, from main; one commit; never pushed nor merged
writes  .runizer/ and docs/knowledge/, in that commit
cost    no limit; the quota is shared with this conversation
tests   command unknown: it is looked for, then the whole suite runs once
```

It is the same text at the first start and at the hundredth: no "first time" to remember. Nothing is asked, the work goes on. The lines are computed from the case: a wave, several repositories, no commit, the current branch. As `start` is in the background, `--help` tells the assistant to pass them on at once. **No forecast of the cost** at the first start, since any figure would be invented; later, the range measured in this project is shown.

At the end, when the run is done:

```
done    3 checks proven. Page: .runizer/local/waves/20261223-invoice-footer-7f3a/page.md
keep    git switch main && git merge runizer/20261223-invoice-footer-7f3a
drop    git switch main && git branch -D runizer/20261223-invoice-footer-7f3a
```

`keep` and `drop` were tried in the plain case: they work, and leave the files not known to git alone. They are shown only when they work as typed; otherwise (a file changed since by the human, a run blocked, no branch) the page says what to do.

## 5. How the assistant knows

| Way | Verdict | Why |
| --- | --- | --- |
| **The human names Runizer, `--help` does the rest** | **the default** | nothing to set up. `--help` is written for an assistant too: when to take `--run`, leave `start` in the background, do not poll, pass on the questions |
| Eight lines in the instruction file (`CLAUDE.md`, `AGENTS.md`) | optional | the assistant then thinks of it by itself. About 150 tokens per conversation. In a project, a colleague without Runizer reads them too |
| MCP server | optional | for an assistant without a shell. It does not wake the assistant |
| Skill | not now | useful only if the lines cost too much |
| Plugin | no | one per harness |

- **Runizer prints the lines, at the end of `--help`; it never writes them.** It writes no set-up file of a harness, and no right.
- **The agents launched by Runizer read these lines too.** The guard is CG-96, which refuses them any command on the work they serve, except reading.
- **Not tried:** whether a real assistant, told only "with runizer", does all this well. To be tried as soon as there is a program.

## 6. The rights of the agents

Decided by the operator (S-112): agents have the rights that the harness already has in the folder. Tried with the real Claude Code 2.1.357 and a simulated model (`spikes/trials/grants.py`):

| Rights | An agent launched without a conversation |
| --- | --- |
| recorded in the account, or in the folder (`settings.local.json`) | has them |
| account in mode "accept edits" | writes files, runs simple file commands; other commands not tried |
| the same, in a copy made by `git worktree` | has them |
| the same, in a copy made by `git clone` | does not |
| nothing recorded | cannot write nor run a command |
| tools given by the launch (`--allowedTools`) | has them, even if the human recorded nothing; what the human forbids stays forbidden |

So: Runizer gives no right at the launch, though it could; the short list of S-86 says which tools exist, not which are allowed. The copies of WV-70 are worktrees. A right given for one conversation only is recorded nowhere, and should not follow (supposed). OpenCode: not tried; its documentation says that it allows everything by default.

## 7. Special cases

| Case | What happens |
| --- | --- |
| **Files not known to git** (notes, drafts) | CG-83 does not say whether they stop the start. Proposed: they are listed and the start goes on. They are treated as a change made by someone else, there from the start: never committed, and the wave asks before writing one, or taking in one of the same name (CG-89). Tried: without this rule, an agent rewrites a note, it is committed, and the text of the human is lost. Changed files that git knows still stop the start (S-39) |
| **All the tests fail at the first pass** | often a project not made ready: dependencies missing, database off. No new rule: the repair fails, its diagnosis says "missing access", and the human is asked to unblock |
| **No test at all** | already covered: checks by command or by reading |
| **A slow suite** | the first complete pass is long, once; it is said at the start |
| **The project says "never commit"** in prose | the script does not read prose. The lines of section 4 say what will be done; `commit: never` exists in the settings for a run alone |
| **A small fix, first run** | it is never light, as the test command is not known (RN-14). Said, and accepted |
| **A colleague clones the project** | nothing to do: the files kept are Markdown and measures. To work with it, they install it |
| **Runizer is updated during a wave** | proposed: the journal carries the number of its form. A version that does not know this form refuses, and names one that does. An update that corrects a defect can thus go on with the wave |
| **Leaving** | `npm uninstall -g runizer`. What stays: `.runizer/`, `docs/knowledge/`, branches not merged. All are plain files, to keep or delete |

**The other tools** (a dozen compared). Those for agents copy their prompts into the project: 30 files for Spec Kit, 55 for Task Master (tried on 2026-12-23, nothing kept). Each update then becomes a merge, and colleagues drift apart: their users complain of it. Runizer keeps its prompts in its package. Wizards stop working without a terminal, and an assistant has none: this was seen with Changesets and ESLint.

**Refused:** a wizard; an install script; a check of updates; statistics of use; writing the set-up of a harness; a command to uninstall.

**The first screen of the README:** what it does, in one sentence; what it needs; the two things to type; what it writes; how to limit the cost; what it never does; how to leave.

## 8. Questions for the operator

**Accepted by the operator on 2026-12-23,** as recommended. The specifications (CG-B6 to CG-BA) are the reference from now on. F-8 is done by the operator.

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| F-1 | Installed once per machine, without `init`, wizard nor check-up command? | yes | `start` checks everything, and the settings are optional |
| F-2 | `start` always says what it will do, and the end says how to keep or drop the work? | yes | otherwise the human discovers a branch and folders |
| F-3 | Nothing to set up for the assistant: "with runizer" is enough; the lines for the instruction file are optional, and pasted by the human? | yes | the fewest things to do; nothing imposed on colleagues |
| F-4 | Files not known to git do not stop the start, and are protected as the changes of someone else? | yes | the rule of CG-89 already exists. Changes CG-83 and makes S-39 precise |
| F-6 | After an update, a wave goes on if the new version knows the form of its journal? | yes | an update may be what unblocks it |
| F-8 | Reserve the name `runizer` on npm now? | yes, by the operator | the name was free on 2026-12-23, and anyone could take it |
| F-9 | Typed by hand, without a harness named: take the only one installed? | yes | otherwise a first start by hand is always refused. Changes CG-26 |

**Fallen after the challenge:** F-5, a question when all the tests are red (it cannot be told apart from an honest failure, and "unblock" already covers it); F-7, "no commit" chosen at the start (it is the less safe way to try, and CG-22 forbids it).
