---
id: ANA-20261223-TRACEABILITY
type: analysis
status: draft
authority: decision-support
concern: How does one follow a criterion of a wave down to the run, the check and the test that proved it, and back?
---

# Traceability

Asked by the operator: a wave writes results whose items have identifiers; a run uses them to write its needs, and one must see what it used; the dashboard must show, for each criterion, which run satisfied it and which test of which run proved it. (T-n) marks what section 5 asks.

## 1. What exists, what is missing

| Link | Today |
| --- | --- |
| criterion → runs that declare it | yes, checked by the script (WV-31) |
| criterion → checks of the run | yes (RN-10) |
| check → tasks | yes (RN-30) |
| check → verdict and evidence | yes (RN-54), but **the names of the tests that ran are not asked for** |
| facts, choices, actions → what uses them | **no:** they have no identifier |
| outside its wave or run, `C1` or `K1` | **ambiguous:** two runs each have a `K1` |
| seeing the chain | **nowhere:** neither on the page, nor in the dashboard |
| after the wave, on another machine | **lost:** the journal stays in `local/`; only the commit names its run |

## 2. The chain

```mermaid
flowchart LR
  E["facts<br/><b>E</b>"] --> C["criteria<br/><b>C</b>"]
  E --> D["choices<br/><b>D</b>"]
  C --> K["checks of a run<br/><b>K</b>"]
  D --> K
  K --> T["tasks<br/><b>T</b>"]
  K --> A["actions<br/><b>A</b>"]
  T --> X["tests, by<br/>their names"]
  X --> V["verdict:<br/>run, launch, commit"]
  V --> K
```

| Rule | Who |
| --- | --- |
| **Every item has an identifier:** facts `E1`, choices `D1` and actions `A1` join the existing `C`, `K`, `T`, `F`. Outside its wave or run, the full name is used: `...-7f3a/C1`, `...-7f3a-r02/K3` (short on a screen: `C1`, `r02/K3`) | S |
| **Every item says where it comes from,** in one field, `from`: the check cites criteria, the task cites checks, a choice cites facts. The author fills it; the script refuses an identifier that does not exist | A, S |
| **What was not used is computed, never written:** the script lists, for each run, what it received and did not cite. A criterion declared and not served is refused, as today; for the rest it is only shown | S |
| **The verdict of a check keeps** the run, the launch, the state of the files, then the commit, and for a command the names and results of the tests it ran. When the tests cannot be named: the command and its exit code. For a reading: the agent and the place that shows it | S |
| **A false link is a finding:** the reviewer already asks whether the checks say what the roadmap expects (RN-32); it also reads the `from` | V |
| **No identifier of Runizer is written in the code nor in the tests** of the project: the link is in the verdict, by the name of the test | S |

No matrix is written by anyone: the chain is computed from the results, as the state is computed from the journal. An agent only adds `from`.

**Satisfied is said with care.** A criterion goes through four states: `not started`; `under way` (a run that declares it is moving); `delivered` (every run that declares it is done, with the tests that proved their checks); `confirmed` or `false`, given only by the closing, which observes it again (WV-90). A test of a run proves a check; only the closing proves the criterion.

## 3. What one sees

In the dashboard, a screen for the criteria of a wave. A click on a line opens its chain, in both directions: from a criterion down to the tests, from a test or a commit up to the need.

| Criterion | State | Delivered by | Proven by |
| --- | --- | --- | --- |
| C1 A user exports their invoices in CSV | confirmed | r01, r02 | r02/K1: `export.test.ts › seven columns`; closing: command, exit 0 |
| C2 Ten thousand invoices in less than 5 s | delivered | r02 | r02/K3: `export.perf.ts › 10 000 lines` |
| C3 The button is on the page of invoices | under way | r04 | |

The final page has the same table. For an assistant, a command that only reads: `runizer trace [identifier]` (T-3).

## 4. After the wave

The journal stays on the machine, so the chain would be lost with it. Three ways:

| Way | For | Against |
| --- | --- | --- |
| nothing more; `include_run_files` keeps all the files of a wave for those who want | nothing to add | off by default: usually lost |
| identifiers in the message of the commit | seen in git | the tests do not fit; not seen by criterion |
| **a small committed file per wave,** `.runizer/traces/<wave>.json`: criteria, runs, checks, names of tests, verdicts, commits | the dashboard can show old waves, on any machine | one file more per wave; it holds the text of the criteria and of the checks |

The third is proposed. The measures stay apart: they hold neither text nor code (CG-73).

**Limits.** A link is a statement of an agent, read by another: it says what was used, not what was understood. A test renamed later is no longer found by its name: the commit still shows it. The commit of a run cannot be written inside itself: the file is completed at the closing of the wave; for a run alone, the commit is found by the line that names the run (CG-84).

## 5. Questions for the operator

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| T-1 | Identifiers for facts, choices and actions, and one field `from` on every item, checked by the script? | yes | one field gives the whole chain, in both directions |
| T-2 | A screen of the criteria in the dashboard, and the same table on the final page? | yes | it is the question of the operator |
| T-3 | A command `trace`, which only reads? | yes | the assistant answers "which test proved C2?" without reading files |
| T-4 | A small committed file per wave, `.runizer/traces/`? | yes | otherwise the chain is lost with the machine |
| T-5 | No identifier of Runizer in the code nor in the tests? | yes | the project stays free of its tool |
