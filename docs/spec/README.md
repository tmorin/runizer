# Specifications: where they stand

**Paused on 2026-12-22, at the operator's request:** the working board is reviewed first. `spec-01-common.md` and `spec-02-wave.md` are drafts, not accepted.

Two fresh agents reviewed the drafts (fidelity to the decisions; simulation of fifteen cases). To be corrected when the work resumes:

**States of the wave**
- The wave could close while a question is unanswered: `closing` only when every run is at an end state.
- An answer must be accepted in every state, not only `waiting`. Missing events: reopening, split, change of scope, result arriving during a pause.
- `paused` is a flag ("no new launch"), not a state. A retry interval when the harness gives no time.
- A block during the closing, or a limit reached, has no way out.

**Files and git**
- The journal cannot be committed by the commit it reports: keep it local, copy it at the closing. Every commit names its run, to be recognised after a crash.
- Change by a human during a wave: how it is seen, and what becomes of it.
- Without commits: a snapshot before each launch, or nothing can be undone.
- A run that depends on several, with one branch per run: where they are joined, base of the pull request.
- A run in parallel that no longer fits: how it is joined, which task repairs it.
- Order of a close by the human while runs move. Layout of a run alone.

**Loop and split**
- What the counter covers for steps 1 to 4; a stop refused counts as a round; the next state for each cause.
- "No longer progresses" is weaker than decided: a failure still open after its rework stops the loop.
- Split: order of the parts, partial work, a part is never split again, a split refused.
- Same block twice: a subject that a script can compare.

**Decisions not carried, or carried badly**
- S-35 (settings never changed from the measures), S-36 (more than one repository refused until delivered), the rest of the metrics (S-34), `instruction`, `off_limits`, `commit_trailer`.
- Two causes of block were invented; so was a maximum duration per launch.
- "Loosens a protection" is judged by an agent, not by a script.
- A refusal of the harness: another way first, then a block.
