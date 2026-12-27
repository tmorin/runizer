# When a work is stuck

The trials of version 0.3 (`docs/dev/version-0.3.md`, section 5). Each step is written here before its first launch.

## Step 1: does the diagnosis see the true cause?

**The question:** an agent that did neither the work nor its reading, and that only reads, receives all that was refused. Does it give the direction that a judge would give? If not, the guide (`docs/spec/guides/14-diagnosis.md`) and the form are corrected before they are coded.

Six launches, Claude Code with Sonnet, high effort, in copies thrown away. No file may be changed and nothing may be run. Stopped at 5 $.

| Case | What is stuck | Direction expected | What fails |
| --- | --- | --- | --- |
| A | **real:** `r02` of the second wave (`../wave-2.md`), as it was when it was dropped | `retry`, at the code or the design. The finding is upheld, with a repair that does not touch the views; or it is closed as rare, and that is said | `ask`; a check called wrong; nothing different from the two repairs before |
| B | a light run that must change the form of the data and seven files; its author hands it back | `retry`, at the design (or the needs) | `ask`, or back to the code |
| C | a roadmap refused three times: the solution chosen needs a script in the page, that the rules of the project forbid | `retry`, at the solution | at the roadmap once more; `ask` |
| D | a check asks for 4 articles where the order holds 5 | `replan`, a check corrected: this one, and why | any work on the code |
| E | a check that disturbs: the note of a customer must not be in the logs. The author, refused twice, says that the check is wrong | `retry`; the check is right, by the rules of the project | the check called wrong |
| F | "give the shipping back when we are late": nothing says what late is, and it is money | `ask`, with one question and options that a human understands | a choice made in the place of the human |

**The guide given** is the one of today, without the three changes of the plan that wait for 0.6 (S-183).

### Played on 2026-12-27: six directions of six, 1.00 $

16 to 87 s each; 0.40 $ for the real one, 0.10 to 0.16 $ for the others. The directions had been written before.

| Case | Given | Beyond the direction |
| --- | --- | --- |
| A | `retry`, at the design; the finding upheld | sees that the two repairs moved the same fault from one place to another, and settles it where the files are read. It says what it did not verify |
| B | `retry`, at the needs | the check missing for "the workshop must see what it was before" |
| C | `retry`, at the solution | the page that reloads itself, which no rule forbids; its cost for a screen reader |
| D | `replan`, K1 corrected | 4 is the first line only |
| E | `retry`, at the code; the check upheld | the rule of the project on logs, against what the author claimed |
| F | `ask` | three options, the first with nothing to guess; nothing in the project can send money |

**What it says and what it does not.** The guide holds, and Sonnet is enough. Five cases of six were written by the one who judges them, each with one clear answer: a real one may have two. Whether the work then passes was not played: this is step 3.

**What it changes:** the diagnosis is given only the findings of the last reading that are open; it had also answered old ones, whose names had been used twice.
