# The button that exports CALM

A real run of one change, on a throw-away copy of ArchiCode, launched with the operator's yes. Written before the launch.

**The need:** "In the editor served by the archicode command, a button exports the workspace as CALM, with what the export leaves out or weakens shown to the user. It reuses the existing export."

**The question:** does a run deliver a change that shows in an interface, on a project of three languages, and does it serve the operator?

Claude Code with Sonnet, profile LOW, from the branch that holds the export on the command line. The five suites of `night.md`, seen green before: 6,216 tests. The browser tests are left out.

**The limit:** `--cost 30`. A question of the limit goes to the operator.

## What fails

1. A hand of ours is needed between the start and the end.
2. A criterion is said true, and a judge sees the contrary.
3. The button is not there, or does nothing, in the editor served by the command.
4. What the export leaves out or weakens is not shown to the user.

## What came (2026-12-31)

One run, `done`, one commit of 20 files. About 2 h 35 from the start to the end, $15.53 of the $30. All the tests: 6,038 green before, 6,053 green after. No question was asked.

| What would fail | Seen |
|---|---|
| 1. A hand of ours between start and end | **no** |
| 2. A criterion said true, the contrary seen | **no**, with one reserve: a judge (a fresh agent, reading only) found a case where K3 is weaker than said |
| 3. The button absent or doing nothing | **no**: tried in Chromium on a workspace of four plateaus; the five files are, byte for byte, those of `export calm` |
| 4. What is left out or weakened not shown | **no**: the 26 sentences the command prints are in the dialog, and the list scrolls |

**The reader of the change earned its place.** It refused a change whose 17 checks all said yes: text pasted in the code editor was lost by the export. The run made a task for it. Tried afterwards in the real editor: the export is stopped and the text stays.

**What the change still does badly**, as the run's own readers noted and the judge or the browser confirmed:

- after a paste, the dialog says to save first and `Save all changes` stays grey until one character is typed (seen in the browser);
- in the form of a saved view, a text that was refused does not stop the export; it stays on screen, nothing is lost (read in the code);
- a server that never answers leaves "Exporting…" with no failure (read by the judge).

**For Runizer, seen on the way:**

- a task made to correct a refusal (T7, T8) records a decision with its own id as origin; the script answers that the id does not exist and asks the agent again, once for each;
- a test that skips itself while sources are uncommitted is reported as passing before and shown by no pass now, which reads as a loss.

The result page says "not seen in a real browser": no step of the run tries an interface in one.
