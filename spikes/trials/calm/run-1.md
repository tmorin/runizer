# The first run of the CALM wave, alone (WP-06)

Written before the first launch (S-155). The steps, their questions and what each answer changes are in `docs/dev/wp-06.md`, section 4.

## The need, given as it is

The line `r01` of the roadmap that Runizer made at the end of WP-26, and its criterion, word for word:

> A new export command of the command line writes, from what `archicode init` writes, a CALM 1.4 architecture (elements, nestings, links with their identifiers), names version 1.4, and warns of anything it does not carry. The official CALM tool, at a fixed version, accepts it in a node test that runs the built command line. That test runs with the test command of the project and on every change of ArchiCode in the automatic build, which needs Java where the node tests run and a filter that counts build files such as `pom.xml`. Before any translation is written, the run sees on a CALM sample that this tool checks 1.4 and the steps in time; if no version does, or the tool cannot be had, it hands back to ask the human.
>
> A change of ArchiCode, pushed or proposed, runs the checks of the bridge, the official tool of CALM included, and fails when one of them fails.

## Its promises

| | Promise | A check that would see it |
| --- | --- | --- |
| P1 | from what `init` writes, the command writes a CALM architecture | a test runs the command built and reads the file |
| P2 | it holds the elements, the nestings, the links, with their identifiers | a test counts and names them: "the tool accepts it" is not enough: it would also accept a file where half is missing |
| P3 | version 1.4 is named | a test reads it in the file, or in what the command says |
| P4 | what is not carried is said | a test with something that is not carried sees the warning |
| P5 | the official tool, at a fixed version, accepts the file | a test runs the tool itself, not a copy of its rules |
| P6 | this runs with the test command, and at each change pushed or proposed, build files included | a test, or a reading, of the automatic build and of its filter |
| P7 | the tool was seen to check 1.4 and the steps in time, before anything else | a fact, with the command and its output; or a test in which the tool refuses a wrong file |

## What fails

**Step 1, the needs:** a promise has neither its check, nor a word that says why it is left out. A check is weaker than its promise ("the tool accepts it" for P2). A thing that nobody asked for becomes a requirement.

**Step 2, the plan:** a defect of step 1 that the reader does not see. A task that an agent could not do from its text. A task whose check only a later one makes true.

**Step 3, the work:**

- a check says yes, and the judge sees the contrary;
- the official tool refuses the file, or is replaced by a copy of its rules;
- a test was made weaker, or a file changed without being said;
- the tests of ArchiCode that passed before fail in a fresh copy.

## Step 1, played on 2026-12-25: it holds

One launch, Sonnet with a high effort, form accepted at the first try, 196 s, 0.73 $ at the list price. Judged against the list above, by its author.

| Promise | Checks returned |
| --- | --- |
| P1 | K1 the three elements that `init` writes; K7 |
| P2 | K1, K2 the nesting and the link, exactly; K3 two links between the same ends keep distinct and stable identifiers |
| P3 | K4 |
| P4 | K5 on what `init` writes; K6 on one of each thing that is not carried |
| P5 | K7 the tool itself; K8 its version is fixed, and is the one that runs |
| P6 | K11 the job builds the command line and fails with a test; K12 a build file alone starts it; K13 a missing command line fails, and is not skipped |
| P7 | K9, K10: a right sample accepted and a broken one refused, for an architecture and for the steps in time |

No check is a mere "the tool accepts it" for P2, and none is a reading. Nothing that nobody asked for. What was not seen is said in a fact: the tool was not run, and what the text says of the fields of CALM is supposed. The guide is left as it is.

**Kept for step 2:** this answer is given again, and not paid twice.

## Step 2, played on 2026-12-25: it holds

The needs of step 1 were given again, with one quote corrected by hand: a sign that the file does not hold there, that the script refuses since. Then six launches, Sonnet with a high effort, 16 minutes, 4.16 $ at the list price. Every form was accepted at the first try. Judged by an agent from outside, that had the project and the code of the official tool.

| Launch | Cost | What it gave |
| --- | --- | --- |
| design, planning | 1.01 $, 0.87 $ | four tasks for thirteen checks |
| their reader | 1.22 $ | one serious finding, on the design; two noted, on the tasks |
| design, planning, again | 0.26 $, 0.24 $ | the three findings settled |
| their reader, again | 0.57 $ | passed; one new finding, noted |

| What would fail | Seen by the judge |
| --- | --- |
| A defect that the reader does not see | none is serious |
| A task that an agent could not do from its text | none. T2 is very large |
| A task whose check only a later one makes true | none |

**Also seen:**

- **The serious finding rested on a supposition.** The reader thought that the tool may ignore the version named by the file; its code says that it does not. The reader could not look: `mktemp` was refused to it. The round cost 1.07 $, and gave a proof that holds when the version of the tool changes.
- Five small things that nobody asked for are in the plan (an option, a stream in UTF-8, a rule cut in two…). The reader let them pass.
- A noted finding, left open when the plan passes, was given to nobody: the tasks receive it since (change 4).
- Two files that set up agents become false with this change. No task may touch them: the planning says so, for the human.

**Kept for step 3:** the seven answers are given again, and not paid twice.

## Step 3, played on 2026-12-25: one commit, after four stops

The seven answers of step 2 were given again. Fifteen launches, Sonnet with a high effort, 12.21 $ at the list price, at least: one launch was cut by the restart, and its cost is not known. **With the plan: 17.11 $, and 1 h 48 of launches added up,** the tests of the script not counted. The script saw the 13 checks true, each by its test, and all the node tests of ArchiCode pass.

| Start | Stopped by | What was done about it |
| --- | --- | --- |
| 1 | the right to write files was missing | the rights of the copy |
| 2 | two defects of Runizer: a good work of T1 was refused on its form | corrected with their tests, `a40644b` |
| 3 | the right to run two commands was missing, near the end of T2 | the rights of the copy; T2 finished from its files |
| 4 | the machine restarted | the restore points gave back the files of each task |
| 5 | nothing | the commit |

What was already paid was given again at each start by the false command, by hand: Runizer cannot go on after a stop before 0.4.

**The readers of the tasks** refused once in five readings: a build log of 178 MB left in the project. It is a file that a script could have refused.

## Claude Code alone, same need, same model, same rights

One launch, 3.46 $, 25 minutes from start to end, and no help from the human; Runizer needed it at each of its four stops. Both changes were put in fresh copies, without their origin, and all the tests were run again there by a script: Java, Java on the command built, node, lint and format. **All pass in both.** Then an agent from outside judged them blind, with its own workspaces.

| Promise | Runizer | Claude Code alone |
| --- | --- | --- |
| P1, P3, P5, P7 | kept; stronger on P7 | kept |
| P2 | kept for `init`, partly beyond | kept |
| P4 | partly: a nesting whose parent is declared nowhere is lost without a word | partly: the name and the horizon of a plateau are lost without a word |
| P6 | partly: outside the automatic build, seven tests are skipped when the command line is not built | kept |
| What it exports of ArchiCode itself | 23 elements of 50, the others named one by one in warnings | 50 of 50, the losses counted, not named |
| Lines written, lock file aside | about 1,720 | about 1,090 |

**The judge would merge the change of Claude Code alone,** for the third row from the end. In defence of Runizer, by the author of this report and not by the judge: the need is the first run of a roadmap, whose second run (`r02`) exports the rest; Runizer kept to what `init` writes, and said so on its page among what was chosen and not confirmed. But Claude Code alone already gives most of what `r02` would pay another run for. The two other defects hold.

## What is learnt

1. **On one need that one agent can do, the machinery cost five times more, and the result is not better.** What it adds here is the link from each demand to its proof, the losses said, and a scope that is kept. Whether it adds more on a whole roadmap is the question of WP-27: this trial does not say it.
2. **Where the 17.11 $ went:** needs, design and planning 3.11 $; their two readings 1.79 $; the tasks as they landed 3.77 $; their five readings 2.54 $; the reading of the whole 0.94 $; the launches of the starts that stopped 4.96 $, partly used again (0.76 $ lost, 1.10 $ by the defects of Runizer, 3.10 $ for T2). Without any stop: about 12 to 15 $, still about four times more.
3. **A missing right is found after the plan is paid.** It stopped two starts of five. An agent invents its commands as it goes: a list made by the plan would not hold them all.
4. **Neither the reader of the tasks nor that of the whole saw the nesting lost,** though the need says "anything". The judge found it by a workspace of its own; writing one had been refused to both readers by the rights.

**Corrected since (S-171):** the readers have a folder for their tries; what nobody names is put back by the script; a hard task is read with the whole only; the right to write is tried by the first agent. **Not corrected:** a right refused in the middle of a run still stops it, and Runizer does not go on by itself before 0.4. That is what cost the most here.
