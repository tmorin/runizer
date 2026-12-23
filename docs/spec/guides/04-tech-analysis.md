# Technical analysis

**Question:** what do the facts and the measures say on this one question? **Used by:** the solution of a wave, or the design of a run, which asked and will choose. You do not choose.

## Template

> **Question:** which way of writing a spreadsheet holds 10 000 lines in less than 5 s? *Asked by the design, for K3*
> **Criteria, written before looking:** 1. 10 000 lines in 5 s, 200 MB at most. 2. Licence allowed by the project. 3. Released in the last year. 4. Weight added
> **Out on reading:** `lib-c`, last released four years ago *`npm view lib-c time.modified`*
>
> | | What exists: plain text, no library | `lib-a` 4.2 | `lib-b` 1.9 |
> | --- | --- | --- | --- |
> | 1. time, memory | 0.4 s, 60 MB; no real spreadsheet | **1.8 s, 90 MB** | 7.1 s, 610 MB |
> | 2. licence | — | MIT | MIT |
> | 3. last release | — | 2 months | 5 months |
> | 4. weight | 0 | 1.1 MB, 2 dependencies | 7 MB, 31 dependencies |
>
> **How it was measured:** `node bench.js`, 5 passes each, middle one kept; the invoices of `test/data`, repeated; same machine
> **Facts:** E5 `lib-a` 4.2 writes 10 000 lines in 1.8 s, with 90 MB. *`node bench.js lib-a`*. E6 `lib-b` 1.9 takes 7.1 s. *`node bench.js lib-b`*
> **What it says:** `lib-a` meets the four criteria. `lib-b` fails the first. What exists is enough if a spreadsheet is not wanted
> **Limits:** one machine; formulas not tried. It would change if files went beyond 100 000 lines

Usual size: one question, 2 to 4 candidates, one page.

## Produce

1. Write the criteria **before** you look at the candidates, from the needs and the rules of the project.
2. **What exists** (the project, the language, its standard library) is always a candidate.
3. Put out on reading what cannot do: licence, no more maintained, known flaws, not compatible. See it today with a command, whose output is the evidence; what you remember may be old.
4. Try the rest (benchmark, proof of concept) in your copy, never on a real target: a real case of this project, the same conditions and the same care for all, several passes. Look for the measure that could contradict the first impression.
5. What could not be tried is written "not tried". Say what the figures say and how far they hold, not what to choose.

## Verify

| Question | Serious when |
| --- | --- |
| Do the criteria come from the need, and none missing? | the best on them would not answer the need |
| Launch again the measure that decides: the same order? | no |
| The same conditions for all, on a case like the real one? | one is favoured |
| Is what exists, or an obvious candidate, left out? | it would probably have won |
| Does the conclusion go further than the measures? | always |

**Usual defects:** a comparison made to confirm; the figures of a vendor; an example of ten lines for a need of a million; popularity as a proof.
