---
id: PLAN-0.7
type: plan
status: draft
concern: How is Runizer installed from npm, and how does a version reach it without a stored key?
---

# Version 0.7, its first package: on npm

The plan of WP-30 (`../roadmap.md`, section 4; S-222). **It waits for the yes of the operator (S-145).**

**At the end:** `npm install -g runizer@<version>` gives a Runizer that does a small change, on a machine without the sources; and a new version reaches npm by one release on GitHub and one yes of the operator.

## 1. What was seen first (2027-01-01)

| Tried | Seen |
| --- | --- |
| The package, as `npm pack` makes it from the sources of today | 102 files, 282 kB: `dist/`, the licence, the README, `package.json`. Nothing private, nothing missing |
| Installed in an empty folder, by Node 26 | 7 packages, 24 MB, 3 s; the command `runizer` answers |
| The 28 common stories, played by this installed program in place of `src/` | all pass, in 44 s, with the false harness |
| A package made without a build before | npm says nothing, and sends three files without the program; a script of `package.json` does not help, as `.npmrc` runs none |
| The name | free |

**So the program has nothing to change.** What is missing is around it: the card of the package, its page, the sending, and a check that what is sent works.

**What npm asks** (its documentation, read on the same day): a package must exist before GitHub Actions may send it without a key, so the first version is sent by hand. This link then expires if no version comes out through it within two days. A version sent can never be replaced, and is hard to remove after 72 hours. GitHub may also leave a version *staged*: nobody can install it before its owner says yes, with their second factor.

## 2. The changes

| # | Change | What | Seen when |
| --- | --- | --- | --- |
| 1 | **The card and the page** | `package.json`: `private` leaves; the address of the repository, without which npm refuses a version sent by GitHub; `os: linux`, so that npm refuses elsewhere at once, as `start` does; a description that says Claude Code. The README: `npm install -g runizer@<version>` takes the place of the five lines of the sources and of the alias, which go under "contribute"; the line "not on npm" and the one of MCP (`-- runizer mcp`) follow; it says that files may change from one 0.x to the next | a test holds the card; the README is read by a fresh agent |
| 2 | **What is sent is what was tried** | The checks of GitHub build the package once, install it, and play the common stories, SC-02 among them, with it, not only with `src/`. The tests receive the place of the program by one variable | a file taken out of the package makes them red |
| 3 | **The sending** | `publish.yml`: a release on GitHub calls `checks.yml`, then leaves staged on npm the very file that they tried. It is refused if the tag is not the version of the package, or if npm is older than 11.15, which knows no staging. A tag alone no longer starts the checks a second time. No key is stored; the right to send (`id-token`) is given to this one job. Every action at an exact version, as in `checks.yml` | a test reads the file, as for `checks.yml`; then the second version, sent for real |
| 4 | **Two versions, for real** | section 3 | the proof below |

**Looked at, to remove:** the alias and the long path of the README; the line of `dev/dev-02-stack.md` that says "installed from its sources before". **Not made:** a script at install, a page of changes of its own (the release holds the notes), the single file (1.0).

## 3. What the operator does, and nobody else

1. Have an account on npm, with a second factor.
2. **The first version, 0.6.1, by hand:** a few lines given ready, from a clean clone: `npm ci`, the build, `npm pack`, a look at the list (about 100 files), `npm login`, then `npm publish` of that file. Its number is not 0.6.0, as the program has changed since, and not 0.7.0, which is not finished.
3. **Once 0.6.2 is ready, not before,** because of the two days: on the page of the package, link it to this repository and to `publish.yml`, allow staging only, and forbid the keys.
4. **0.6.2 by a release,** made by the operator; then say yes on npm, within the two days. npm checks the link at this moment only: if it is wrong, it is made again.

**The proof (WP-30):** SC-02 by the false harness with the package installed (change 2); `npm install -g runizer@<version>` in an empty container without the sources; then SC-02 once by the operator, with the real Claude Code, on a project of theirs: a few cents.

## 4. What is accepted

- The packages that ours use are at exact versions, but one of them asks for others by a range: an installation may receive a later one. To freeze them all is possible (`npm-shrinkwrap.json`); no case has shown the need.
- 0.6.1 has no proof of its origin, as it is sent by hand; those after have it.
- Anyone may install it from the first day, before 1.0. The README says that it is in development.

## 5. To decide

| # | The choice | Advised | Otherwise |
| --- | --- | --- | --- |
| 1 | Does each version wait for your yes on npm? | **yes:** a version cannot be taken back, and no agent nor stolen access to GitHub can then send one alone | the release is enough: one gesture less |
| 2 | When does the first version leave? | **as soon as changes 1 to 3 are made:** the name is free today and may be taken, and the same program is already public on GitHub. What the wave of CALM shows is corrected in 0.6.2 | once the wave is judged and its serious defects corrected: a better first version, at the risk of the name |
