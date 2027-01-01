# Runizer

Runizer (repository `tmorin/runnizer`) takes a software change from the need to a verified result, on its own, with any agent harness.

## Five principles, before everything else

They hold for the code, the documents, the plans and the reviews. AI agents make everything grow: these are here to stop it.

1. **DRY:** a thing is said, or done, in one place only.
2. **KISS:** the simplest that works.
3. **MECE:** no gap, no overlap.
4. **Lean:** only what serves a real need, seen and not supposed; try early, learn, correct.
5. **Rationalise:** to add is good; to measure what the addition changes, then remove what it makes superfluous, is better. Each change says what it removes, or that it looked and found nothing.

**The heart (S-157):** a wave, cut into runs, cut into tasks, each with its check. An agent codes; a program orchestrates and checks. **Now:** version 0.5 of `docs/roadmap.md` is finished (`docs/ana/ana-20261229-wp-13.md`); in 0.6, the MCP server (WP-14) and the dashboard (WP-20) are made, and three packages are done in part (S-191 to S-194); the next one, what is learnt (WP-08, plan `docs/dev/version-0.6.md`, S-200), has its seven changes made: a run alone learns facts, tried, a wave learns, both write rules and decisions, the human confirms, removes, and says yes to what loosens, and the documents of the project are listed, indexed and corrected; it is finished: its trial is good and SC-12 is played whole (`spikes/trials/learn/README.md`). Then, of the plan that changes (WP-29), a refused commit is repaired (S-207); the rest is parked. Of measuring before choosing (WP-19), one sentence is made (S-208); its trial did not answer. The tests that serve (WP-16, S-210) are made: remembered between works, a run added to repair, the run at fault found, partial passes by the clock; it is finished: its real trial is good, and the two defects that it found are fixed (`spikes/trials/stuck/README.md`, step 5). Of what cannot be undone (WP-07, plan accepted as the specifications say), its four changes are made: an action is named, the human types yes, before the first run of a wave, or allows or forbids it in the settings, the script runs it once; it is not finished: its two trials and the tests with Node 24 are left (S-211).

**What Runizer is judged on (S-172):** how it carries a change through the life of a software, and what of it the project keeps: need, requirements, functional or not, design, plan, proofs, journal. Never the code against Claude Code alone.

## Before a change

- `docs/CLAUDE.md` says which document holds what, and which one wins.
- Node 24 or 26. When which tests run:
  - while working: only those touched (`node --test <file>`, `--test-name-pattern`); a subagent that writes, only those that it wrote or changed.
  - `npm run check` (types, format, the common paths): after each change, about a minute. A story is a common path when its name ends with `@common`: one for each path a user takes often, no exception.
  - `npm run check:all` (every test): once before a batch of changes is pushed. It fails past 6 minutes: then a slow test is made cheaper, the limit is not raised. A removal is proposed to the operator, with the test that still covers the behaviour; no line or branch loses its coverage.
  - `npm run coverage` (every test, at least 90% of lines and branches, DR-19): run here before a batch of code is pushed. A floor, not a target.
  - The checks of GitHub are switched off: what runs here is the only proof, so `npm run check:all` is run with Node 24 too before a package is declared finished.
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
- Never reuse a user's subscription credentials in a third-party tool (PR-17): official harness only.
- No tokens in CI (PR-18); tokens and keys are kept in `pass`, never in the repository.
- Ids are never renumbered: code, tests and commits cite them.
