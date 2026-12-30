---
id: PLAN-0.6
type: plan
status: accepted
concern: What is the least that Runizer must do when the project moves while it works?
---

# Version 0.6, its second package: the project moves

The plan of WP-15 (`../roadmap.md`, section 4). The first package, WP-16, is done in part: its rest waits for a need (S-191). The other packages of 0.6 get their plan after this one. It is removed once the version is finished.

**At the end:** a work says whether its origin holds commits that it lacks, and so that its tests ran without them. With `exit: push` it pushes its branch (S-193). It takes nothing in and repairs nothing.

## 1. What was really seen

**The need was never met.** No report of a trial (`../../spikes/trials/`, `../ana/`) tells of an origin that moved during a work, of a conflict with it, or of a push that somebody missed. This proves little: the trials ran in copies where nobody else worked, the longest for 6 h 48 (`../../spikes/trials/calm/night.md`).

| Read in the code | So |
| --- | --- |
| The work is on its own branch; the page gives the line that merges it in the origin | git shows a conflict of lines there, to the human |
| Nothing looks at the origin again after the start. The roadmap (section 3) says "not taken in; the page says so": **the page does not** | the human merges, and does not know that the tests ran without the new commits. This is the only gap that misleads |
| `exit` is refused in the settings as an unknown key; no code pushes | CG-82 holds already |

## 2. The change

For each change, one reading by a fresh agent and one commit (DR-20, DR-21).

| # | Change | Main rules | Seen when |
| --- | --- | --- | --- |
| 1 | **The end says what the origin holds that the work lacks.** Before the last pages of a wave or of a run alone, the script counts, each once, the commits of the local branch of the origin and of the remote one as last fetched that the branch of the work does not have. One line in the journal, beside the lines that merge the work, **always**: how many as known on this machine, none included; if some, that the tests ran without them, and the command that runs them again after the merge. It fetches nothing | WV-47 and RN-A3 in part, WV-91, WV-97 | a commit made on the origin during a wave, from another worktree, is counted on its page; without one, the page says none is known |
| 2 | **With `exit: push`, the branch of a work whose objective is reached is pushed** (S-193). No setting, no push; never forced; a refusal or a login asked is said, and undoes nothing | WV-81 in part, CG-81, CG-82, WV-97 | a wave ends and its branch is in a remote of a test; a refused push is on the screen |

The same commit corrects the roadmap: section 3, and WP-15 "in part".

**Put off, each until its need is seen:**

| What | Why | Until |
| --- | --- | --- |
| Fetch, and merge the origin in before each run and at the closing (WV-47, RN-A3) | each time it moves, all the tests run again: minutes on a project such as ArchiCode | the line of change 1 is seen on a real work, and the merge by hand cost something |
| A conflict, or a test newly red, repaired by an agent and read by another; the merge undone if they fail (WV-48, WV-49) | the dearest part: two activities, a loop, ways back. It needs the one above | a real merge conflicts, or turns a test red |

So the last rows of SC-07 are not reached, and the package is much smaller than in the roadmap: change 1 is also what will show the need.

## 3. What could go wrong

| Risk | Then |
| --- | --- |
| A colleague pushed, and nobody fetched here | not seen: the line says "as known on this machine", at zero too |
| The origin was removed or renamed meanwhile, or has no remote branch | what cannot be counted is left out; nothing blocks the end (WV-91) |
| A stop between the line and the commit | counted again, said once |

## 4. The package is finished when

The checks are green with Node 24 and 26, and one story with the false harness shows the two cases of change 1. **No real launch, 0 $:** no agent takes part. If the operator wants the origin taken in now, that part gets its own plan and a real trial on the small shop, with a conflict prepared: about 9 $ supposed, the stop of the last trial of a wave there (`../../spikes/trials/learn/README.md`).
