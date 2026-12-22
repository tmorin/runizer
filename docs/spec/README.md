# Specifications: where they stand

| Document | State |
| --- | --- |
| `spec-01-common.md` | read by fresh agents, corrected; awaits the operator |
| `spec-02-wave.md` | same |
| `spec-03-run.md` | same |
| `spec-04-knowledge.md` | same |

**To confirm by the operator:**

| # | Question | Written as |
| --- | --- | --- |
| P-1 | Files changed by a hook of the project at the commit (a formatter)? | accepted after a new verification (RN-72) |
| P-2 | A run alone without commits, too big or given up? | blocked rather than split; its changes stay in the folder (RN-86, RN-A5) |
| P-3 | Does editing an item of knowledge by hand confirm it? | no: the command of Runizer, or `human:operator` added by hand (KN-54) |
| P-4 | Do the words of the human expire? | no (section 2 of knowledge) |
| P-5 | May agents correct the instruction files for agents (CLAUDE.md, AGENTS.md)? | no, they report (KN, section 4) |

A document is read by a fresh agent before the operator is asked to accept it. What a document chose by itself is in its last section.
