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
| DP-02 | **A crash is a normal case** | every action says how it is done, found again, undone |
| DP-03 | **Deciding is apart from doing** | a rule is tested without a file, a process or an agent |
| DP-04 | **What agents write is not trusted** | what they return is checked, what they ask to run is read first (CG-1A), what they change is compared |
| DP-05 | **Say what is true** | refuse by name, never ignore; "not reviewed", "not tested", "unknown" are written in full |
| DP-06 | **The simplest that does today's part** | nothing for a later part, except what `ana-20261222-cut.md` (section 2) fixes from the start |
| DP-07 | **What we rely on is maintained for long** (S-94) | the LTS version when there is one; otherwise the last stable version of a tool still maintained. Never a beta |

The first five may set an option aside; the sixth decides between those that remain. The seventh rules the choice of platforms, tools and dependencies. They rule the code of Runizer. The principles of CG-6D rule the choices of agents inside a project; when that project is Runizer (from part 3), both apply, and these win.

## 2. Requirements from part 1

**T**: a tool or a test, in the automatic checks. **R**: the review by a fresh agent.

| Id | Requirement | How |
| --- | --- | --- |
| **Code** | | |
| DR-01 | The strictest options of TypeScript, on the code and on the tests. No `any`; a forced type only in `model`. The number of checks silenced never grows without a line in the review | T |
| DR-02 | `decide` and `model` touch nothing: only the names on a list may be used there (no clock, chance, environment, `globalThis`). Time and identifiers are given to them | T |
| DR-03 | Every state and event is treated: one forgotten does not compile. A line of the journal impossible in the present state is refused | T |
| DR-04 | A piece uses only what `dev-01-c4.md` allows. A change of these limits is a change of that document, and is read as such | T, R |
| DR-05 | What comes from outside (settings, journal, results, events of a harness) goes through a described form before use | R |
| DR-06 | Only `process` starts processes, with a list of arguments. A line goes to a shell only if the human wrote it, or a validator accepted it (CG-1A) | T |
| DR-07 | Files are written through `files`: beside, safe on disk, renamed, folder included. Only calls that wait are used | T |
| DR-08 | An error is a refusal (clear message, its exit code) or a defect (stops the program, keeps the journal). An empty catch is refused; what is caught is treated or thrown again | T, R |
| DR-09 | No credential nor variable of the environment is written in a journal, a page or a message | T, R |
| DR-0A | The names of a harness, its models and its files appear only in `src/adapter/` and its tests (PR-16) | T |
| **Tests** | | |
| DR-11 | The analysis of a part lists its requirements. Each one of the script has a test with its id, which is neither skipped nor without a check. The reviewer breaks the code under one of the tests and sees it fail | T, R |
| DR-12 | The program is killed before and after each kind of line, and while each file is created; the end is the same. All of it at each change once, and fifty times each night. An unstable test is a defect, never launched again until it passes | T |
| DR-13 | No automatic test uses a real model, a secret, or anything outside the machine (PR-18) | T |
| DR-16 | A defect met in a trial or in use becomes a test with its name, before its correction. Part 1 starts with those of the trials (`ana-20261222-language.md`, section 5) | T, R |
| **Changes** | | |
| DR-20 | One change does one thing, follows Conventional Commits, passes the checks | T, R |
| DR-21 | Each change of the code is read by a fresh agent, which receives the requirement and the code, not the explanations. **It leaves a file:** what it read, what it broke to see a test fail, its findings and how serious they are. Without this file, the checks fail | T, R |
| DR-22 | When code and specification differ, the specification is corrected first, or the code is wrong | R |
| DR-23 | A new dependency is a decision of the operator, who is told how long it is maintained (DP-07). A version of Node is taken once it is LTS, and left when its maintenance ends. Versions are exact, no script runs at install. Nothing comes from `spikes/trials/` | T, R |

No target for coverage: a figure is easy to reach without proving anything.

**Later.** Before anyone else uses it: versions of the files committed in projects (DR-24), licences and notices of what is given (DR-26), how to report a security problem and how to contribute (DR-27). When the tests become slow: limits of time (DR-14).

**The cost.** One small change costs its test, the checks and one launch of a reviewer: this is the price of not proofreading.

## 3. When is a part finished?

1. Its requirements have their tests, and all are green.
2. A fresh agent has read the whole part. It says itself how serious its findings are; no serious one remains.
3. The operator has used it on a real change, in a project of theirs: stopped once, resumed once, undone once, and the folder is as it was.
4. What was learned is in the specifications.
5. The operator says "go on". The next part is then analysed, not before (S-78).

From part 3, Runizer makes its own changes: these rules then become its settings and its knowledge.
