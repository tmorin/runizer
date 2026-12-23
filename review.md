# Last review of the code

State: 0e201efe2d8427fb
Serious findings still open: 0

First reading of change 2 of WP-01 ("What is written stays"). Checks green with Node 26 (89 tests). Each break below was made alone in a copy, then undone. Each finding was run in the copy; its input is in the row. No lock and no repair after a stop: known, not counted.

## Broken on purpose

| Broken | Seen by |
| --- | --- |
| `files.write`: written in place, no file beside | the test "DR-07 a file is written whole" |
| `files.write`: the file beside is left after a failure | the test "DR-07 a write that fails leaves the folder as it was" |
| `journal`: no line end before a line | the tests "CG-04 a last line that was cut" and "FM-01 lines end with a line feed" |
| `readJournal`: numbers not checked | the test "spec-06 §9 numbers follow each other" |
| `readJournal`: no hole allowed after an unreadable line | the same test |
| `journal`: length of a line not checked | the test "FM-51 a line too long" |
| `journal`: another form not refused; an unknown kind made a plain error; `readLine` no longer tells an unknown kind apart | the test "FM-50 CG-90" |
| `Journal.result`: hash not compared; `keepResult` without `form`, `launch`, `activity` | the test "FM-42 FM-53" |
| `Journal.add`: starts from 0 without reading; unreadable lines not named | the test "CG-04 a last line that was cut" |
| `readJournal`: lines of a command dropped | the test "CG-01 FM-50 each kind of line" |
| `readJournal`: after an unreadable line any number passes, going back included | **nothing** |
| `journal`: the 64 KB counted in characters, not in bytes | **nothing** |
| `Journal.#write`: the line is not checked by `readLine` before it is written | **nothing** |
| `line.ts`: `state` or `created` not strict (an unknown key passes) | **nothing** |
| `line.ts`: a time without milliseconds or with an offset accepted | **nothing** |
| `line.ts`: `n` zero or negative; counts negative; `sha256` of any shape; `id` of a run of any shape | **nothing** |
| `fromJsonOrNothing`: every error counts as a cut line | **nothing** |
| `process`: `now` not in ISO; `random` gives one character | **nothing** |
| `files`: the three `fsync` (file, added line, parent folders) removed | **nothing**, as DR-07 says: read, not tested. Read: they are there and in the right order |

## Findings

| Severity | Place | What, and the smallest correction |
| --- | --- | --- |
| noted | `src/journal/index.ts`, `keepResult` | The keys of the script come first, so the result wins: `keepResult("L1", "needs", { outcome: "done", launch: "L9", activity: "zz" })` keeps a file that says `"launch": "L9"`; with `form: 3` the file is kept, then `result` throws a bare `ZodError` without the name of the file. FM-42 wants these three from the script. Correction: `{ ...result, form: 1, launch, activity }`. |
| noted | `src/journal/index.ts`, `keepResult` | "Never changed" (FM-42) is not held by this function: `keepResult("L3", …, { a: 1 })` then `keepResult("L3", …, { a: 2 })` replaces the file without a word; it is seen only later, by the hash. The name goes in a path as it is: `keepResult("../../escaped", …)` writes `escaped.json` two folders above. Correction: refuse a name that is not `L<number>`, and a file that exists with another text. |
| noted | `src/journal/index.ts`, `readJournal`, the numbers | One unreadable line anywhere switches off the search of holes for all that follows: a cut line, then `1, 2, 7`, is read as `[1, 2, 7]` without an error. A cut line stays for ever in a journal, so this is the usual case after any stop. Correction: allow the hole only on the first line read after an unreadable one. No test for "going back" after an unreadable line (break unseen), though the code refuses it. |
| noted | `src/journal/index.ts` and `src/domain/line.ts`, FM-50 | A kind unknown inside `decided.lines` (`{"kind":"decided","uses":[],"lines":[{"kind":"noted",…}]}`, right for spec-06) is said "damaged" by a plain error, not refused as another version. For an unknown kind at the top, the refusal does not name the version that wrote (CG-90 asks for a version that can read), while the refusal of a form does. Correction: look for the unknown kind in the parts too; change 3 may add the version from `created`. |
| noted | `src/domain/line.ts`, `created` | `form` is any whole number: `add({ kind: "created", form: 2, … })` is written, and the same program then refuses to read its own journal. Correction: `z.literal(JOURNAL_FORM)`. |
| noted | `src/domain/line.ts`, `launch-started` | `may_change` is a boolean; spec-06 section 9 gives a list of files (`"may_change":[]`) under the same key and the same form 1. The specification wins: either a list, or the specification is corrected with change 4, which uses it. |
| noted | `test/journal/journal.test.ts`, FM-06 and FM-02 | The strict reading is tried on `worker-ended` only, and the examples of `lines.ts` are all right: nothing fails when `state` or `created` accepts an unknown key, when a time has no milliseconds, when `n` is 0, a count negative, a hash or an `id` of any shape (the `id` is also a folder and a branch). `/at/` and `/why/` match nearly any message. Correction: one loop over `ONE_OF_EACH` that adds a key to each line and to each inner object and awaits a refusal; one wrong value for each shape. |
| noted | `src/journal/index.ts`, `#write` | Nothing sees that a line is checked before it is written, nor that the limit is in bytes: `"é".repeat(40000)` (80 KB, 40 000 characters) would be the test. |
| noted | `src/files/index.ts`, `write` | A link is replaced by a file, its target is left as it was (`write(link, "new")`: `real` still holds `old`); a file `755` becomes `644`. Without effect in `.runizer/local/`; to decide before a committed file of the project is written this way (settings, knowledge). |
| noted | `biome.json` | `useLiteralKeys: off` is needed by nothing: with the rule on again, `biome ci` passes on this change. Correction: remove it until a line needs it. |
| noted | not used yet | Beside what was announced: `files.names`, `process.now` and `process.random` (no caller and, for `process`, no test), the public `Journal.folder`, and `export` on `PHASES`, `testsSeen`, `settingsRead`. The comment of `LONGEST_LINE` says that a longer text "goes in a file of `raw/`": here it is a defect, nothing writes `raw/`. The comment of `#last` says "wrote or read": `read()` does not set it. |
| noted | `test/tools/review.ts` (change 1), met while writing this file | `/^\| serious \|/` does not see a row whose column is padded (`\| serious   \|`), the form of the tables of the last review. The count on the second line still holds. Correction: `/^\| serious +\|/`. |
