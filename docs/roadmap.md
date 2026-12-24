---
id: ROADMAP
type: plan
status: accepted
concern: In which order is the whole product made, and what can each version do?
---

# Roadmap

It covers the whole product (S-121). The specifications say what; `spec/spec-09-scenarios.md` shows what a version can do: **a version is finished when its stories are played to their end** and `dev/dev-03-rules.md`, section 3, is held to. No date is given.

**How it is cut.** By slices that a human can use, never by piece of the program. The most uncertain first. The first package is a skeleton that walks: thin, from the need to the commit, with the real harness. A version that does not do something yet says so, and does something simpler and safe: it never pretends.

**Words.** What the specifications call "the first version" is 1.0; what they mark **[later]** is 1.1. A step of a story that needs a later version is played as section 3 says.

**What comes now (S-157):** the wave from the first version. The order below still puts a run alone first: it is written again once the exceptions are made simpler. No package starts before.

## 1. The versions

| Version | What the human can do with it | Stories |
| --- | --- | --- |
| **0.1 A run alone** | give a small or a middle change, get one verified commit; stop, go on, answer | SC-01, SC-02 |
| **0.2 A wave** | give a need, and get it done in several runs, for hours, alone | SC-03, SC-04, SC-05, SC-06, SC-10, SC-11 |
| **0.3 A living project** | use it on an old project, that others change, whose tests are slow or red; it learns, measures before choosing, and is followed on a screen | SC-07, SC-08, SC-12, SC-14 |
| **0.4 Several at once** | change several repositories; let runs go side by side | SC-09 |
| **0.5 OpenCode** | the same with another harness | SC-13 |
| **1.0 For everybody** | install it without knowing its authors; files that later versions still read | all |
| **1.1 Pull requests** | pull requests, one branch by run, waves without commits | the variant of SC-03 |

After, without a plan: other harnesses, other systems, by the community (S-90).

## 2. Four moments to decide

At each one the operator says "go on", or we stop and think.

| When | The question | With what |
| --- | --- | --- |
| **After WP-05** | Is a light run worth its price, beside Claude Code alone? | needs 1 to 4 of the comparison (`ana/ana-20261222-comparison.md`), test command written in the settings |
| **After 0.1** | And a full run? | needs 5 to 7, 9 and 10 |
| **After WP-13** | Does a wave hold for hours, alone, and does its result serve? Does our own engine still suit (S-89)? | need 8, and one real need of the operator |
| **After 0.3** | Does it serve on real, old projects, before it grows (0.4, 0.5) and is opened to others? | the projects of the operator |

**What "better" means** (time of the human, hidden tests passed, defects found later, tokens) is written by the operator before the first trial.

## 3. What a version does while the rest is missing

A key of the settings that is not used yet is refused as unknown. A value of a key that is used, or a command, that asks for what is missing is refused, "not delivered yet" (CG-27).

| Missing | Until | Meanwhile |
| --- | --- | --- |
| Full run | WP-06 | a run that cannot be light is refused, with the reason; one that is seen to be bigger on the way (RN-91, RN-93, RN-94) is a block `no-answer-left`. Never in a finished version |
| A run too big becomes a wave | 0.2 | a block `no-answer-left`: the human is asked to cut the need; the same if work must follow an action (RN-36) |
| Knowledge written | WP-08 | read, not written, and no retrospective; the page says so |
| Limits of cost or duration | WP-13 | refused in the settings |
| Origin taken in | 0.3 | not taken in; the page says so |
| Work put back that no longer fits | 0.3 | a block `conflict`, without repair |
| Partial tests | 0.3 | all the tests, at the start and at each verification: slow, and safe. `start` says how long they last once it is known |
| Repair of red or unstable tests | 0.3 | red at the start, or unstable: named on the page, not counted against the run, except a test that one of its checks needs |
| Repair run | 0.3 | a finished run that proves wrong is filed as a need (WV-68) |
| Knowledge as a whole | 0.3 | a run adds and corrects; the closing of a wave writes the rules its runs proposed; nothing is merged; beyond the limits (KN-13), an addition is refused and noted |
| Skills of the project | 0.3 | not listed; agents may still read them as files |
| Technical analysis | 0.3 | the solution or the design chooses by the principles, "not confirmed", or asks the human if a wrong guess is costly (AG-29) |
| A second repository | 0.4 | a need that must change two is a block: the human is asked to cut it |

## 4. The work packages

One package is a set of small changes (DR-20), finished when its "Proof" is seen. They are made in this order.

| Id | Package | Holds | Proof |
| --- | --- | --- | --- |
| | **0.1 A run alone** | | |
| WP-01 | **The skeleton that walks** (finished, `ana/ana-20261224-wp-01.md`) | the folders, the checks and the limits between pieces (DR); installed from a file made on the machine; `start --run`, the working process apart, the journal, the light run when all goes well, named tests, its restore point, its commit; the page of the run, with time and tokens; the false harness | SC-02, `test` in the settings: with the false harness, then once with the real Claude Code, on a project thrown away |
| WP-02 | **Stop, and go on** | locks, work begun, restore points in all cases, a working process that dies; `status` | killed before and after each line, it ends in the same way (DR-12) |
| WP-03 | **The link with Claude Code** | rights, silence, quota, login, form of the results, protected files, models by size; the simulated model written again | each fact of `spec-08` about Claude Code is played (HA-02) |
| WP-04 | **When it does not pass** | rounds, profile, diagnosis, block, questions and answers, message to the human | each cause that a light run can meet |
| WP-05 | **Tests that prove** | what is weakened, removed or no longer run; tests red at the start or unstable; tests that never end | an agent that cheats is caught (SC-11); a red, an unstable and an endless test are each named (CG-A7, CG-AG) |
| | **To decide: is a light run worth its price?** | | |
| WP-06 | **The full run** | needs, design, planning, review, tasks, verification; test command found, tried and kept; what `start` says at the beginning and at the end; `--help` | SC-01 but its step 8, driven by an assistant from `--help` alone; the other causes of the diagnosis |
| WP-07 | **What cannot be undone** | the question, the yes typed, the action done once, what is allowed or forbidden in advance | the rows of SC-04 that hold for a run alone |
| WP-08 | **What is learnt, in short** | items read, added, corrected, confirmed, removed; retrospective | the next run receives what this one learnt; SC-01, step 8 |
| WP-09 | **In the hands of a human** | `pause`, `resume`, `give-up`, files changed by someone else, all the refusals at the start | the rows of SC-07, SC-10 and SC-11 that hold for a run alone |
| | **0.2 A wave** | | |
| WP-10 | **All goes well** | the seven steps of a wave, runs one after the other, chain from the need to the proof and `trace`, page | SC-03; the rows of SC-11 about a wave |
| WP-11 | **It waits** | questions while the rest goes on, actions asked at the roadmap, work set aside and taken again, `close` | SC-04, SC-10 |
| WP-12 | **It does not advance** | split, change of the roadmap, partly reached; a run alone that becomes a wave | SC-05, last variant of SC-02 |
| WP-13 | **It lasts for hours** | the bad night on a whole wave, limits given, pause before the end of the quota (S-82; its threshold is chosen here) | SC-06, then a real wave of several hours |
| | **To decide: does a wave hold?** | | |
| WP-14 | **MCP server** | the same commands through another door | SC-03 driven by MCP |
| | **0.3 A living project** | | |
| WP-15 | **The project moves** | origin taken in, conflict repaired, push | SC-07 |
| WP-16 | **Only the tests that serve** | durations, partial or complete, clock, debt, which run broke a test | SC-08, steps 1, 3 and 4 |
| WP-17 | **Red and unstable tests** | list, repair of the tests, repair run | SC-08 |
| WP-18 | **Knowledge as a whole, skills of the project** | rationalise, merge, correct a document, what the human removed; the skills of the project listed | SC-12; the stories of `spec-05`, section 8 |
| WP-19 | **To measure before choosing** | technical analysis, its copy | SC-14 |
| WP-20 | **To see** | dashboard; the figures from one wave to the next | a wave followed on the screen; the figures of our own waves |
| | **0.4 Several at once** | | |
| WP-21 | **Several repositories** | a run changes one; locks, branches and tests of each | SC-09, its runs one after the other |
| WP-22 | **Runs side by side** | lanes, copies, joins | SC-09 |
| | **0.5 OpenCode** | | |
| WP-23 | **OpenCode** | its adapter, and nothing else (PR-16) | SC-13, then SC-02 and SC-03 with the real OpenCode |
| | **1.0 For everybody** | | |
| WP-24 | **For everybody** | forms that later versions still read (DR-24), licences (DR-26), security and contributions (DR-27), README, npm, one file for those without Node | someone who does not know Runizer does SC-01 alone |
| | **1.1 Pull requests** | | |
| WP-25 | **Pull requests and one branch by run** | what the specifications mark [later] | the variant of SC-03 |

## 5. Rules for all the packages

- **An activity enters with its hard case,** if it is one of the five of DR-17.
- **Every version finds the test command** when nobody gave it (S-122).
- **Nothing is built for a later package,** except the forms of files: they are those of the specifications from the start, so that a journal or a measure stays readable.
- What is learnt in a package corrects the specifications before the next one starts.

## 6. Which requirement, in which version

Everything not named here is in 0.1. A requirement written here may be held to in part before: section 3 says how. Checked by `spikes/trials/roadmap.py`.

| Version | Requirements |
| --- | --- |
| 0.2 | CG-75, CG-94, CG-C5, CG-C9, CG-CA, CG-CC, WV-10, WV-12 to WV-14, WV-20 to WV-28, WV-30 to WV-34, WV-38, WV-40 to WV-46, WV-52, WV-60, WV-61, WV-63 to WV-65, WV-68, WV-69, WV-80, WV-90 to WV-93, WV-95, WV-97, RN-80 to RN-86, AG-23 |
| 0.3 | CG-76, CG-95, CG-82, CG-A1, CG-A3 to CG-A6, CG-A9, CG-AB, CG-AC, CG-AH, WV-36, WV-37, WV-47 to WV-49, WV-53, WV-66, WV-67, WV-81, RN-31, RN-44, RN-A3, RN-B0 to RN-B3, KN-04, KN-25, KN-30, KN-32, KN-34, KN-37, KN-55, AG-22, AG-27 to AG-29, AG-30 to AG-35, AG-37, AG-38 |
| 0.4 | CG-8C to CG-8I, WV-70 to WV-79, RN-A6, EN-21 |
| 0.5 | HA-21 |
| 1.1 | WV-54, WV-82, WV-83, WV-96 |
