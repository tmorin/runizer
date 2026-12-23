---
id: ROADMAP
type: plan
status: draft
concern: In which order is the whole product made, and what can each version do?
---

# Roadmap

It covers the whole product (S-121). The specifications say what; `spec-09-scenarios.md` says what a version can do: **a version is finished when its stories are played to their end**, and `dev/dev-03-rules.md`, section 3, is held to. No date is given.

**How it is cut.** By slices that a human can use, never by piece of the program. The most uncertain first. The first package is a skeleton that walks: thin, from the need to the commit, with the real harness. A version that does not do something yet says so, and does a simpler thing that is safe: it never pretends.

## 1. The versions

| Version | What the human can do with it | Stories |
| --- | --- | --- |
| **0.1 A run alone** | give a small or a middle change, get one verified commit; stop, go on, answer | SC-01, SC-02 |
| **0.2 A wave** | give a need, and get it done in several runs, for hours, alone | SC-03, SC-04, SC-05, SC-06, SC-10, SC-11, SC-14 |
| **0.3 A living project** | use it on an old project, that others change, whose tests are slow or red; it learns | SC-07, SC-08, SC-12 |
| **0.4 Several at once** | change several repositories; let runs go side by side | SC-09 |
| **0.5 OpenCode** | the same with another harness | SC-13 |
| **1.0 For everybody** | install it without knowing its authors; forms that last | all, with both harnesses |
| **1.1 Pull requests** | one branch by run, pull requests, waves without commits | the variant of SC-03 |

After, without a plan: other harnesses, other systems, by the community (S-90).

## 2. The work packages

One package is a set of small changes (DR-20), finished when what is in "Proof" is seen. They are made in this order; inside a version, the operator may use what exists after each one.

### 0.1 A run alone

| Id | Package | Holds | Proof |
| --- | --- | --- | --- |
| WP-01 | **The skeleton that walks** | the folders, the checks and the limits between pieces (DR); `start --run`, the working process apart, the journal, the light run when all goes well, its restore point, its commit; the false harness | SC-02 with the false harness, then once with the real Claude Code |
| WP-02 | **Stop, and go on** | locks, killing at any line, what was begun, restore points in all cases, the end of a dead working process | the program killed before and after each line gives the same end (DR-12) |
| WP-03 | **The link with Claude Code** | rights, silence, quota, login, form of the results, protected files, models by size; the simulated model written again | each fact of `spec-08` played (HA-02); first variant of SC-01 |
| WP-04 | **Tests that prove** | test command found and tried, named tests, what is weakened or removed, tests already red known at the start | an agent that cheats is caught (SC-11, row 5) |
| WP-05 | **When it does not pass** | rounds, profile, diagnosis, block, questions and answers, message to the human | each cause of the diagnosis played on a run |
| WP-06 | **The full run** | needs, design, planning, review, tasks, verification; actions that cannot be undone | SC-01; rows of SC-04 that hold for a run alone |
| WP-07 | **What is learnt, in short** | items read, added, corrected, confirmed, removed; retrospective | the second run knows the test command |
| WP-08 | **In the hands of a human** | conditions to start, what is said at the start and at the end, page, `pause`, `resume`, `give-up`, files changed by someone else, `--help` for an assistant | an assistant drives a run from `--help` alone |

### 0.2 A wave

| Id | Package | Holds | Proof |
| --- | --- | --- | --- |
| WP-09 | **A wave where all goes well** | steps 1 to 7, runs one after the other, chain from the need to the proof, page | SC-03 |
| WP-10 | **A wave that waits** | questions while the rest goes on, actions asked at the roadmap, work set aside and taken again, `close` | SC-04, SC-10 |
| WP-11 | **A wave that does not advance** | split, change of the roadmap, partly reached; a run alone that becomes a wave | SC-05, last variant of SC-02 |
| WP-12 | **A wave of hours** | the bad night on a whole wave, limits given, pause before the end of the quota (S-82) | SC-06, SC-11 |
| WP-13 | **To measure before choosing** | technical analysis, its copy | SC-14 |
| WP-14 | **Two more doors** | MCP server, dashboard, `trace` | SC-03 driven by MCP, followed on the dashboard |

### 0.3 A living project

| Id | Package | Holds | Proof |
| --- | --- | --- | --- |
| WP-15 | **The project moves** | origin taken in, conflict repaired, push | SC-07 |
| WP-16 | **Only the tests that serve** | durations, partial or complete, clock, debt | SC-08, steps 1 and 3 |
| WP-17 | **Tests red or unstable, and who broke them** | list, repair of the tests, run at fault, repair run | SC-08 |
| WP-18 | **Knowledge as a whole** | rationalise, merge, correct a document, what the human removed; skills of the project | SC-12 |
| WP-19 | **To compare** | the figures from one wave to the next | the figures of our own waves |

### 0.4, 0.5, 1.0, 1.1

| Id | Package | Holds | Proof |
| --- | --- | --- | --- |
| WP-20 | **Several repositories** | one run, one repository; locks, branches and tests of each | SC-09, steps 1 to 3 |
| WP-21 | **Runs side by side** | lanes, copies, joins | SC-09 |
| WP-22 | **OpenCode** | its adapter, and nothing else (PR-16) | SC-13, then all the stories |
| WP-23 | **For everybody** | forms that later versions still read (DR-24), licences (DR-26), security and contributions (DR-27), README, one file for those without Node | someone who does not know Runizer does SC-01 alone |
| WP-24 | **Pull requests and one branch by run** | what the specifications mark [later] | the variant of SC-03 |

## 3. What a version does while the rest is missing

A setting that asks for what is missing is refused, "not delivered yet" (CG-27).

| Missing | Until | Meanwhile |
| --- | --- | --- |
| A run too big becomes a wave | 0.2 | a block: the human is asked to cut the need |
| Technical analysis | WP-13 | the design chooses by the principles, "not confirmed" (AG-29) |
| Limits of cost or duration | WP-12 | refused in the settings |
| Origin taken in | 0.3 | not taken in; the page says that it moved |
| Partial tests | 0.3 | all the tests at each verification: slow, and safe. The start says how long they last |
| Repair of red tests | 0.3 | red before: named on the page, never counted against the run |
| Repair run | 0.3 | a finished run that proves wrong is filed as a need (WV-68) |
| Knowledge as a whole | 0.3 | a retrospective adds and corrects; nothing is merged |

## 4. Three moments to decide

| When | The question | With what |
| --- | --- | --- |
| **After 0.1** | Is it better than Claude Code alone? If not, waves will not save it: we stop and think | the needs 1 to 7, 9 and 10 of the comparison (S-79) |
| **After 0.2** | Does a wave hold for hours, alone, and does its result serve? From here on, Runizer may make its own changes | need 8 of the comparison; a real need of the operator |
| **After 0.3** | Do we open it to others? | the projects of the operator, old ones included |

## 5. Rules for all the packages

- **An activity enters with its hard case,** if it is one of the five of DR-17.
- **Every version finds the test command** when nobody gave it (S-122).
- **Nothing is built for a later package,** except the forms of files: they are those of the specifications from the start, so that a journal or a measure stays readable.
- What is learnt in a package corrects the specifications before the next one starts.

## 6. Which requirement, in which version

Everything is in 0.1, except what follows. A requirement written here may be held to in part before: section 3 says how. Checked by `spikes/trials/roadmap.py`.

| Version | Requirements |
| --- | --- |
| 0.2 | CG-52, CG-75, CG-94, CG-95, CG-C5, CG-C9, CG-CA, CG-CC, WV-10, WV-12 to WV-14, WV-20 to WV-28, WV-30 to WV-34, WV-38, WV-40 to WV-46, WV-52, WV-60 to WV-65, WV-68, WV-69, WV-80, WV-90 to WV-95, WV-97, RN-65, RN-80 to RN-86, KN-24, AG-23, AG-27 to AG-29 |
| 0.3 | CG-76, CG-82, CG-A1, CG-A3 to CG-A6, CG-A9, CG-AB, CG-AC, CG-AH, WV-36, WV-37, WV-47 to WV-49, WV-53, WV-66, WV-67, WV-81, RN-31, RN-44, RN-A3, RN-B0 to RN-B3, KN-04, KN-25, KN-32, KN-34, KN-37, KN-55, AG-22, AG-30 to AG-35, AG-37, AG-38 |
| 0.4 | CG-8C to CG-8I, WV-70 to WV-79, RN-A6, EN-21 |
| 0.5 | HA-21 |
| 1.1 | WV-54, WV-82, WV-83, WV-96 |
