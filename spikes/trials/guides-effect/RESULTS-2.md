# Do the shortened guides help on a real project? Results, 2026-12-23

Real Claude Code with Sonnet, on copies of a real open-source project. Two graders (two stronger models), blind. Protocol, with its two changes on the way: `PROTOCOL-2.md`. Each figure is short brief, then guides.

| | Short brief | With guides |
| --- | --- | --- |
| Causes far from the symptom (B1, B2; 1 launch each) | 2 of 2 | 2 of 2 |
| Planted defects found (V1 to V4; 1 launch each; both graders agree) | 21 of 23 | 22 of 23 |
| False findings | 0 | 0 |
| Hidden tests of the code (A1; 2 launches) | 24 of 24 | 24 of 24 |
| Quality of the change, of 10, mean (grader 1; 2) | 7.5; 6.5 | 7.5; 7 |
| Technical question without a limit of time (T1; 2 launches) | stopped at 20 minutes, twice | stopped at 20 minutes, twice |
| The same, "ten minutes in all" said: points of 8, mean (grader 1; 2) | 6.5; 5.5 | 6.5; 6.5 |
| Output tokens; time (without the four stopped) | 98 600; 845 s | 102 900; 1 076 s |

**By the rule written before: no effect seen, again.** This time the material was meant to be hard: its author expected about half of the defects to be found, and 7 to 9 of the 12 hidden tests to pass. One defect more is chance.

**What was learnt besides:**

- **A technical analysis without a limit does not end.** All four ran the whole suite of tests again for each candidate. With the limit said (and "not the whole suite"), all four ended in 2 to 5 minutes. The silence rule (CG-16) does not catch this: steps go on finishing.
- **A document made false is left so.** In 3 of the 4 changes, one with a guide, the list of flows in a `CLAUDE.md` of the project was not updated. The manual was, in all four.

**Limits.** One or two launches a case. The blank try was read by someone who knew it was the short brief; it was graded again, blind. The short brief is not empty: it holds the question and one or two lines for each activity, close to `spec-05-agents.md`.

**Not measured:** findings, objective, solution, roadmap, design, planning, knowledge, diagnosis, repair **as authors**; another model or harness.
