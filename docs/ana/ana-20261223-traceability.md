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
| **Run** 1. Needs | **FR** functional requirement: what the software must do. **NFR** non-functional requirement: how well, or under which rule (speed, security, access for all...). **K** check: how one sees it. **X** exclusion |
| 2. Design | **D** choice |
| 3. Planning | **T** task. **I** action |
| 4. Code | the change, and the names of its tests |
| 5. Verification | verdict of each **K** |
| 6. Retrospective | **P** advice for the next runs. Knowledge has its own model (`spec-04-knowledge.md`) |
| Any review | **F** finding |

**Four levels, not to be mixed:** the *criterion* is the state the human wants at the end; the *requirement* is what the software must do for it; the *check* is how it is proven; the *test* is what proves it.

A light run writes only K and T, and its checks cite the criterion; a real choice makes it a full one (RN-93). A run alone, light or not, also writes N and E, in its needs.

## 3. What depends on what

```mermaid
flowchart LR
  N["<b>N</b> demand"] --> C["<b>C</b> criterion"]
  N --> X["<b>X</b> exclusion"]
  E["<b>E</b> fact"] --> U["<b>U</b> cause"]
  U --> O["<b>O</b> option"]
  O --> D["<b>D</b> choice"]
  C --> r["<b>r</b> run"]
  C --> R["<b>FR</b>, <b>NFR</b><br/>requirements"]
  D -.-> R
  G["rule of<br/>knowledge"] -.-> R
  r --> R
  R --> K["<b>K</b> check"]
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
| U cause | a fact | an option. A cause ruled out carries its reason instead | the solution |
| C criterion | a demand | a run that declares it, or the reason why it is missing (WV-61) | the roadmap |
| X exclusion | a demand, a criterion or a run | nothing required | |
| O option | a cause | nothing required | |
| D choice | in the wave, an option; in a run, a check | nothing required | |
| FR requirement | a criterion; the expected result of its run, when it declares none; for a run alone, a demand | a check | the needs |
| NFR requirement | the same, or a rule of knowledge; it says the value to reach, or the rule to respect | a check | the needs |
| K check | a requirement; in a light run, what a requirement would cite | a task, then a verdict | the planning, the verification |
| r, for each criterion it declares | a criterion; a check, when a run alone was split (RN-86) | one of its own requirements; in a light run, a check | the needs (RN-10) |
| T task | a check, or a finding | | |
| I action | a check or a run | the yes of the human, or of the settings (CG-65, CG-6G) | before it is executed |
| F finding | any statement, or a place in a file | closed by a new round | the review (CG-29) |
| P advice | the run | kept, or left out with its reason | the needs of the next runs |

**The two kinds of gap:** *it comes from nothing*, so somebody added what was not asked; *it is answered by nothing*, so something was forgotten. Both send the work back to its author, before a reviewer is paid.

**Exceptions, each with its reason written:** a run that declares no criterion says what it is for (WV-31); a task made by the script names what it repairs (RN-31, RN-55, WV-72); work with nothing to change has no task (RN-56).

**A statement corrected** takes a new number and names the one it `replaces` (CG-08). The former one leaves the chain; citing it is refused.

**Tried** (`spikes/trials/statements/`): fifteen gaps put in an example on purpose are all found, and one more in a run alone; thirteen legitimate cases, split run, corrected check, run without criterion, run alone, are all accepted. The first table, tried by a fresh reader, refused most of these: the table must be tried on real runs before it is trusted. A script, no agent, no token.

**What a script cannot see:** a link that exists but is false. The reviewer judges it, as it already judges whether the checks say what was asked (RN-32; for a light run, RN-52). Nor a part of the need that no demand holds: the review of steps 1 to 4 is asked one more question, "is every part of the need in a demand?".

**The non-functional requirement that nobody thought of.** The model sees a requirement without a check, not a requirement that is absent, and these are the most often forgotten. So the objective of the wave, or the needs of a run alone, answers a short list, one line each, "concerned" with a criterion or "not concerned" with the reason: **speed, security and private data, reliability, access for all and languages, watching it in use, compatibility.** The script checks that each line is answered, the reviewer that the answer is right. What is true of the whole project is a rule of knowledge, and is not asked again.

## 4. What a run uses of the wave

**It receives the part of the chain that concerns it** (changes WV-42): the criteria it declares, the demands they come from, the choice, the cause and the facts these cite. The script computes this part: the run gets what it needs, and not the whole wave. Its checks cite what they use, and the page shows what was received and not cited.

**The full name** is used outside a wave or a run: `...-7f3a/C1`, `...-7f3a-r02/FR3`; on a screen, `C1` and `r02/FR3`.

- **Split run:** the parts share its criteria and its requirements. A check keeps its name (RN-81), and says which part holds it: it is judged there.
- **No name of Runizer in the code nor in the tests** of the project: the link is in the verdict, by the name of the test.

## 5. What one sees

One screen per wave in the dashboard; the final page has the same table.

| Criterion | State | Satisfied by | Proven by |
| --- | --- | --- | --- |
| C1 A user gets a CSV of their invoices | **confirmed** | r02 | `export.test.ts › seven columns` (r02/K1) |
| C2 10 000 invoices in less than 5 s | **satisfied** | r02 | `export.perf.ts › 10 000 lines` (r02/K2) |
| C3 The button is on the page | **broken since r05** | r04 | `page.test.ts › button` (r04/K1), red since r05 |
| C4 The old address still answers | **no run** | | |

- **Satisfied:** seen true at the verification of a run, which already observes the criteria it declares, when they are commands (CG-A2). When a criterion is judged by reading: "checks passed, not observed yet", until the closing. **Confirmed:** seen true again at the closing (WV-90). The others: not started, under way, broken since, proof no longer run since (the test was renamed or removed, RN-51), no run, false, not observed.
- Under each criterion, its requirements, functional and non-functional, each with its own state and proof.
- A click opens the chain, in both directions: from the criterion to the test, from the test to the words of the need.
- Beside it, **the list of what is missing.**
- "Proven by" also says "judged by an agent" (RN-54); "whole suite, tests not named" when they cannot be (CG-AE); and the repository when there are several.
- For an assistant: `runizer trace [name]`, which only reads.

**After the wave,** the chain stays on the machine, in the journal. To have it on another one: the setting `include_run_files`, which exists.

## 6. Questions for the operator

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| T-1 | These fifteen types, and no more: N, E, U, C, X, O, D, r, FR, NFR, K, T, I, F, P? | yes | each serves a check or another activity |
| T-2 | One model of their dependencies, applied by the script, which refuses a result with a gap? | yes | found at once, without a token |
| T-3 | The need of the human is cut into demands `N`, each quoted? | yes | the only way to see that a part of the need was forgotten |
| T-4 | A run receives its part of the chain, instead of its line of the roadmap alone? | yes | without it, its needs cannot say what they use |
| T-6 | The short list of non-functional subjects, answered once per wave? | yes | the only way to see one that nobody thought of; a few lines, once |
| T-5 | The screen of the criteria, the same table on the final page, and the command `trace`? | yes | it is the question of the operator |
