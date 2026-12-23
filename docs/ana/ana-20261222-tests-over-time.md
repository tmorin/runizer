---
id: ANA-20261222-TESTS-OVER-TIME
type: analysis
status: decided
authority: decision-support
concern: Which tests are run, and when, so that a run does not take hours as the project grows?
---

# Tests that grow

**Decided, and carried by the specifications, which win since then.** What follows is left as it was.

**Since then (S-105),** the links learnt and the search by halves were removed; what follows is left as it was.

Raised by the operator on 2026-12-22: tests grow run after run and wave after wave. If everything is run every time, a run ends up taking hours, even days. **Settled (S-47): what is
verified, and when, is chosen.** How it is chosen, below, was accepted the same day (S-48 to S-51). It is the second version, after four fresh agents: known practices, a design from a blank page, a simulation, and the
counter-review of the specifications (section 8).

## 1. The idea

**Partial at once, complete when the work done deserves it.** Two notions, and one clock:

| Word | Meaning |
| --- | --- |
| **Partial** | the tests that the change can break |
| **Complete** | all the tests, and all the criteria already met that are commands |
| **Clock** | the work done since the last complete pass, divided by the duration of that pass. 1 means: we have worked as long as the tests last |

**Slow or fast is measured, not declared.** A script knows the duration of each test when the project gives a report, otherwise that of the whole suite. Labels grow old and somebody must keep them; measures follow
the project. A project that already has a command for its fast tests may give it.

## 2. What is run, and when

| Moment | What is run |
| --- | --- |
| A task | its own check, and the tests it wrote or changed |
| Verification of a run | partial; complete when the clock has reached 4 |
| Change with a wide effect (dependency, build, configuration of the tests, code used everywhere) or whose effect nobody can tell | complete when the clock has reached 1; otherwise partial, and the debt is noted |
| Origin taken in | partial with the command `related`; without it, an effect nobody can tell |
| Closing of a wave or of a run alone | complete when the clock has reached 1; otherwise partial, and **the debt passes to the next wave**, said on the page |
| Before an action that cannot be undone | complete, always |

- **It adapts by itself.** A suite of 40 seconds is complete every time. A suite of 50 minutes is complete about every 3 h 20 of work and at the closing of a real wave, but a fix of 20 minutes does not wait for it. A suite
  of ten hours is complete after ten hours of work at the soonest.
- **The clock goes on from one wave to the next.** The last complete result is kept with the exact state of the files (the files of Runizer and knowledge left out, unless a test reads them). The same state is never tested twice.
- **Cost:** the regular passes take at most about a fifth of the time; with the closings and the wide changes, complete passes stay under about half, actions that cannot be undone and first pass excepted.
- **The first time,** with no duration known, one complete pass is made at the start.

**Order, in any launch:** the tests that failed lately, then those just written, then the others from the fastest to the slowest. A partial that would last longer than the work of the run leaves its slowest tests to the next
complete pass, and names them.

## 3. Who says what the change can break

1. The command `related` of the project, which receives the files changed (Jest, Vitest, pytest with testmon, Nx, Bazel... know how to do it).
2. Otherwise the planning names the tests, and its reviewer judges the list; with, if the project gives it, its command `fast`.
3. A script always adds: the tests written or changed, those that failed lately, and **those learnt**: when a complete pass finds an error that partial had missed, the link between the files changed and the test is recorded.

These misses are counted and shown: it is the only way to know whether partial can be trusted on a given project.

## 4. When a test fails

- **It is run again before it is believed,** once, alone, on the same files. If it passes, it is unstable.
- **An unstable test** joins the list of tests to repair. The run under way repairs it only if it wrote or changed it, or if it prevents one of its checks from being proven. Otherwise the first run of the next wave repairs the
  whole list, as S-41 says. Runs that have nothing to do with it do not pay.
- **A complete pass fails:** the failing tests alone are run again on the commits made since the last pass, in a separate copy, halving each time; the result is confirmed on the commit named and on the one before. The run under
  way goes back to its code; an earlier one leads to the repair run (S-42), which takes all the failures known. A test broken by the wave is reason enough, whether or not a criterion depends on it.

## 5. Keeping the suite short

- A run writes the tests of its own change, no more (S-43).
- The final page shows the duration of the suite, its growth, its slowest tests, the unstable ones, the misses, and the debt.
- Runizer never removes a test to save time. A test that disappears is shown to the reviewer.
- Not planned, to keep in mind: the complete pass runs in a copy of the project while the next run moves on. For a suite of many hours, that is the real remedy, with the project's own parallel run.

## 6. Settings

All optional, under `test`:

| Key | Default | Meaning |
| --- | --- | --- |
| `run` | found | all the tests |
| `related` | none | the tests related to the files given |
| `fast` | none | the fast tests, if the project has such a command |
| `report` | found | the result file (JUnit XML), which gives names and durations |
| `share` | 20 % | largest share of the time for the regular complete passes. 20 % means a clock of 4 |

If the command gives only an exit code, the suite is one single test: it runs at the moments of a complete pass, and the page says what this does not prove.

## 7. What it costs in certainty

- Between two complete passes, a run may be "done" while it broke a test nobody thought related. The page of a run says what was run.
- **A wave may close, with its objective reached, while a complete pass is owed.** This happens only when the tests last longer than the work done since the last one. The page says it first.
- A project that pushes after each run may push an error for a while.

## 8. Where this comes from

| Source | What it brought |
| --- | --- |
| Known practices (read as search summaries, not whole pages) | partial plus a regular complete pass is the common pattern; failed tests first; at Google about 84 % of the tests that turn from green to red involve an unstable one; predictive selection needs a very large history: rejected |
| Design from a blank page | found the same clock of 4 without having been given it; measured rather than declared; the links learnt; the same state never tested twice |
| Simulation, 15 cases (suite of 40 s to 10 h, waves of 3 to 20 runs), 25 variations | everything at each run doubles the time or worse from a suite of one hour. The selective schemes are within about 10 % of each other. Running all the fast tests at each run is not worth its cost |
| Counter-review | a five-hour suite was stopped after 30 minutes; one clock instead of a separate rule for wide changes |

**Why 4 and not 8.** The simulation slightly prefers 8: about 2 % less time on average. But 4 leaves about half as many errors for the closing on a long wave with a suite of one hour, and does as well or better when a late error costs a day of
work. A wave has only one repair run, which the simulation did not count: seeing errors early is worth these 2 %.

**Not proven:** the rates of the simulation are assumptions. The debt carried from wave to wave was reasoned, not simulated. The first real waves will give the true figures.

## 9. Questions for the operator, all accepted

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| T-1 | The scheme: partial at each run, complete by the clock, 20 % of the time? | yes | adapts from 40 seconds to ten hours without tuning; robust in the simulation |
| T-2 | May a wave close while a complete pass is owed, when the tests last longer than the work? | yes, said first on the page | otherwise a fix of 20 minutes waits an hour, or ten |
| T-3 | Unstable tests: repaired together by the first run of the next wave, rather than by the run that meets them? | yes | they are many in large projects; it keeps "the wave repairs" without slowing unrelated runs |
| T-4 | The five optional settings? | yes | most projects need none |
