---
id: PLAN-0.7
type: plan
status: accepted
concern: How is Runizer installed from npm, and how does a version reach it without a stored key?
---

# Version 0.7, its first package: on npm

The plan of WP-30 (`../roadmap.md`, section 4; S-222). **Accepted without the sending (S-227):** the operator has no access to npm yet. Change 2 is made, and change 1 but for the README, `private` and the test of the card. The rest waits for this access.

**At the end:** `npm install -g @tmorin/runizer@<version>` gives a Runizer that does a small change, on a machine without the sources; and a new version reaches npm by one release on GitHub and one yes of the operator.

## 1. What was seen first (2027-01-01)

| Tried | Seen |
| --- | --- |
| The package, as `npm pack` makes it from the sources of today | 102 files, 282 kB: `dist/`, the licence, the README, `package.json`. Nothing private, nothing missing |
| Installed in an empty folder, by Node 26 | 7 packages, 24 MB, 3 s; the command `runizer` answers |
| The 28 common stories, played by this installed program in place of `src/` | all pass, in 44 s, with the false harness |
| A package made without a build before | npm says nothing, and sends three files without the program; a script of `package.json` does not help, as `.npmrc` runs none |

**So the program has nothing to change.** What is missing is around it: the card of the package, its page, the sending, and a check that what is sent works.

**What npm asks** (its documentation, read on the same day): a package must exist before GitHub Actions may send it without a key, so the first version is sent by hand. This link then expires if no version comes out through it within two days. A version sent can never be replaced, and is hard to remove after 72 hours. GitHub may also leave a version *staged*: nobody can install it before its owner says yes, with their second factor.

## 2. The changes

| # | Change | What | Seen when |
| --- | --- | --- | --- |
| 1 | **The card and the page** | `package.json`: `private` leaves; the address of the repository, without which npm refuses a version sent by GitHub; `os: linux`, so that npm refuses elsewhere at once, as `start` does; a description that says Claude Code. The README: `npm install -g @tmorin/runizer@<version>` takes the place of the five lines of the sources and of the alias, which go under "contribute"; the line "not on npm" and the one of MCP (`-- runizer mcp`) follow; it says that files may change from one 0.x to the next | a test holds the card; the README is read by a fresh agent |
| 2 | **What is sent is what was tried** | The checks of GitHub build the package once, install it, and play the common stories, SC-02 among them, with it, not only with `src/`. The tests receive the place of the program by one variable | a file taken out of the package makes them red |
| 3 | **The sending** | `publish.yml`: a release on GitHub calls `checks.yml`, then leaves staged on npm the very file that they tried. It is refused if the tag is not the version of the package, or if npm is older than 11.15, which knows no staging. A tag alone no longer starts the checks a second time. No key is stored; the right to send (`id-token`) is given to this one job. Every action at an exact version, as in `checks.yml` | a test reads the file, as for `checks.yml`; then the second version, sent for real |
| 4 | **Two versions, for real** | section 3 | the proof below |

**Looked at, to remove:** the alias and the long path of the README; the line of `dev/dev-02-stack.md` that says "installed from its sources before". **Not made:** a script at install, a page of changes of its own (the release holds the notes), the single file (1.0).

## 3. What the operator does, and nobody else

1. Have an account on npm, with a second factor.
2. **The first version by hand** (0.6.1, or what it is then)**:** a few lines given ready, from a clean clone: `npm ci`, the build, `npm pack`, a look at the list (about 100 files), `npm login`, then `npm publish` of that file. Its number is not 0.6.0, as the program has changed since, and not 0.7.0, which is not finished.
3. **Once 0.6.2 is ready, not before,** because of the two days: on the page of the package, link it to this repository and to `publish.yml`, allow staging only, and forbid the keys.
4. **0.6.2 by a release,** made by the operator; then say yes on npm, within the two days. npm checks the link at this moment only: if it is wrong, it is made again.

**The proof (WP-30):** SC-02 by the false harness with the package installed (change 2); `npm install -g @tmorin/runizer@<version>` in an empty container without the sources; then SC-02 once by the operator, with the real Claude Code, on a project of theirs: a few cents.

## 4. What is accepted

- The packages that ours use are at exact versions, but one of them asks for others by a range: an installation may receive a later one. To freeze them all is possible (`npm-shrinkwrap.json`); no case has shown the need.
- 0.6.1 has no proof of its origin, as it is sent by hand; those after have it.
- Anyone may install it from the first day, before 1.0. The README says that it is in development.

## 5. Decided, and to decide

- The name is `@tmorin/runizer`: a name under an account is public only if it is asked (`publishConfig`).
- **To decide at the sending: does each version wait for the yes of the operator on npm?** Advised: yes. A version cannot be taken back, and no agent nor stolen access to GitHub can then send one alone. Otherwise the release is enough: one gesture less.

## 6. Second package, a run too big (WP-31): parked (S-229)

**What the real use says first.** In the import of CALM, by 0.6.0 (`../../spikes/trials/calm/import.md`), five runs were begun, of 5 to 9 launches of an author of code each, up to 128 minutes of code, one launch alone of 61. The work stopped for a name of test that no command may take, for a file that sets up an agent, for a file of the human and for the limit of cost: **never because a run was too big.** No trial met one either (S-207). The package is asked by the operator (S-225), not by a case: so only its smallest form is proposed.

| # | Change | What | Seen when |
| --- | --- | --- | --- |
| 1 | **The direction** | the diagnosis may answer `replan`, `split`: two or three parts, in order, each with its result and its checks; each check is in exactly one part (RN-80, RN-81). Refused from the verification on, for a part, and a second time (RN-03, CG-53). The agent that judges the other changes of the plan judges it (RN-82) | a check in two parts, or in none, is refused; each refusal in memory |
| 2 | **The parts** | in a wave, they take the place of the run, one after the other, and what waited for it waits for the last one (WV-65). The work is undone and kept, as for a run given up (WV-51), and named to the parts with the first design, as advice (RN-83, RN-85). The last part sees all the checks (RN-84). The page says the split and why | the split of SC-05, with the false harness |
| 3 | **A trial** | one need too big on purpose, in a copy thrown away, with the real Claude Code; its limit of cost is asked before it | the run is cut, and its parts are done |

**Left out, advised: a run alone that becomes a wave (RN-86).** It is the dearest half: a work changes its kind, with its journal, its pages and its criteria, for a human who asked for a run alone. In its place the diagnosis asks, as today, and its question gives the line that starts the same need as a wave. RN-86, RN-A6 and the last variant of SC-02 are then parked, until several repositories ask for them (WP-21).

**Looked at, to remove:** the line of the guide of the diagnosis that sends a work to cut to the human, in a wave; the cut for a second repository in RN-80 and RN-82, which goes with WP-21.

**Decided: parked** (S-229). The time goes to what the real wave did show (the milestone 0.6.2). DR-17 says so: nothing without a real case.

**What a trial then showed (S-230).** Three runs of that wave, done in 17 tasks, were written as one, and the true briefs were given twice to agents who did not know why, until the plan; nothing was coded.

- From the needs on, both saw two subjects and the same place to cut. No result of theirs can cut a run: it went on, planned whole in 9 and 10 tasks.
- No harm was seen: one run would cost less, with fewer checks (17 and 16 for 27) and more to lose if it is given up. Of the nine real runs measured, none was hurt by its size.
- The text of the run showed its two subjects: the reader of the roadmap had cut such a one by itself (WV-33).

**If it is opened again, its form is another one:** not the table above. The needs of a run of a wave hand back its parts, **before any code,** so nothing is lost; the script puts them in its place once another agent agrees. The diagnosis, after a failure, comes too late.

**What opens it:** one real run, not one made on purpose, that is given up, or whose agent overflows, while a part of it that stands alone had already passed; or one that needs what cannot be undone in its middle. A number of tasks is no reason.
