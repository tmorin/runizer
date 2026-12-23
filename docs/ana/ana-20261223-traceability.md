---
id: ANA-20261223-TRACEABILITY
type: analysis
status: draft
authority: decision-support
concern: Which statements does each activity write, what does each one depend on, and how does a script find what is missing?
---

# Statements and traceability

Asked by the operator: follow a criterion of a wave down to the run that satisfied it and to the test that proved it; say which activity writes which document, with which types of statement; have a model of the dependencies between these types, so that what is missing is found. (T-n) marks what section 6 asks.

## 1. What exists

| Where | Good | Weak |
| --- | --- | --- |
| The specifications of Runizer | criterion → run → check → task is already checked by the script (WV-31, RN-10, RN-30); each check has a verdict | nothing links the words of the need to the criteria; facts and choices have no identifier; the run does not receive the results of the wave (WV-42); the test that proved is not always named; nothing shows the chain |

**Each statement has** a type, a number, a link. A type exists here only if a script or another activity uses it.

## 2. Who writes what

Each activity writes one result; the script makes it readable as a section of `wave.md` or of `run.md` (CG-02). There is no other document.

| Activity | Its statements |
| --- | --- |
| **Wave** 1. Findings | **N** demand: a piece of the need, in the words of the human. **E** fact, with its evidence |
| 2. Diagnosis | **U** cause |
| 3. Objective | **C** criterion. **X** exclusion: what will not be done, and why |
| 4. Solution | **O** option. **D** choice |
| 5. Roadmap | **r** run. **I** action that cannot be undone |
| 7. Closing | verdict of each **C** |
| **Run** 1. Needs | **K** check. **X** exclusion |
| 2. Design | **D** choice |
| 3. Planning | **T** task. **I** action |
| 4. Code | the change, and the names of its tests |
| 5. Verification | verdict of each **K** |
| 6. Retrospective | **P** advice for the next runs. Knowledge has its own model (`spec-04-knowledge.md`) |
| Any review | **F** finding |

A run alone writes N and E in its needs. A light run writes only K and T, and D if it chose something.

## 3. What depends on what

```mermaid
flowchart LR
  N["<b>N</b> demand"] --> C["<b>C</b> criterion"]
  N --> X["<b>X</b> exclusion"]
  E["<b>E</b> fact"] --> U["<b>U</b> cause"]
  U --> O["<b>O</b> option"]
  O --> D["<b>D</b> choice"]
  C --> r["<b>r</b> run"]
  C --> K["<b>K</b> check"]
  D -.-> K
  r --> K
  K --> T["<b>T</b> task"]
  T --> V["test, by its name"]
  V --> W["verdict:<br/>run, commit"]
  W --> K
```

Full line: compulsory. Dotted: possible. **One table holds it, in `domain`; the script applies it to every result.** No agent reads a list again, and no matrix is written.

| Statement | Comes from, or it is refused | Answered by, or something is missing | Checked at the end of |
| --- | --- | --- | --- |
| N demand | the words of the need, quoted | a criterion or an exclusion | the objective |
| E fact | its evidence | nothing required; "used by nothing" is only shown | the roadmap |
| U cause | a fact | an option | the solution |
| C criterion | a demand | a run that declares it | the roadmap |
| O option, D choice | a cause; an option, a check or a fact | nothing required | |
| K check | a criterion; for a run alone, a demand | a task, then a verdict | the planning, the verification |
| r, for each criterion it declares | | a check | the needs (RN-10) |
| T task | a check, or a finding | | |
| I action | a check or a run | the yes of the human (CG-65) | before it is executed |
| F finding | what it speaks of | closed by a new round | the review (CG-29) |
| P advice | the run | kept, or left out with its reason | the needs of the next runs |

**The two kinds of gap:** *it comes from nothing*, so somebody added what was not asked; *it is answered by nothing*, so something was forgotten. Both send the work back to its author, before a reviewer is paid.

**Exceptions, said by name:** a run that declares no criterion says what it is for (WV-31); the checks of a repair of the tests come from the list of tests (RN-B0); a task made by the script names the test or the finding it repairs (RN-31, RN-55); work with nothing to change has no task (RN-56).

**Tried** (`spikes/trials/statements/`): a complete example gives no gap; nine gaps put in it on purpose are all found; the chain is read in both directions. A script, no agent, no token.

**What a script cannot see:** a link that exists but is false. The reviewer judges it, as it already judges whether the checks say what was asked (RN-32; for a light run, RN-52).

## 4. What a run uses of the wave

**It receives the part of the chain that concerns it** (changes WV-42): the criteria it declares, the demands they come from, the choice, the cause and the facts these cite. The script computes this part: the run gets what it needs, and not the whole wave. Its checks cite what they use, and the page shows what was received and not cited.

**The full name** is used outside a wave or a run: `...-7f3a/C1`, `...-7f3a-r02/K3`; on a screen, `C1` and `r02/K3`.

- **Split run:** the parts take its criteria, and a check keeps its name (RN-81).
- **Check corrected** after a diagnosis: a new number, which names the one it replaces (CG-08).
- **No name of Runizer in the code nor in the tests** of the project: the link is in the verdict, by the name of the test.

## 5. What one sees

One screen per wave in the dashboard; the final page has the same table.

| Criterion | State | Satisfied by | Proven by |
| --- | --- | --- | --- |
| C1 A user gets a CSV of their invoices | **confirmed** | r02 | `export.test.ts › seven columns` (r02/K1) |
| C2 10 000 invoices in less than 5 s | **satisfied** | r02 | `export.perf.ts › 10 000 lines` (r02/K2) |
| C3 The button is on the page | **broken since r05** | r04 | `page.test.ts › button` (r04/K1), red since r05 |
| C4 The old address still answers | **no run** | | |

- **Satisfied:** seen true at the verification of a run, which already observes the criteria it declares (CG-A2). **Confirmed:** seen true again at the closing (WV-90). The others: not started, under way, broken since, no run, false, not observed.
- A click opens the chain, in both directions: from the criterion to the test, from the test to the words of the need.
- Beside it, **the list of what is missing.**
- When the tests cannot be named (CG-AE): "whole suite, tests not named".
- For an assistant: `runizer trace [name]`, which only reads.

**After the wave,** the chain stays on the machine, in the journal. To have it on another one: the setting `include_run_files`, which exists.

## 6. Questions for the operator

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| T-1 | These thirteen types, and no more: N, E, U, C, X, O, D, r, K, T, I, F, P? | yes | each serves a check or another activity |
| T-2 | One model of their dependencies, applied by the script, which refuses a result with a gap? | yes | found at once, without a token |
| T-3 | The need of the human is cut into demands `N`, each quoted? | yes | the only way to see that a part of the need was forgotten |
| T-4 | A run receives its part of the chain, instead of its line of the roadmap alone? | yes | without it, its needs cannot say what they use |
| T-5 | The screen of the criteria, the same table on the final page, and the command `trace`? | yes | it is the question of the operator |
