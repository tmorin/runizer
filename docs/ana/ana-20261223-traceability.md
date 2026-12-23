---
id: ANA-20261223-TRACEABILITY
type: analysis
status: decided (S-106 to S-111)
authority: decision-support
concern: Which statements does each activity write, what does each one depend on, and how does a script find what is missing?
---

# Statements and traceability

Asked by the operator: follow a criterion of a wave down to the run that met it and to the test that proved it; say which activity writes which statements; have a model of their dependencies, so that a script finds what is missing. (T-n) marks what section 7 asks.

**Second version.** Three fresh agents attacked the first. Tried on real cases, its table refused too much: it asked every statement for a precise source. This one refuses only what breaks the chain from the need to the proof (section 4).

## 1. Who writes what

Each activity writes one result; the script makes it readable as a section of `wave.md` or of `run.md` (CG-02). There is no other document.

| Activity | Its statements |
| --- | --- |
| **Wave** 1. Findings | **N** demand: a piece of the need, quoted. **E** fact, with its evidence |
| 2. Diagnosis | **U** cause |
| 3. Objective | **C** criterion. **X** exclusion |
| 4. Solution | **O** option. **D** choice |
| 5. Roadmap | **r** run, with the criteria it promises. **I** action that cannot be undone |
| **Run** 1. Needs | **FR**, **NFR** requirements. **K** check. **X** exclusion |
| 2. Design | **D** choice |
| 3. Planning | **T** task. **I** action |
| 5. Verification | the proof of each **K** |
| Any review | **F** finding |

A run alone writes N and E in its needs. **Not types:** a risk stays text; an open question becomes a choice "not confirmed" or a question to the human, never a statement left open; a contract is a choice; the advice to the next runs keeps its present rule (kept, or left out with its reason).

## 2. Criterion, requirement, check

| Level | Says | Example |
| --- | --- | --- |
| **Criterion** | the state the human wants at the end | 10 000 invoices exported in less than 5 s |
| **Requirement**, functional or not | what the software must do for it, or a rule it must respect | FR: the CSV has the seven columns. NFR: each export is written in the audit log |
| **Check** | how one sees it, then its proof: a test, a command, or a reading | `export.test.ts › seven columns` |

**A requirement is written only if it says more than the criterion;** otherwise the check cites the criterion. Requirements often copy criteria word for word. In a run alone, where no criterion exists, requirements are the usual form. An NFR needs no figure: most real ones are prohibitions; its check says how it is seen.

## 3. What is refused, what is shown

```mermaid
flowchart LR
  N["<b>N</b> demand"] --> C["<b>C</b> criterion"]
  N --> X["<b>X</b> exclusion"]
  C --> r["<b>r</b> run"]
  r --> R["<b>FR</b>, <b>NFR</b><br/>if they say more"]
  G["rule of knowledge,<br/>choice"] -.-> R
  R --> K["<b>K</b> check"]
  r --> K
  K --> V["proof: test, command<br/>or reading; run"]
```

**Refused by the script,** as the chain is broken:

| # | What | At the end of |
| --- | --- | --- |
| 1 | a link to a statement that does not exist, or already replaced when it was written | each result |
| 2 | a criterion, a requirement or a check that nobody asked for. Citing one's own run is accepted only if it promises no criterion | each result |
| 3 | a demand answered by nothing: no criterion, no exclusion; in a run alone, no requirement nor check | the objective, or the needs |
| 4 | a criterion given to no run, unless listed as missing (WV-61) | the roadmap |
| 5 | a criterion promised by a run, and served by nothing in its needs (RN-10) | the needs |
| 6 | a requirement without a check | the needs |
| 7 | a check without proof. A test or a command counts only if **the script saw it pass**; a reading names its validator (RN-53) | the verification |

**Shown to the reviewer, never refused:** a cause, an option, a choice or a task that says not what it comes from; a fact used by nothing; what a run received and did not cite; a requirement for a criterion that the run did not promise; a sentence of the need that no demand quotes.

- **A refusal of form is not a round the first time** (as CG-15): the author receives the list and corrects the statements named. The same gap twice is a round.
- **Only the script writes an exception,** from a closed list: missing, left on the list (WV-37), made by the script.
- **The chain is made from the results in force:** the last accepted one of each activity, without the runs given up, nor the plan of a run that was split.
- **A statement corrected** takes a new number and names the one it `replaces`. What was accepted before follows it; nothing is done again for the link alone.
- **A wrong requirement** is corrected as a wrong check: requirements are frozen with the checks (RN-33), and the cause `wrong-check` covers both. Never made weaker.

## 4. What was tried, and what it is worth

| Trial | Result |
| --- | --- |
| Invented examples (`spikes/trials/statements/`) | 16 gaps found of 16; 15 legitimate cases accepted of 15; 5 cases where the wave changes, and the 8 states of a criterion |
| Real cases, encoded by an agent (not kept here) | refused: requirements never checked; criteria promised and served by nothing; requirements nobody asked for; checks of what Runizer does itself (whole suite, files in scope); 2 checks without proof, left out with a reason written by an agent |

**What it will not do.** It catches few of the real defects. The others are false links or false content: a command that proves nothing, a test that mocks what it claims to test. The model finds what is **absent**, not what is **wrong**. Against that, two things exist already and count more: a check is run before the work and must fail (RN-11), and a fresh agent reads.

**Its cost:** some 300 to 400 tokens written per wave for the links, estimated on the example. The number of refusals per rule, right or wrong, is counted during the comparison (S-79); a rule that is mostly wrong is moved to "shown".

## 5. What a run receives of the wave

Today: its line of the roadmap, the advice, the causes of block (WV-42). Proposed, computed by the script: **the criteria it promises, with all they come from; every choice and every exclusion of the wave.** Computed again when the run resumes or when its scope changes.

**Full name** outside a wave or a run: `...-7f3a-r02/FR3`; on a screen, `r02/FR3`. **No name of Runizer in the code nor in the tests** of the project: the link is in the proof, by the name of the test.

## 6. What one sees

One screen per wave in the dashboard, or per run alone, where the demands take the place of the criteria. The final page has the same table.

| Criterion | State | Run | Proof |
| --- | --- | --- | --- |
| C1 A user gets a CSV of their invoices | **confirmed** at the closing | r02 | test `export.test.ts › seven columns`, seen green at the closing |
| C2 10 000 invoices in less than 5 s | **seen true** at r02 | r01, r02 | test `export.perf.ts › 10 000 lines`, last seen green at r02 |
| C3 The button is on the page | **seen false** at r05; at fault: r05 | r04 | test `page.test.ts › button`, red at r05 |
| C4 The page is easy to read | **checks passed**, not observed yet | r04 | reading by a validator, r04 |
| C5 The old address still answers | **no run** | | |

- **The screen says only what the script saw,** with the place where it was seen last. The run at fault appears once the diagnosis has named it (CG-A9). Other states: not started, under way, waiting, not observed.
- A run counts only once it is `done`: neither given up, nor waiting to join.
- A click opens the chain, both ways: from the criterion to its requirements, checks and tests; from a test to the words of the need. Beside it, the list of what is missing.
- For an assistant: `runizer trace [name]`, which only reads.

**After the wave,** the chain stays on the machine. On another one: `include_run_files`, which exists.

## 7. Questions for the operator

**Accepted by the operator on 2026-12-23,** all six as recommended. The specifications (CG-C0 to CG-CC) are the reference from now on.

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| T-1 | The fourteen types of section 1, FR and NFR written only when they say more than the criterion? | yes | a version with ten types finds the same gaps and saves almost nothing; one with five loses what was asked |
| T-2 | The script refuses the seven gaps of section 3, and shows the rest? | yes | they break the chain; the rest is for a reviewer |
| T-3 | The need cut into demands, each quoting the human, or the document it comes from? | yes | the script then shows the sentences that nobody took |
| T-4 | A run receives its criteria with their origin, the choices and the exclusions? | yes | without it, its needs cannot say what they use |
| T-5 | The screen, the same table on the final page, and the command `trace`? | yes | it is the question of the operator |
| T-6 | A short list of non-functional subjects, answered once per wave: speed, security and private data, reliability, access for all, maintenance, compatibility? "Concerned", "covered by this rule" or "not concerned", with the reason. Not in a run alone | yes | the model does not see a requirement that nobody wrote |

The two senses of the word "requirement" are settled in `dev-04-words.md`.
