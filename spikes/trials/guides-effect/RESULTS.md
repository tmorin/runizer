# Do the guides help? Results, 2026-12-23

30 launches of the real Claude Code with Sonnet, none failed. Two graders (two stronger models), blind, by reading; hidden tests by script. Protocol and thresholds: `PROTOCOL.md`, written before.

| | Short brief | With guides |
| --- | --- | --- |
| Planted defects found and said serious (both graders) | 30 of 30 | 30 of 30 |
| False findings | 0 | 0 |
| The good change (V4) refused, on a true but unreachable defect | 1 of 2 | 1 of 2 |
| Petty findings on it (grader 1; grader 2) | 7; 5 | 3; 1 |
| Hidden tests | 40 of 40 | 40 of 40 |
| Points by reading of the code, of 20 (grader 1; 2) | 20; 18 | 20; 18 |
| Tests written for A1 | 4 and 4 | 8 and 8 |
| Points of the specification, of 10, mean (grader 1; 2) | 10; 9.8 | 9.3; 8.8 |
| Output tokens; time | 85 700; 566 s | 98 100; 645 s (+14 % each) |
| Length of the brief, by case | 1 600 to 8 900 characters | 6 500 to 18 200 |

**By the rule written before: no effect seen.** It is not "no effect":

- **The material was too easy.** The short brief already finds everything: a gain could not show. The planted defects were for a careful reader; the project holds in a few files.
- The short brief is not empty: it holds what `spec-05-agents.md` says in one line for each activity.
- The guides tried are those of commit `62ed06e`, before S-140 to S-142.

**Two hints, too few to conclude.** With guides, more edges tested and fewer petty findings. The lowest specification (8 or 8.5) came with a guide: asked to "just write the spec", it specified the writing of a document, and not the software; the short brief did not.

**Not measured:** cause, objective, solution, roadmap, knowledge, diagnosis, repair; a large project; another model.
