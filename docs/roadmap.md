---
id: ROADMAP
type: plan
status: accepted
concern: In which order is the whole product made, and what can each version do?
---

# Roadmap

It covers version 0.1, a run alone. What comes after waits for a real need, in `later.md` (S-149). The specifications say what; `spec/spec-09-scenarios.md` shows what it can do: **it is finished when its stories are played to their end** and `dev/dev-03-rules.md`, section 3, is held to. No date is given.

**How it is cut.** By slices that a human can use, never by piece of the program. The most uncertain first. The first package is a skeleton that walks: thin, from the need to the commit, with the real harness. A version that does not do something yet says so, and does something simpler and safe: it never pretends.

**Words.** What the specifications call "the first version" is 1.0. A step of a story that needs a later version is played as section 3 says.

## 1. The version

**0.1, a run alone:** give a small or a middle change, get one verified commit; stop, go on, answer. Stories: SC-01, SC-02.

## 2. What comes now

Decided on 2026-12-24 (S-149 to S-152): try first, cut after. This order goes before the one of section 4.

1. **One small real need, on Runizer itself,** with the code as it is, in a copy made by hand with `git worktree`. Noted: what stops it, the time of the human, the tokens, the tries that failed.
2. **The operator decides:** does a run work in a copy, or in the folder of the human?
3. Make the code and the documents lighter: only what is lost without harm, one removal by commit.
4. WP-02, its plan written again from what was seen. The former one, with what was tried on locks and on git: `git show d17b141:docs/dev/wp-02.md`.
5. What makes a run go on after a failure (first part of WP-04), then five real needs.
6. **The operator decides:** what is Runizer worth beside Claude Code alone? Same need, same model on both sides (`ana/ana-20261222-comparison.md`). Then the wave, or a better run.

**What "better" means** (time of the human, hidden tests passed, defects found later, tokens) is written by the operator before step 6.

## 3. What it does while the rest is missing

"0.2" and after, and WP-10 and after, are in `later.md`.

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
| WP-06 | **The full run** | needs, design, planning, review, tasks, verification; test command found, tried and kept; what `start` says at the beginning and at the end; `--help` | SC-01 but its step 8, driven by an assistant from `--help` alone; the other causes of the diagnosis |
| WP-07 | **What cannot be undone** | the question, the yes typed, the action done once, what is allowed or forbidden in advance | the rows of SC-04 that hold for a run alone |
| WP-08 | **What is learnt, in short** | items read, added, corrected, confirmed, removed; retrospective | the next run receives what this one learnt; SC-01, step 8 |
| WP-09 | **In the hands of a human** | `pause`, `resume`, `give-up`, files changed by someone else, all the refusals at the start | the rows of SC-07, SC-10 and SC-11 that hold for a run alone |

## 5. Rules for all the packages

- **It begins with a real try,** with the real harness, on the thinnest thing that can be tried (S-152).
- **Every version finds the test command** when nobody gave it (S-122).
- **Nothing is built for a later package,** except the forms of files: they are those of the specifications from the start, so that a journal or a measure stays readable.
- What is learnt in a package corrects the specifications before the next one starts.
