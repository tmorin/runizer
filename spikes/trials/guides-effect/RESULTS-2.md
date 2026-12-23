# Do the shortened guides help on a real project? Results, 2026-12-23

Real Claude Code with Sonnet, on copies of a real open-source project. Two graders (two stronger models), blind. Protocol, with its two changes on the way: `PROTOCOL-2.md`. Each figure is short brief, then guides.

| | Short brief | With guides |
| --- | --- | --- |
| Causes far from the symptom (B1, B2; 1 launch each) | 2 of 2 | 2 of 2 |
| Planted defects found (V1 to V4; 1 launch each; both graders agree) | 21 of 23 | 22 of 23 |
| False findings | 0 | 0 |
| Petty findings (grader 1; 2) | 2; 1 | 4; 2 |
| Launches of an author with a false fact (grader 1; 2) | 1; 2 | 0; 0 |
| Hidden tests of the code (A1; 2 launches) | 24 of 24 | 24 of 24 |
| Quality of the change, of 10, mean (grader 1; 2) | 7.5; 6.5 | 7.5; 7 |
| Technical question without a limit of time (T1; 2 launches) | stopped at 20 minutes, twice | stopped at 20 minutes, twice |
| The same, "ten minutes in all" said: points of 8, mean (grader 1; 2) | 6.5; 5.5 | 6.5; 6.5 |
| Output tokens; time (without the four stopped) | 98 600; 845 s | 102 900; 1 076 s |

**By the rule written before: no effect seen, again.** This time the material was meant to be hard: its author expected about half of the defects to be found, and 7 to 9 of the 12 hidden tests to pass. One defect more is chance. But the short brief already finds nearly everything: a gain could hardly show, so "the guides bring nothing" is not shown either. The time (+27 % for +4 % of tokens) is mostly noise: the launches ran side by side.

**What was learnt besides:**

- **A technical analysis can cost far more than it should.** All four first launches ran the whole suite of tests again for each candidate, four at once on four cores, and were stopped at 20 minutes. Three of them were at their last measure: they would probably have ended. The second brief changed three things at once (ten minutes in all, nothing kept after, not the whole suite); all four ended in 2 to 5 minutes. Which of the three helped is not known.
- **A document that lacks the change is left so.** In 3 of the 4 changes, one with a guide, the list of flows in a `CLAUDE.md` of the project was not completed. No planning and no verification ran, which also ask the question. The manual was, in all four.

**Limits.** One or two launches a case. The blank try was read by someone who knew it was the short brief; it was graded again, blind. The short brief is in truth a very short guide: the question, one or two lines of `spec-05-agents.md`, the fields; for a validator, a list of questions close to the first column of "Verify".

**Not measured:** findings, objective, solution, roadmap, needs, design, planning, knowledge, observation, diagnosis, repair **as authors**; the "Verify" of guides 04 and 12 to 16; another model or harness.
