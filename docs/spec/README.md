# Specifications: where they stand

| Document | State |
| --- | --- |
| `spec-01-common.md` | accepted by the operator, 2026-12-22 (S-52) |
| `spec-02-wave.md` | same |
| `spec-03-run.md` | same |
| `spec-04-knowledge.md` | same |

Each was read by fresh agents, then corrected; the last corrections of the run and of knowledge were not read again. What a document chose by itself is in its last section. An error found while coding is corrected here first.

**Changed after acceptance (S-58 to S-62):** parallel work and several repositories entered the first version. What was added: CG-8C to CG-8I, WV-75 to WV-79, RN-47, RN-A6. Read by a fresh agent, then corrected; these corrections were not read again.

**Checked from top to bottom (2026-12-22):** four fresh agents compared the vision, the decisions, the specifications and the analyses; what followed from a decision was corrected in all of them.

Then S-63 to S-67. Identifiers no longer used: WV-11, WV-35, RN-A1, KN-35.

**Passed through the eight promises (S-67, 2026-12-22):** four fresh agents linked every requirement to a promise or a decision, then tried to break the promises. Errors that followed from a decision were corrected; these corrections were not read again.

**To confirm by the operator:**

| # | Question | Recommendation |
| --- | --- | --- |
| P-14 | A command written by an agent is run by the script, outside the harness and before any review (RN-11, findings and objective of a wave). Keep this? | no: before the review, only the test command of the project, `prepare`, and tests named through it; any other command once a validator has read it |
| P-15 | The set-up files of the harness (`.claude/settings.json`, `opencode.json`...) are not protected. Treat them like the settings of Runizer? | yes: a run that changes them is refused |
| P-16 | The yes for what cannot be undone may be given at the roadmap, before the command exists (WV-44). When to ask? | at the planning, with the exact command |
| P-17 | Several promises say more than the design can hold. Reword them, and add one on knowledge? | yes |
| P-18 | Remove or reduce: the line added to the instruction file (KN-55); the return from planning to design without review (states table of the run); the field `x-runizer-run`; "looks only at what changed" (CG-42); the clean state asked of a repository that is only read (CG-8C)? | yes, the five |

**Known points to settle:**

- RN-92 asks the second call of a light run to name its files before it writes. If an agent gives its result only at the end, this cannot be done: the first call would name them. To be decided with the application.
