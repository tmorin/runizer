---
id: ANA-20261224-CUT-TRY
type: analysis
status: current
authority: decision-support
concern: Does Sonnet cut a need well into runs, and what does the answer change?
---

# The try of the cut

Asked by `../dev/wp-26.md`, section 1. The needs, the script and what fails were committed before the first launch (`spikes/trials/cut/`). Claude Code 2.1.358, Sonnet, high effort, 20 launches; the steps of a try follow one another, without rounds.

**In short.** By the rule written before, **both waves fail**, on precise points; the small need passes. By the ranking of a blind judge, both are **better than the cut really made**. And **every run is a full run,** the small need included: a version with light runs only would refuse all three.

## 1. What came out

| | Wave, try 1 | Wave, try 2 | Small need |
| --- | --- | --- | --- |
| Runs | 6 | 7 | 1 |
| Files or folders named by each run | 3 to 15 | 3 to 15 | 2 |
| Form | all full | all full | full: "it widens a deletion", so sensitive |
| Criteria given to no run | none | none | none |
| Time, one launch after the other | 18 min | 18 min | 3 min |
| Tokens written; read again from the cache | 178 000; 10.7 million | 181 000; 9.6 million | 37 000; 0.5 million |
| Launches handed back or in a wrong form | 0 of 7 | 0 of 7 | 0 of 5 |

Both waves found the same order: one model of node first, nothing visible changed; then any word as a type; then the declared types; then the drawing. The human's project had done the model last.

## 2. The blind judge

**First view, without the three points: try 1, then try 2 close behind, then the runs really made, clearly last.** Free types cannot be read by today's classes, so making the single model last means building it twice.

**Then the three points written before:**

| | Try 1 | Try 2 | Really made |
| --- | --- | --- | --- |
| 1. A part of the need met by nobody | no; a doubt: one model is proven for the command line only | **yes:** a person changes its shape in the editor, and the need says "as before" | not by its titles; several parts without a proof |
| 2. A run that cannot be seen true alone | **yes:** r01 only records today's outputs, and nothing shows that this test would fail | **yes:** r01 and r02 record "as before" and change the code in the same commit | **yes:** r01, r06 |

**The limits of this judgement:** one judge. The runs really made were shortened by hand for it, their proofs above all: "its proofs are thin" is partly our doing. The order of the runs is not. The cut is judged on paper.

## 3. The readers

- **The roadmap spoilt on purpose was refused,** with six serious findings: the run that prepares, the cut by language, the run that finishes, and three more that we had not thought of.
- `review-analysis` found five and four serious defects in the two waves, true ones by what they quote: two choices that disagree, a criterion that a choice makes impossible, a form of file never decided. Without rounds, they stayed. **The change of shape of try 2 was seen by the reader, and called `noted` only.**
- `review-roadmap` let try 1 pass, and refused try 2. Four of its five serious findings are files missing from the list of a run. That list is an estimate: a whole round would be spent on it.

## 4. What it changes

| Seen | Correction |
| --- | --- |
| "As before" is either a run that only prepares, or a proof written by the one it judges | guide 06: what records today's behaviour is a run of its own before the change, **and it shows that it fails when an output moves** |
| A choice goes against a sentence of the human, and passes as "noted" | guides 03 and 05: no choice goes against the words of the need; if two sentences disagree, hand back. Always serious |
| The reader refuses for a list of files | guide 06: `files` is an estimate; one missing is never serious |
| A test in one tool "proves" both | guide 03: a criterion on two programs is seen in each |
| No run is light | **the full run is needed by the first version: to be decided** |

All the criteria of the three needs (35) could be written as a named test or a reading: S-162 costs nothing here, even with full runs.

**What is not known:** whether these runs can be carried out as they are cut. Only WP-27 says it.
