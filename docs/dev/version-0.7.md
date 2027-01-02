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

## 6. Second package, a run that holds several results (WP-31): accepted (S-231)

**What is asked:** a run that holds several results is seen and cut by Runizer itself, at its needs or at its design. After the code has begun, it is too late. No size says it: what is big in one project is small in another.

| # | Change | What | Seen when |
| --- | --- | --- | --- |
| 1 | **The form** | the needs may give `parts`; each check is in exactly one (RN-80, RN-81). The reason of an author that hands back is kept longer: it names the results | a check in two parts, or in none, is refused |
| 2 | **The cut** | another agent reads it, once (RN-82); then one line replaces the run by its parts, and what depended on it, its action and its yes follow the last one (WV-65) | in memory: agreed, refused, not asked where a run is never cut; chance stops at each line |
| 3 | **What a part receives** | its checks with their requirements, and all that the needs had found: it starts at its design (RN-83) | no launch makes its needs again |
| 4 | **The pages** | "Changes of the plan" says the cut, or why it was refused | read in the cut of SC-05 |
| 5 | **A real run** | one whose design says that it holds several results, in a copy thrown away; its limit of cost is asked before it | its needs cut it, and its parts are done |

**Removed:** the split asked by the diagnosis, after the code began; the work set aside for the parts; the checks of the whole seen again by the last part, as the closing sees the criteria; the run alone that becomes a wave; a part cut for a second repository only (WP-21 will say what it needs).

**What the trial showed** (the true briefs, by agents that did not know why; no code; the words below are the last ones, others were tried before):

| Case | Expected | Given |
| --- | --- | --- |
| two hidden results (TypeScript); new names beside the old ones, then the old ones gone (TypeScript) | two parts | two parts, at the place expected, both times |
| one big result; one whose second half proves the first; three small functions of one wish (TypeScript, Rust) | whole | whole, four times out of four |
| a command line to be made a service, in one run of 52 checks: its design hands back, then its needs are made again | parts | four parts, no check lost nor in two; agreed by their reader |

- The roadmap cuts such a big need by itself, in nine runs: what is here is for what it did not see.
- **The design is a net, not a cut that is sure:** it saw the plain case, and let two doubtful ones go on whole.
- Not seen: a step that is only safe and of use to nobody yet; what the cut saves in the code.
