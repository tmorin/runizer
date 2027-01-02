# Runizer

Runizer (repository `tmorin/runizer`) takes a software change from the need to a verified result, on its own, with any agent harness.

## Five principles, before everything else

They hold for the code, the documents, the plans and the reviews. AI agents make everything grow: these are here to stop it.

1. **DRY:** a thing is said, or done, in one place only.
2. **KISS:** the simplest that works.
3. **MECE:** no gap, no overlap.
4. **Lean:** only what serves a real need, seen and not supposed; try early, learn, correct.
5. **Rationalise:** to add is good; to measure what the addition changes, then remove what it makes superfluous, is better. Each change says what it removes, or that it looked and found nothing.

**The heart (S-157):** a wave, cut into runs, cut into tasks, each with its check. An agent codes; a program orchestrates and checks. **Now:** version 0.6 is finished; 0.7 is under way: npm (S-227), then the cut of a run (S-231). What is made, left or parked: `docs/roadmap.md`, section 4; when a version is finished: `docs/dev/dev-03-rules.md`, section 3.

**What Runizer is judged on (S-172):** how it carries a change through the life of a software, and what of it the project keeps: need, requirements, functional or not, design, plan, proofs, journal. Never the code against Claude Code alone.

## Before a change

- `docs/CLAUDE.md` says which document holds what, and which one wins.
- `npm ci` first, in each git worktree too: with a link to another `node_modules`, three tests fail. `npm run build` makes `dist/`.
- The pieces of `src/`, and what each may use: `docs/dev/dev-01-c4.md`, section 3.
- `src/agents/guides/` is made from `docs/spec/guides/` and is not in git: change the guide, never the copy.
- After a change in `docs/`, `python3 spikes/trials/roadmap.py` and `python3 spikes/trials/forms.py` say "all agree".
- Node 24 or 26. When which tests run:
  - while working: only those touched (`node --test <file>`, `--test-name-pattern`); a subagent that writes, only those that it wrote or changed.
  - `npm run check` (types, format, the common paths): after each change, about a minute. A story is a common path when its name ends with `@common`: one for each path a user takes often, no exception.
  - `npm run check:all` (every test): once before a batch of changes is pushed. It fails past 6 minutes: then a slow test is made cheaper, the limit is not raised. A removal is proposed to the operator, with the test that still covers the behaviour; no line or branch loses its coverage.
  - `npm run coverage` (every test, at least 90% of lines and branches, DR-19): run here before a batch of code is pushed. A floor, not a target.
  - The checks of GitHub run on each push: every test with Node 24 and 26, and the coverage. A red one is put right before anything else; a package is finished once they are green.
- A test is added only when it earns its time:
  - it names the bug that it catches, and it was seen to fail, for new logic as for a fix: break the code, then undo that edit alone by hand, never with `git checkout`, `reset` or `stash`;
  - a decision of the script is tested in memory (`test/engine/`, `test/domain/`); a story runs programs only for what only a program shows: git, processes, files;
  - one test for each branch: a variation of a branch already tested is not another test;
  - a reader does not ask for the test of a case that cannot happen.
- An existing test changes only if the requirement changed, if it asserts internals, to hold one more case, or to be cheaper; it stays as strict.
- The commit message says the tests added and the bug that each catches, the tests changed and why, and what is not covered.
- `spikes/llm-sim/` is a simulated model, for tests without tokens. Nothing of `spikes/` enters the product.
- The artifact "Runizer in brief" is the file `docs/vision.html` itself: it is updated from it, never by hand.

## Rules

- **Autonomous first: the human is in the loop on escalation only.** **A script does what a script can do; what an agent does, another agent validates.**
- **The language of the project is English**, for everything in it: code, comments, texts for agents, names of tests, documentation, commit messages, branches, pull requests. What is written in another language is translated before it is committed.
- Commits follow **Conventional Commits** (`docs:`, `feat:`, `fix:`, `chore:`, `test:`, `refactor:`…, optional scope).
- The code of a package starts only once its plan is accepted (S-145).
- Each change of the code is read by a fresh subagent before it is committed (DR-21), each deliverable before the operator is asked to decide. The reader is also asked what can be removed (S-152). One round, then a second agent checks the findings against the files (S-156): readings without end cost more than they find.
- **A fix in the code is checked against the specifications and the architecture** (`docs/spec/`, `docs/dev/`) before it is committed: read the requirements concerned in full, not from memory. If they differ, the code is wrong or the specification is corrected first (DR-22); both go in the same commit.
- The core ignores the harness (PR-16): nothing specific to Claude Code or OpenCode outside the adapters, because other models and harnesses follow (S-154).
- The core ignores the project too (S-231): what was seen in one project gives no rule, and above all no size, until it holds in any other.
- Never reuse a user's subscription credentials in a third-party tool (PR-17): official harness only.
- No tokens in CI (PR-18); tokens and keys are kept in `pass`, never in the repository.
- Nothing private enters the repository, commit messages included: no private project, nothing of the operator nor of their account or machine, no link to a session.
