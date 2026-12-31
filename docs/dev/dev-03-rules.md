---
id: DEV-03
type: specification
status: draft
concern: How is Runizer developed, and how is it known that a change is good?
---

# Development: principles and requirements, second draft

For whoever writes the code of Runizer: an agent, most of the time. The operator decides and does not proofread: the checks and the reviews must therefore leave proof. The first draft was attacked by an agent told to cheat; what it found is closed here.

## 1. Principles

| Id | Principle | In practice |
| --- | --- | --- |
| DP-01 | **The work of the human is never lost** | when in doubt, copy first, or stop and say why |
| DP-02 | **A crash is a normal case** | every action follows one of the three rules of `spec-07-engine.md`, section 4 |
| DP-03 | **Deciding is apart from doing** | a rule is tested without a file, a process or an agent |
| DP-04 | **What agents write is not trusted** | what they return is checked, what they ask to run is read first (CG-1A), what they change is compared |
| DP-05 | **Say what is true** | refuse by name, never ignore; "not reviewed", "not tested", "unknown" are written in full |
| DP-06 | **The simplest that meets the requirements** | nothing for a need that no requirement names |
| DP-07 | **What we rely on is maintained for long** (S-94) | the LTS version when there is one; otherwise the last stable version of a tool still maintained. Never a beta; one exception, accepted: the single file (S-98) |
| DP-08 | **The code speaks the language of the business** | the words of the specifications are the names in the code, one sense each (`dev-04-words.md`) |

The first five may set an option aside; the sixth decides between those that remain. DP-08 rules the names; DP-07 the choice of platforms, tools and dependencies. They rule the code of Runizer. The principles of CG-6D rule the choices of agents inside a project; when that project is Runizer, both apply, and these win.

## 2. Requirements

**T**: a tool or a test, in the automatic checks. **R**: the review by a fresh agent.

| Id | Requirement | How |
| --- | --- | --- |
| **Code** | | |
| DR-01 | The strictest options of TypeScript, on the code and on the tests. No `any`; a forced type only in `domain`. The number of checks silenced never grows without a line in the review | T |
| DR-02 | `domain` and `report` touch nothing: no clock, chance, environment, `globalThis`. Biome refuses names one by one and lets some through (tried: `Math.random`): a small test of ours accepts only the names on a list, `zod` included. Time and identifiers are given to them | T |
| DR-03 | Every pair of a state and a kind of line, or a command, is treated: one forgotten does not compile. What is asked is accepted, or refused with the id of the requirement. Any other line that the state cannot take is a defect: the journal is damaged | T |
| DR-04 | A piece uses only what `dev-01-c4.md` allows. A change of these limits is a change of that document, and is read as such | T, R |
| DR-0B | What is typed is a command or a query. A query writes nothing, but `dashboard` its page in `local/` (CG-95): the folder is compared before and after each one. A command writes nothing itself, but `confirm` and `remove`: it starts the working process or stops it | T |
| DR-0C | The clock and the timers come from `process` only, and are replaced in the tests: thirty minutes are not waited for | T |
| DR-05 | What comes from outside (settings, journal, results, events of a harness) goes through a described form before use | R |
| DR-06 | Only `process` starts processes, with a list of arguments. A line goes to a shell only if the human wrote it, or a validator accepted it (CG-1A) | T |
| DR-07 | Files are written through `files`: beside, safe on disk, renamed, folder included. Only calls that wait are used, and only by `files`. "Safe on disk" itself is read, not tested: killing a program loses nothing that the system already has | T, R |
| DR-08 | An error is a refusal (clear message, its exit code) or a defect (stops the program, keeps the journal, leaves its message where `start` and `status` show it). An empty catch is refused; what is caught is treated or thrown again | T, R |
| DR-09 | No credential nor variable of the environment is written in a journal, a page or a message. A false one, put in the environment, is looked for in everything the tests produce | T, R |
| DR-0A | The names of a harness, its models and its files appear only in `src/adapter/` and its tests (PR-16) | T |
| **Tests** | | |
| DR-11 | Each requirement of the script has, at the end of its version, a test with its id, which is neither skipped nor without a check | T |
| DR-12 | The program is killed at one moment of each kind: what may be left on the disk since the last line of the journal; then `start` gives the same final state and the same files as without the kill (`test/stories/stops.test.ts`, cuts named in `test/tools/kill.ts`). What is between two lines alone is replayed without a disk, after every line of games where nothing fails (`test/engine/chance.test.ts`). Several processes that find a dead lock are part of it: only one wins. All of it in `npm run check:all`; a new thing left on the disk brings its cut. An unstable test is a defect, never launched again until it passes | T |
| DR-13 | No automatic test uses a real model, a secret, or anything outside the machine (PR-18): they run without network | T |
| DR-19 | The tests run at least 90% of the lines and 90% of the branches of `src/`, all together (`npm run coverage`; S-209). Node measures no paths: branches stand for them. A floor, not a target: it never justifies to remove a test that catches a named bug, nor to add one that checks nothing | T |
| DR-18 | The lines under `test/` are no more than those under `src/` | T |
| DR-17 | **Nothing is added without a real case (S-152):** a rule, a requirement, a line of a guide, a defence in the code names the trial or the real run that showed the failure. A finding of a reader that no real case nor test shows is noted, not corrected; one that loses work of the human, or makes the program say something false, is shown by a test, then corrected | R |
| DR-16 | A defect met in a trial or in use becomes a test with its name, before its correction. The first ones are those of the trials (`ana-20261222-language.md`, section 5) | T, R |
| **Changes** | | |
| DR-20 | One change does one thing, follows Conventional Commits, passes the checks | T, R |
| DR-21 | Each change of the code is read by one fresh agent, which receives the requirement and the code, not the explanations. **It also says what can be removed (S-152).** One round; a second agent checks the findings against the files (S-156). It breaks the code under one of the tests and sees it fail. It leaves no file in the repository (S-147): what it found and is not corrected is said in the commit or in the analysis of the package | R |
| DR-22 | When code and specification differ, the specification is corrected first, or the code is wrong | R |
| DR-23 | A new dependency is a decision of the operator, who is told how long it is maintained (DP-07). A version of Node is taken once it is LTS, and left when its maintenance ends. Versions are exact, no script runs at install. Nothing comes from `spikes/trials/` | T, R |

**Later.** At 1.0 (WP-24), before anyone else uses it: versions of the files committed in projects (DR-24), licences and notices of what is given (DR-26), how to report a security problem and how to contribute (DR-27). When the tests become slow: limits of time (DR-14).

**The cost.** One small change costs its test, the checks and one launch of a reviewer: this is the price of not proofreading.

## 3. When is a version finished?

A version is finished when its stories are played to their end (`../roadmap.md`), and:

1. Its requirements have their tests, and all are green.
2. A fresh agent has read all of it. It says itself how serious its findings are; no serious one remains.
3. The operator has used it on a real change, in a project of theirs: stopped once, gone on with once, and the end is the same.
4. What was learned is in the specifications.
5. The operator says "go on".

A work package is finished when its "Proof" is seen (`../roadmap.md`, section 4).

When Runizer makes its own changes: these rules become its settings and its knowledge.
