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

**To confirm by the operator:**

| # | Question | Recommendation |
| --- | --- | --- |
| P-10 | When the harness refuses an action, the agent looks for another way (CG-19). Any way? | no: only one the harness allows, never a way around the refusal |
| P-11 | May the only repair of a wave also serve a test the wave broke, outside its objective (WV-66)? | yes |
| P-12 | Remove what the vision does not ask for: a wave reduced to one run replaced by a run alone (WV-35); a step reopened by the human (WV-11); the slowest partial tests put off (CG-A6); a need filed when the tests slow down (CG-AH); suspicion on the items written by the same run (KN-35); large decisions in the ADR folder (`add-record`)? | yes, the six |

**Known points to settle:**

- RN-92 asks the second call of a light run to name its files before it writes. If an agent gives its result only at the end, this cannot be done: the first call would name them. To be decided with the application.
