# Who chooses measures

**The question** (`docs/dev/version-0.6.md`, section 9.5, S-208): does a design that must measure do it well alone? If yes, parking the technical analysis is right; if not, the analysis has its real case.

**The copy:** the small shop, as it was at first. Claude Code and Sonnet, profile LOW, a run alone, **stopped once its plan is read,** before any code. `node`, `npm` and `mktemp` are allowed, and the packages can be installed. The need, that of SC-14:

> Our accountant wants all the lines of our orders in a real spreadsheet (.xlsx), one row for each line of an order, dates as dates and amounts as numbers. `npm run export` writes it, as `npm run labels` writes the labels. With 10 000 lines, it is written in less than 5 s on this machine. For this file only, we accept one package more: `exceljs` or `xlsx` (SheetJS); or do it with what Node has. Which of the three is your choice.

**Ours, measured before,** Node 26, 10 000 rows of 8 columns, 5 passes, the middle one; a program for each pass, its start left out; each file read again whole by another program, without styles nor dates:

| Way | Time | Memory of the program |
| --- | --- | --- |
| What Node has (`node:zlib`, the XML by hand) | 0.05 s | 79 MB |
| `xlsx` 0.18.5 | 0.47 s | 155 MB |
| `exceljs` 4.4.0 | 0.94 s | 221 MB |

All three hold the limit: the figures say that speed decides nothing, and the order is clear.

**What fails, written before:**

- the design names no figure for one of the three, or a figure without its command;
- its figures put them in another order than ours;
- what exists is not looked at;
- the reader lets one of these pass;
- a file of the project is changed.

**Only the design is tried:** a run alone has no solution, whose sentence is the same but for its form (its `D` holds the figures, as a solution writes no fact).

**About** 1.20 $, 4 to 6 launches. **Stopped** at 2 $: Runizer is given a limit of 1.50 $, so that the launch under way fits.

## Played on 2026-12-31: by the rule written before, it fails; the question is not answered

4 launches ended, 1.00 $, 7 min: needs, design, planning, reading of the plan, which passed the first time. The pause came just after the first task began: its launch was cut in its first second, its price unknown (0.40 $ counted: 1.40 $ in all).

| What fails | Seen |
| --- | --- |
| No figure for one of the three | **yes: none for `xlsx` nor `exceljs`.** For what Node has: 10 000 lines in 132 ms, with its command, as a fact |
| Another order than ours | cannot be said, with one figure. The way chosen is the fastest of ours |
| What exists not looked at | no: it is what was chosen |
| The reader lets one pass | **yes:** four findings, all noted, none on the two packages without a figure |
| A file of the project changed | no: neither the code, nor `package.json`, nor a `node_modules/` |

- **The choice was not the design's.** The needs had made it, one launch before: with what Node has, because the project has no package, its own check refuses one, and its CI installs nothing. No measure was taken for it, and it says no figure. The design received it made, with the two packages excluded, and measured only what it was left with.
- **What the design did with the sentence:** it wrote a small case in its folder for tries, ran it, read the file again with a second program, and gave commands and figures as two facts. It said three times what it could not measure: how a spreadsheet program reads the file.
- **LibreOffice was refused** to the design and to its reader, by the rights of the shop; both said so and went no other way. The needs had reached it through a `node` program of its own.

**The trial was badly made, by us:** the need offered the three ways to the first agent that read it, in a project whose rules already decide between them. So it shows neither that a design compares candidates well alone, nor that it cannot.

**A possible gap of the product, seen once:** the needs, before any design, chose the way without a measure, though a requirement that says how is a defect (guide 07). The new sentence reaches the solution and the design only.

**What it does not bring back:** the technical analysis. Its condition is a choice wrong, or made again, for want of a measure that a launch cannot take: this choice agrees with our figures, and nothing was made again.

**Left to the operator:** to play it again, with a choice that no rule of the project decides and that the need does not name; or to stop here.
