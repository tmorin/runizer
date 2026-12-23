---
id: ANA-20261222-METRICS
type: analysis
status: decided
authority: decision-support
concern: What does Runizer measure, so that the operator can analyse and optimise?
---

# Metrics

**Decided, and carried by the specifications, which win since then.** Sections 2 and 4 are still used by a specification. What follows is left as it was.

Asked by the operator on 2026-12-22 (S-28): time spent, tokens consumed, model used, in order to make analyses and optimise. Section 2 is
the list the specification refers to (CG-70); S-28, S-34 and S-35 are settled. Settled decisions (S-nn) are in `docs/decisions.md`.

## 1. The idea

**Each cost is tied to what it produced.** Tokens alone say what is expensive, not what is wasted. A small model that needs three attempts may
cost more than a medium one that passes at once: only the attempt and the result show it.

**A script measures, never an agent** (S-17). It costs no token. Measures stop nothing (S-25), except when the human gave a limit.

## 2. What is recorded

One file per run, and one for the steps of the wave, where lines are only added (section 4). Four kinds of line, all written by a script:

| Line | Written | Fields |
| --- | --- | --- |
| **Launch** | at the end of each launch of an agent or of a script | number (never reset) and reason: first, rework, back from verification, back to design, higher profile, split, resumed, relaunch after a harness failure. Wave, run, repository, phase, task, lane, role. Runner (section 4), harness and its version, version of Runizer, profile, form. Model asked, model really used, effort, and the need before the ceiling lowered it. Start, duration, tokens per model (input, output, cache read, cache write). Size of the knowledge and of the inputs given. How it ended: answered, malformed, stopped, killed |
| **Verdict** | when work is judged by a script or a reviewer | the launch judged, the launch that judges, passed or failed, number of findings: serious, noted, still open |
| **Miss** | when a complete pass finds what the partial tests had missed | see below |
| **Change of state** | when a wave, a run or a task changes state | from, to, time, cause. For a run also: kind of work, hard or sensitive, number of tasks, files changed |

- **The miss** (CG-AB) has no launch of its own: the files changed, the test, and the run at fault when the diagnosis named it.
- **The verdict is apart from the launch:** a launch ends before anybody knows whether its work is good.
- **Waiting is counted apart**, from the changes of state: quota pause, wait for the human. Otherwise a night of waiting looks like a slow run.
- **With lanes, two durations:** the time elapsed, and the sum of the launches. The gap is what parallel work saves.
- **Unknown is not zero.** Figures are saved as the harness gives them. A launch that is killed keeps what was seen, marked "partial"; what a harness does
  not give is "unknown". The totals say how many lines are partial or unknown.
- **Money is computed when reading**, from the tokens and a table of prices, never stored as a fact: prices change. With a subscription it is only an
  equivalent, and is shown as such.
- **No content:** neither prompt, nor answer, nor code. Only identifiers, names and figures.

## 3. What it answers

| Question | How | What can then change |
| --- | --- | --- |
| Where do time and tokens go? | totals per phase, role, model | the phase to work on first |
| How much is work redone? | share of the launches whose reason is not "first" | the briefs, the size of runs |
| Is the model well chosen? | passed at the first verdict, and total cost until it passes, per model and kind of work | the table of needs, the profile |
| Is a review useful? | serious findings, against its cost | where a review is kept |
| Does knowledge help, or weigh? | size given, against work redone | the limits of size |

**Beware of small numbers.** Runs differ from one another: each figure is shown with the number of cases behind it, and a comparison on a few cases is an
indication, not a proof. Comparing profiles waits until several have really been used.

## 4. Where it is kept, and seen

**Kept in the project, and committed (S-34).** What follows is proposed, to make that work:

- **One small file per run,** `.runizer/metrics/<run>.jsonl`, and one per wave for its own steps. Two machines or two branches never write in the same file: no
  conflict when they are merged.
- **Committed with the run,** by its closing; in a second commit, in the project, when the run changed another repository (CG-8I). What comes after that commit goes with the next one, at the latest with the closing of the wave.
- **Failures are kept too.** The measures of a run blocked, given up or split go with the next commit (CG-07): otherwise the waste would be
  the part nobody sees.
- **The runner is a label,** chosen by the one who launches ("laptop", "ci"), "unnamed" otherwise. Never the name of the user or of the machine taken by
  itself: in a public project, everybody reads it.
- **If the project wants no commit at all,** the files stay in the folder and Runizer says that they are not shared.

**Seen in two places:**


- **The final page** of a run and of a wave: duration, waiting, tokens per model, share redone.
- **A command** of Runizer: the same figures across waves, by phase, model, profile, runner or period, from all the files. The file itself can be read by any other tool.

## 5. Questions for the operator

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| Q-1 | Where are the measures kept? | **Answered (S-34):** committed with the project. The first recommendation, a file on the machine only, was rejected | one view of the whole, whoever or whatever ran the runs |
| Q-2 | May Runizer change its own settings from the measures? | **Accepted (S-35).** No: it shows, and may propose. The human decides | the settings belong to the human, and few cases can mislead |

## 6. To verify with real launches

The model really used with OpenCode, and what remains when a launch is killed.

## 7. Counter-review

A fresh agent found that the first version, with one line per launch, could not answer its own questions: the verdict, the waiting, the reason of a
new launch and the kind of work were missing. Section 2 was rewritten.
