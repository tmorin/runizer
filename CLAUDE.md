# Runizer

Runizer (repository `tmorin/runnizer`) takes a software change from the need to a verified result, with any agent harness. The project is in **design**: there is no product code yet.

**The design restarts from scratch (operator decision, 2026-12-22)**: start from `docs/ana/ana-20261222-human-value-stream.md`,
sections 6 and 7, then
`docs/ana/ana-20261222-wave-in-detail.md` (settled decisions, wave step by step) and
`docs/ana/ana-20261222-run-in-detail.md` (run phase by phase),
`docs/ana/ana-20261222-knowledge.md` (shared knowledge),
`docs/ana/ana-20261222-spec-readiness.md` (who does what, plan of the specifications),
`docs/ana/ana-20261222-metrics.md` (what is measured, to optimise),
`docs/ana/ana-20261222-knowledge-format.md` (documents and format of knowledge),
`docs/ana/ana-20261222-settings.md` (settings of a project),
`docs/ana/ana-20261222-tests-over-time.md` (which tests are run, and when),
`docs/ana/ana-20261222-board-review.md` (review of the board, origin of S-39 to S-46),
`docs/ana/ana-20261222-application.md` (the program and the order of construction, proposed). **Autonomous first: the human is in the loop on escalation only.** **A script does what a script can do;
what an agent does, another agent validates.** Earlier ADRs, the `arc` register and the roadmap are material to
draw from until confirmed again.

## Where things are

- `docs/design/`: design plan (`00-design-plan.md`) and method documents.
- `docs/arc/`: canonical register: `model.yaml` (ArchiMate 4 model), `principles.md` (PR-nn), `requirements.md` (REQ-nnn),
  generated `views/`.
- `docs/spec/`: specifications: `spec-01-common.md`, `spec-02-wave.md`, `spec-03-run.md`, `spec-04-knowledge.md` (state in `README.md`).
- `docs/ana/`: analyses (decision support, never canonical). `docs/adr/`: decisions.
- `tools/arc/arc.py`: model checker and view generator. Register conventions: `docs/CLAUDE.md`.

## Commands

```bash
python3 tools/arc/arc.py check     # must exit 0 after any change to docs/arc/
python3 tools/arc/arc.py views     # regenerate docs/arc/views/ (never edit them by hand)
python3 -m unittest discover -s tools/arc   # checker tests
```

## Rules

- **Everything in the repository is in English**: code, documentation, commit messages.
- Commits follow **Conventional Commits** (`docs:`, `feat:`, `fix:`, `chore:`, `test:`, `refactor:`…, optional scope).
- Method: tailored TOGAF ADM and ArchiMate 4 (design plan, section 2). Every deliverable gets a fresh counter-review subagent.
- The core ignores the harness (PR-16): nothing specific to Claude Code or OpenCode outside the adapters.
- Never reuse a user's subscription credentials in a third-party tool (PR-17): official harness only.
- Agents are plain `claude -p` / `opencode run` processes with the set-up of the human, no sandbox (ADR-0011).
- Tests: no tokens in CI (mock LLM server); real end-to-end tests run locally only, tokens and keys kept in `pass`,
  never in the repository (PR-18).
- Ids are stable and never renumbered.

## Project plugins

`.claude/settings.json` enables, from the official marketplace: `plugin-dev`, `skill-creator`, `security-guidance`,
`claude-md-management`.
