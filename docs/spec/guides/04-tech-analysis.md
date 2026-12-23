# Technical analysis

**Question:** what do the facts and the measures say on this one question? **Used by:** the solution of a wave, or the design of a run, which asked and will choose. You do not choose.

## Template

> **Question:** which way of writing a spreadsheet holds 10 000 lines in less than 5 s? *Asked by the design, for K3*
> **Criteria, written before looking:** 1. 10 000 lines in 5 s, 200 MB at most. 2. Licence allowed by the project. 3. Released in the last year. 4. Weight added
> **Out on reading:** `lib-c`, last released four years ago *(page of the registry, read today)*
>
> | | O1 what exists, `src/csv.js` | O2 `lib-a` 4.2 | O3 `lib-b` 1.9 |
> | --- | --- | --- | --- |
> | 1. time, memory | 0.4 s, 60 MB; no real spreadsheet | **1.8 s, 90 MB** | 7.1 s, 610 MB |
> | 2. licence | — | MIT | MIT |
> | 3. last release | — | 2 months | 5 months |
> | 4. weight | 0 | 1.1 MB, 2 dependencies | 7 MB, 31 dependencies |
>
> **How it was measured:** `node bench.js`, 5 passes each, middle one kept; the invoices of `test/data`, repeated; same machine
> **What it says:** O2 meets the four criteria. O3 fails the first. O1 is enough if a spreadsheet is not wanted
> **Limits:** one machine; formulas not tried. It would change if files went beyond 100 000 lines

Usual size: one question, 2 to 4 candidates, one page.

## Produce

1. Write the criteria **before** you look at the candidates. They come from the requirements, the checks and the rules of the project, not from what the candidates are proud of.
2. **What exists first:** the project, then the language and its standard library. It is always one of the candidates.
3. Put out on reading what cannot do: licence, no more maintained, known flaws, not compatible. Read the source itself, today, with its version: what you remember may be old.
4. **Try the rest** (benchmark, proof of concept) in the copy given to you, on a real case of this project, all in the same conditions, several passes. Measure what the criteria say, and nothing else.
5. Give each candidate the same care: the same time, its advised settings.
6. Look for the measure that could contradict the first impression.
7. What could not be tried (no right, no network) is written "not tried". Never go around a refusal.
8. Say what the figures say, how far they hold, and what would change the answer. Do not say what to choose.

## Verify

| Question | Serious when |
| --- | --- |
| Do the criteria come from the need, and none missing? | the best one on them would not answer the need |
| Do you find the same result? Launch again at least the measure that decides | another order comes out |
| Were all in the same conditions, on a case like the real one? | one is favoured |
| Is what exists, or an obvious candidate, left out? | it would probably have won |
| Does each fact on a candidate have its source, its version and its date? | it decides, and is false or old |
| Does the conclusion go further than the measures? | always |

**Usual defects:** a comparison made to confirm; the figures of a vendor; an example of ten lines for a need of a million; twenty criteria, so that none decides; popularity as a proof.
