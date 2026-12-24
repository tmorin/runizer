# Runizer

Runizer (repository `tmorin/runnizer`) takes a software change from the need to a verified result, on its own, with any agent harness. The design is done; the code is made package by package.

**Where we are (2026-12-24):** the vision and the specifications are settled. The trials are done; the product will be in TypeScript with its own small engine (S-88, S-89). The whole product is designed; one roadmap covers it all, with its versions and work packages (S-119 to S-122): `docs/roadmap.md`, accepted (S-145), which alone sorts features by version. The global review is done and its points decided (S-95 to S-105). Statements and traceability are decided (S-106 to S-111), and the first use too (S-112 to S-118). The documents made before the roadmap (S-120): agents (`spec-05-agents.md`), formats (`spec-06-formats.md`), engine (`spec-07-engine.md`), link with the harness (`spec-08-harness.md`), guides of the activities (`docs/spec/guides/`, accepted, S-139; changed by S-140 to S-143; measured twice, `spikes/trials/guides-effect/`), scenarios (`spec-09-scenarios.md`, accepted, S-144). The engine and the link were made lighter (S-132 to S-135), and a whole light run was tried with the real Claude Code (S-136, `spikes/trials/light-run/`). **WP-01 is finished** (S-146): a light run goes from the need to the commit, once with the real Claude Code; what it taught is in `docs/ana/ana-20261224-wp-01.md`. **Now:** the plan of WP-02, `docs/dev/wp-02.md`, written and proposed: to be accepted by the operator before any code. Things once went too fast: the code of a package starts only once its plan is accepted (S-145).

## Read in this order

1. `docs/vision.html`: the vision, in English (open it in a browser). The artifact "Runizer en bref" is the same page in French.
2. `docs/decisions.md`: the decisions of the operator.
3. `docs/spec/`: common ground, wave, run, knowledge, agents, formats, engine, harness, scenarios, guides (state in `README.md`). Then `docs/roadmap.md`.
4. `docs/dev/`: C4 model, tech stack, principles and requirements of development, words of the code, interfaces (drafts).
5. `docs/ana/`: the reasons. `ana-20261222-trials.md` holds what was tried. `ana-20261222-cut.md` and `ana-20261222-part-1.md` are replaced (S-121), `ana-20261222-comparison.md` the needs of the comparison, `ana-20261222-language.md` the study of the language and of the workflow frameworks.

**The code:** `src/`, one folder for each piece of `docs/dev/dev-01-c4.md`. `npm run check` (types, format, tests), with Node 24 or 26. A fresh agent reads each change of the code before it is committed (DR-21).

`docs/CLAUDE.md` says which document wins. `spikes/llm-sim/` is a simulated model, for tests without tokens (`python3 -m unittest discover -s spikes/llm-sim`). `spikes/trials/` holds the trials, never taken into the product.

## Rules

- **Autonomous first: the human is in the loop on escalation only.** **A script does what a script can do; what an agent does, another agent validates.**
- **Everything in the repository is in English**: code, documentation, commit messages.
- Commits follow **Conventional Commits** (`docs:`, `feat:`, `fix:`, `chore:`, `test:`, `refactor:`…, optional scope).
- Each deliverable is read by a fresh subagent before the operator is asked to decide.
- **A fix in the code is checked against the specifications and the architecture** (`docs/spec/`, `docs/dev/`) before it is committed: read the requirements concerned in full, not from memory. If they differ, the code is wrong or the specification is corrected first (DR-22); both go in the same commit.
- The core ignores the harness (PR-16): nothing specific to Claude Code or OpenCode outside the adapters.
- Never reuse a user's subscription credentials in a third-party tool (PR-17): official harness only.
- No tokens in CI (PR-18); tokens and keys are kept in `pass`, never in the repository.
- Ids are stable and never renumbered.

## Project plugins

`.claude/settings.json` enables, from the official marketplace: `plugin-dev`, `skill-creator`, `security-guidance`,
`claude-md-management`.
