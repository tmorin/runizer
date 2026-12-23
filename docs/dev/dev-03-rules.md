---
id: DEV-03
type: specification
status: draft
concern: How is Runizer developed, and how is it known that a change is good?
---

# Development: principles and requirements, first draft

The principles guide a choice; the requirements are checked. Both are for whoever writes the code: an agent, most of the time, or a contributor.

## 1. Principles

| Id | Principle | In practice |
| --- | --- | --- |
| DP-01 | **The work of the human is never lost** | when in doubt, copy first, or stop and say why. Before speed, before elegance |
| DP-02 | **Deciding is apart from doing** | a rule is a function of the state and the time. It can be tested without a file, a process or an agent |
| DP-03 | **A crash is a normal case** | every action answers: what if it stops just before, during, just after? |
| DP-04 | **Refuse by name, never ignore** | unknown key, impossible line, value not delivered yet: the message says what, where, and what is allowed |
| DP-05 | **Each thing is known in one place** | one piece knows the harness, one knows the system, one knows git; a form of data is described once |
| DP-06 | **The simplest that does today's part** | nothing is written for a later part, except what `ana-20261222-cut.md` (section 2) fixes from the start |
| DP-07 | **The words of the specifications** | a wave, a run, a launch, a round have the same names in the code. A reader goes from a requirement to its code by searching its id |
| DP-08 | **A script checks what a script can check** | what remains is read by a fresh agent; the human decides, and does not proofread |

If two of them pull apart, the first in the list wins.

## 2. Requirements

**How** says what checks it: **T** a test or a tool, in the automatic checks; **R** the review by a fresh agent.

### Code

| Id | Requirement | How |
| --- | --- | --- |
| DR-01 | The strictest options of TypeScript are on. No `any`, and no check silenced without a comment that gives the reason | T |
| DR-02 | `decide` and `model` use no file, process, clock, network or chance: the time and the identifiers are given to them | T: imports, and no `Date` nor `Math.random` |
| DR-03 | Every state and every event is treated: one forgotten does not compile | T |
| DR-04 | A piece uses only the pieces that the C4 model allows, through their `index.ts` | T |
| DR-0A | The name of a harness, of its models or of its files appears only in `src/adapter/` and its tests (PR-16) | T |
| DR-0B | Nothing comes from `spikes/trials/` (S-75) | R |
| DR-05 | What comes from outside (settings, journal, result of an agent, events of a harness) goes through a described form before use | T, R |
| DR-06 | Processes are started by `process` only, with a list of arguments, never a line given to a shell. Only a command written by the human, or accepted by a validator (CG-1A), goes through a shell | T |
| DR-07 | A file that counts is written beside, made safe on disk, then renamed. The journal is only added to | T, R |
| DR-08 | An error is either a refusal expected by a requirement (clear message, its own exit code) or a defect (stops the program, keeps the journal). It is never swallowed | R |
| DR-09 | No credential and no variable of the environment is written in a journal, a page or a message | T, R |

### Tests

| Id | Requirement | How |
| --- | --- | --- |
| DR-10 | The test is written before the code. For a defect, a test shows it first. The review asks: would this test fail without the change? | R |
| DR-11 | The analysis of a part lists, in a file, the requirements it delivers. Each one whose actor is the script has at least one test that bears its id (`CG-06: ...`); a script fails if one is missing. For those of agents, only the exchange is tested | T |
| DR-12 | Each kind of line in the journal is tried with a stop before and after it, and the end is the same. As some defects show only sometimes, this is repeated many times each night | T |
| DR-13 | No automatic test uses a real model, a secret, or anything outside the machine (PR-18) | T |
| DR-14 | The tests are fast enough to be run at each change. First target: a minute for the quick ones, five for all, the nightly ones apart | R |
| DR-15 | An unstable test is a defect to understand. It is never launched again until it passes, nor put aside | R |

There is no target for coverage: a figure is easy to reach without proving anything. DR-11 and DR-12 say what must be covered.

### Changes

| Id | Requirement | How |
| --- | --- | --- |
| DR-20 | One change does one thing, follows Conventional Commits, and passes all the checks | T, R |
| DR-21 | Each change of the code is read by a fresh agent, which receives the requirement and the code, not the explanations of the author | R |
| DR-22 | When code and specification differ, the specification is corrected first, or the code is wrong | R |
| DR-23 | A new dependency is a decision of the operator: what our own code would cost, what is behind it, its licence (compatible with Apache 2.0), who maintains it. Versions are exact, and no script of a package runs at install | T, R |
| DR-24 | What others rely on is fixed (`ana-20261222-cut.md`, section 2): files committed in projects, journal, `status.md`, names of branches, commands. A change of form raises its version; the previous one is still read, or refused by its name | T, R |
| DR-25 | Plain words; a comment says why, not what | R |
| DR-26 | What is given to users carries the licences and notices of all it holds | T |
| DR-27 | Before the repository is public: a file says how to report a security problem in private, and another how to contribute | R |

## 3. When is a part finished?

1. Its requirements have their tests (DR-11), and all are green.
2. A fresh agent has read the whole part, and its serious findings are corrected.
3. The operator has used it on a real change, in a project of theirs.
4. What was learned is carried to the specifications; what is not done yet is refused by its name.
5. The operator says "go on". The next part is then analysed, not before (S-78).

From part 3, Runizer makes its own changes (`ana-20261222-cut.md`): these rules then become its settings and its knowledge.
