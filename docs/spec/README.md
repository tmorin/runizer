# Specifications: where they stand

| Document | State |
| --- | --- |
| `spec-01-common.md` | accepted by the operator, 2026-12-22 (S-52) |
| `spec-02-wave.md` | same |
| `spec-03-run.md` | same |
| `spec-04-knowledge.md` | same |

Each was read by fresh agents, then corrected; the last corrections of the run and of knowledge were not read again. What a document chose by itself is in its last section. An error found while coding is corrected here first.

**Changed after acceptance (S-58):** parallel work and several repositories entered the first version. What was added: CG-8C to CG-8I, WV-75 to WV-79, RN-47, RN-A6.

**To confirm by the operator:**

| # | Question | Written as |
| --- | --- | --- |
| P-6 | How many repositories may one run change? | one; a wave may change several (CG-8E) |
| P-7 | How is the copy of a parallel run made ready (dependencies, ignored files)? | a setting `prepare`, otherwise found and tried; if it fails, one run after the other (WV-76) |
| P-8 | How many at the same time, when the project only says yes? | 3 (WV-75) |
| P-9 | With several repositories, may the only repair of the wave be one run in each? | yes, counted as one (WV-66) |

**Known points to settle:**

- RN-92 asks the second call of a light run to name its files before it writes. If an agent gives its result only at the end, this cannot be done: the first call would name them. To be decided with the application.
