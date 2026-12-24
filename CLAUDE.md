# Runizer

Runizer (repository `tmorin/runnizer`) takes a software change from the need to a verified result, on its own, with any agent harness.

## Five principles, before everything else

They hold for the code, the documents, the plans and the reviews. AI agents make everything grow: these are here to stop it.

1. **DRY:** a thing is said, or done, in one place only.
2. **KISS:** the simplest that works.
3. **MECE:** no gap, no overlap.
4. **Lean:** only what serves a real need, seen and not supposed; try early, learn, correct.
5. **Rationalise:** to add is good; to measure what the addition changes, then remove what it makes superfluous, is better. Each change says what it removes, or that it looked and found nothing.

**Where we are (2026-12-24):** a light run goes from the need to the commit, once with the real Claude Code (WP-01, `docs/ana/ana-20261224-wp-01.md`). The design had run far ahead of use, so all that comes after version 0.1 is set aside (S-149). **Now:** one small real need on Runizer itself, in a copy (S-150). The next steps are in `docs/roadmap.md`, section 2.

## Read in this order

1. `docs/vision.html`: the vision, in English (open it in a browser). The artifact "Runizer en bref" is the same page in French.
2. `docs/decisions.md`: the decisions of the operator.
3. `docs/spec/`: common ground, run, knowledge, agents, formats, engine, harness, scenarios, guides (state in `README.md`). Then `docs/roadmap.md`. `docs/later.md` is not to be read: it waits.
4. `docs/dev/`: C4 model, tech stack, principles and requirements of development, words of the code, interfaces (drafts).
5. `docs/ana/`: the reasons. `ana-20261222-trials.md` holds what was tried. `ana-20261222-cut.md` and `ana-20261222-part-1.md` are replaced (S-121), `ana-20261222-comparison.md` the needs of the comparison, `ana-20261222-language.md` the study of the language and of the workflow frameworks.

**The code:** `src/`, one folder for each piece of `docs/dev/dev-01-c4.md`. `npm run check` (types, format, tests), with Node 24 or 26.

`docs/CLAUDE.md` says which document wins. `spikes/llm-sim/` is a simulated model, for tests without tokens (`python3 -m unittest discover -s spikes/llm-sim`). `spikes/trials/` holds the trials, never taken into the product.

## Rules

- **Autonomous first: the human is in the loop on escalation only.** **A script does what a script can do; what an agent does, another agent validates.**
- **Everything in the repository is in English**: code, documentation, commit messages.
- Commits follow **Conventional Commits** (`docs:`, `feat:`, `fix:`, `chore:`, `test:`, `refactor:`…, optional scope).
- The code of a package starts only once its plan is accepted (S-145).
- Each change of the code is read by a fresh subagent before it is committed (DR-21), each deliverable before the operator is asked to decide. The reader is also asked what can be removed (S-152).
- **A fix in the code is checked against the specifications and the architecture** (`docs/spec/`, `docs/dev/`) before it is committed: read the requirements concerned in full, not from memory. If they differ, the code is wrong or the specification is corrected first (DR-22); both go in the same commit.
- The core ignores the harness (PR-16): nothing specific to Claude Code or OpenCode outside the adapters.
- Never reuse a user's subscription credentials in a third-party tool (PR-17): official harness only.
- No tokens in CI (PR-18); tokens and keys are kept in `pass`, never in the repository.
- Ids are stable and never renumbered.

## Project plugins

`.claude/settings.json` enables, from the official marketplace: `plugin-dev`, `skill-creator`, `security-guidance`,
`claude-md-management`.
