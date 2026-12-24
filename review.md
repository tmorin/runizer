# Last review of the code

State: ae04f77f46573572
Serious findings still open: 0

Tenth reading of changes 3 to 9 of WP-01, not committed. Read last: the sentence `FORM_WINS` of `src/agents/brief.ts`, in the three briefs built. Before that: what the agents are told after the real trial (`src/agents/forms.ts`, `src/domain/run/verdict.ts`, `test/agents/brief.test.ts`), with the three briefs built and each part of their guides looked for in the forms. Before that: the line that drops the work (`git stash push --staged`) and what is said after the commit (`src/report/page.ts`, `src/engine/end.ts`, their tests). Before that: the corrections of the three serious findings of the sixth reading (`src/report/{page,index}.ts`, `src/engine/{work,end}.ts`, `src/workspace/commit.ts`, the guard of `afterCode` in `decide.ts`, their tests). Each of my inputs was played again with the false harness, in a copy, and every line of the pages typed, followed by a new `start`. Types and lint are green. The test files were run one by one, never the whole suite at once. Each break was made alone in a copy; the rows of the sixth reading are kept where the code did not change since.

## Broken on purpose

| Broken | Seen by |
| --- | --- |
| Tenth reading. `briefOf`: `FORM_WINS` taken out of the brief | the test "FM-40 what a guide asks to return in a field, the form names it too" |
| Ninth reading. `verdict.ts`: `harmless`, then `renamed`, not accepted | the test "FM-40 the example of each form is in its brief, and the script accepts it" |
| `forms.ts`: the sentence "A fact always has its `sources`" taken away; `D2` no longer comes from `E2`; `harmless` and `renamed` taken out of the example of the verification | **nothing** (the example still holds a fact with its sources; the sentence of the form still names the two keys) |
| Eighth reading. `afterwards`: `git stash push -- <names>` in the place of `--staged` | the tests "CG-B8 the lines of the page drop the work", "RN-72 a hook that changes a file and leaves it so" |
| `doCommit`: what changed beside is not written after the commit; the measures are counted among it | the test "RN-72 a hook that changes a file and leaves it so" |
| `doCommit`: what the tests have told already is told a second time | **nothing** |
| Seventh reading. `commit`: the files not compared again with those verified, after the commit | the test "RN-72 a hook that changes a file and leaves it so" |
| `afterwards`: `cp -a` in the place of `cp -an`; the second line, which gives the files back, taken away | the test "CG-85 the lines that drop the work" |
| `checksOf`: "and" in the place of "but" for a check that is not true any more; `sayContent`: the proof shown with its file again | the test "CG-C2 a check that was true and is not any more" |
| `firstOf`: no limit of size; `afterCode`: the guard of the names too long taken away | the test "RN-94 names too long to be listed" |
| `hidden`: always nothing | the test "CG-A0 a test known to pass, that the command for one test does not show" |
| `changedAfter`: the date of the content (`mtime`) | the test "CG-8B a file that git ignores is seen even with an old date" |
| Sixth reading. `told`: the marks of markdown are not escaped; "The author says:" taken away | the test "RN-70 the words of an agent stay words" |
| `checksOf`: the proof gives `see.test`, with its file; a check answered `no` is written `yes` | the tests "RN-70 the page says what was asked", "CG-07 CG-70" |
| `checksOf`: "it was before the change" never said; `state.accepted`: `before` left empty | the tests "RN-71", "CG-C2 a check that becomes true" |
| `afterwards`: a file removed is named to git all the same; `rm -r` of the folder of the run | the test "CG-85 the lines that drop the work" |
| `afterwards`: a name of `yours` that cannot be typed is typed all the same | **nothing** |
| `commitMessage`: the subject not passed through `shown`; `commit`: without `--cleanup=verbatim` | the test "CG-B8 a name that cannot be typed; CG-84" |
| `code.ts`: a subject of blanks accepted | the test "CG-84 a subject of blanks" |
| `commit`: the last line of the message not read again | the test "CG-84 a hook that takes away the last line" |
| `doCommit`: no unstage after the commit; the measures left in `.runizer/metrics/` after a refusal | the two tests "RN-72" of the hooks |
| `doTests`: `doOthers` not called; `doOthers`: no copy; the page: where the copies are not said | the test "CG-8A CG-88 a file of the human that the tests write over" |
| `doCompare`: no copy of the files of the human that the code changed | 3 tests of `end` and `code` |
| `doCompare`: `ignored` left empty; `ignoredSince`: answers nothing | the test "CG-8B what git ignores" |
| `decide.seenByTests`: no block when a check becomes true and no file changed | the test "CG-C2 a check that becomes true" |
| `decide.rightMissing`: always nothing; the adapter: the errors of the harness left out of `words` | the tests "CG-B9 a right missing", "CG-B9 HA-41" |
| `measuresOf`: no line of the verdict of the reader; `files_changed` left out; `finish`: no measures for a run that ends blocked | the tests "CG-70 CG-72 CG-73", "CG-07 CG-70" |
| `waitingIn`: a link accepted where the measures wait | the test "CG-07 what an agent puts where the measures wait" |

## Findings

| Severity | Place | What, and the smallest correction |
| --- | --- | --- |
| noted | `src/agents/brief.ts` `FORM_WINS`, `docs/spec/guides/` | Two small things left after the sentence. 1. It says "one key more, or one missing, and the script refuses", and the forms below say of `harmless`, `renamed` and `other_needs` that they "may be left out": write "or a key asked for missing". 2. It speaks of keys, not of values: the guide of the validator writes `cannot tell`, the form `cannot-tell`, and `"cannot tell"` is refused; a test check with `lasts` too. Correction: the same word in the guide; "a key or a value that the form does not show". |
| noted | `test/agents/brief.test.ts` | The test reads only the words "in `x`" of a guide: a part of a template without a key is seen by nothing. With `FORM_WINS` it no longer ends a run. |
| noted | `src/engine/end.ts` `doCommit` | A file that a hook puts in the commit is also said "left alone". Input: a hook `pre-commit` with `echo x > hooked.txt; git add hooked.txt`: the head says "a hook changed the commit, or its files, after they were verified: hooked.txt", and "Also" says "Changed by somebody else during the work, or by the tests; left alone: `hooked.txt`". Correction: leave `made.other` out of `rest`. |
| noted | `src/report/page.ts` `afterwards` | `git stash push --staged` asks for git 2.35 or later; no rule names a version of git, and nothing looks at it at the start. Correction: say it in the conditions of the start, or in the comment. |
| noted | `src/report/page.ts` `afterwards` | `cp -an` answers "warning: behavior of -n is non-portable and may change in future" (coreutils 9.4), and some versions end with an error when a file is kept: it is the last command, so nothing else stops. Say it in the comment, or `cp -a --update=none` when the tool has it. |
| noted | `src/engine/end.ts` `doCommit` (CG-07) | Left as it is, as decided: the measures of an older run without commit are lost when the run that carries them is dropped (run 1 blocked in the needs, run 2 done, "To drop it" typed). The page of run 2 does not say that its commit holds them. |
| noted | `src/engine/work.ts`, `src/domain/run/decide.ts` (CG-C2) | Left as it is, as decided: a change that needs a file that git ignores (`build/helper.js`) ends "Done." with a commit whose tests fail in a fresh clone; the reader and the page are told. |
| noted | `test/stories/` | No test sees a name of `yours` that cannot be typed (ESC in a file of the human that light-work changes) go in a line. |
| corrected | `src/agents/brief.ts` `FORM_WINS` (ninth reading) | Each brief says, just before its form, that the form wins and that a part without a key is left out: "Test command", "Advice kept", "List of the script". Nothing else in the three briefs says the contrary ("What is not in it is lost" agrees). |
| corrected | `src/agents/forms.ts` (real trial) | The form of light-work shows a fact `E` with its `sources`, and says that they are required; the example is accepted by the script. |
| corrected | `src/domain/run/verdict.ts`, `src/agents/forms.ts` (real trial) | `harmless` and `renamed` are accepted in the verdict, with or without them, and named in the form; they are kept with the result and nothing reads them, which the comment says. |
| corrected | `src/report/page.ts` `afterwards` (seventh reading) | A file that git follows, removed and not committed: `old.js` removed by light-work and the reader refuses; a hook that does `rm test/total.test.js`. The line typed works, the removal is in the stash, and a new `start` runs. |
| corrected | `src/engine/end.ts` `doCommit` (seventh reading, CG-88) | A hook that does `echo >> package.json`, or writes `other.txt`: the page says "left alone: `package.json`". |
| corrected | `src/report/page.ts` `checksOf`, `pageOf`, `afterwards` (sixth reading) | The three false sentences: "**no**, but it was before the change"; "Your files unknown to git were there at the start, and for the tests"; "What is not committed, git keeps aside (`git stash list`)", true with or without a commit. |
| corrected | `src/workspace/commit.ts` (sixth reading) | A hook that changes `src/total.js` and does not stage it: blocked, "a hook changed the commit, or its files", and the line typed puts the file in the stash; a new `start` runs. |
| corrected | `src/report/page.ts` `afterwards` (sixth reading) | `notes.txt` removed by light-work, put back by hand with one more hour, the two lines typed: the new text stays, the other file comes back. The line is now two whole lines, and simpler to read. |
| corrected | `src/report/index.ts` `sayContent` (sixth reading) | The screen says "looked for by the name of its test", and no file. |
| corrected | `src/engine/work.ts` `firstOf`, `decide.ts` `afterCode` (sixth reading) | 25 ignored files, or 4 files changed, under names of 3 000 characters: no defect any more; the run ends "Done.", or blocked "too long to be listed" with "drop them by hand". |
| corrected | `src/report/page.ts` `typed` (sixth reading) | `quoted` has one sense again. |
| corrected | `src/report/page.ts` `afterwards` (D) | The files of the human come back and the copies stay: `notes.txt` rewritten or removed by light-work. |
| corrected | `src/engine/end.ts`, `src/report/page.ts` (D) | The lines work after a hook that stages `src/total.js` or adds `hooked.txt`, and with a file removed that git does not follow. |
| corrected | `src/report/measures.ts`, `src/engine/end.ts` (D) | The measures hold the verdict of the reader (`launches: [L2]`, `by: L3`, three counts); a blocked run keeps its measures. |
| corrected | `src/report/page.ts` `checksOf` (E, F1) | The page says "the script saw a test pass that has this name", and no file. |
| corrected | `src/engine/work.ts` `doCompare`, `decide.ts` (E, F2) | A check that becomes true with no file changed, and a repository made inside, block; ignored files are told (noted above). |
| corrected | `src/engine/work.ts` `doOthers` (E, F3) | A file of the human that the tests write over is copied in `saved/T4`, and the page says where. |
| corrected | `src/report/page.ts` `afterwards` (E, F3b) | The lines no longer remove the copies. |
| corrected | `src/report/measures.ts` (E, F4) | The measures committed end with the line that begins the closing. |
| corrected | `src/report/words.ts` `told`, `code` (E, F5) | The texts of agents stay texts on the page; `did` is under "The author says:". |
| corrected | `src/domain/run/code.ts` `withWords` (E, F6) | A subject of blanks is refused: no commit without its last line. |
