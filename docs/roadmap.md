---
id: ROADMAP
type: plan
status: accepted
concern: In which order is the whole product made, and what can each version do?
---

# Roadmap

It covers the whole product (S-121), **the wave first** (S-157, S-161, S-163). The specifications say what; `spec/spec-09-scenarios.md` shows what a version can do: **a version is finished when its stories are played to their end** and `dev/dev-03-rules.md`, section 3, is held to. No date is given.

**How it is cut.** By slices that a human can use, never by piece of the program. The first version already goes from the need to the closing of a wave; each one after makes it stronger. A version that does not do something yet says so, and does something simpler and safe: it never pretends.

**Words.** What the specifications call "the first version" goes up to 0.7; what they mark **[later]** is 0.8. 1.0 comes last: it adds nothing to them, it opens Runizer to others. A step of a story that needs a later version is played as section 3 says.

## 1. The versions

| Version | What the human can do with it | Stories |
| --- | --- | --- |
| **0.1 A wave that goes to its end** | give a need, get it cut in runs, done one after the other, and closed, with the link from each demand to its proof. A run is light, or full: needs, design, planning, then tasks, each with its check. A run alone too | SC-03 but what is learnt |
| **0.2 The first use** | use it on a project without telling it how the tests are run; an assistant drives it from `--help` alone | SC-01 and SC-02 but what is learnt |
| **0.3 When it does not pass** | let it find another way by itself: try again, or change the plan | SC-05, and the last variant of SC-02 |
| **0.4 Stop and wait** | lose nothing: it goes on after any stop, asks what only the human knows, and waits for the answer | SC-06, SC-07, SC-10 and SC-11 but what section 3 says |
| **0.5 It lasts** | find the test command once; a real wave of a whole night, alone, with a limit of cost; the human is told | the ends of SC-01 and SC-06 |
| **0.6 A living project** | drive it from an assistant without a shell, and follow it on a screen; see it learn from one work to the next, and change its plan; use it on an old project whose tests are slow; what cannot be undone, only with a yes | SC-04 but for its step 3, SC-08, SC-12, the rest of SC-05 without its split |
| **0.7 Several at once** | install it from npm; see a hard choice measured before it is made; change several repositories; let runs go side by side | SC-14, SC-09, step 3 of SC-04 |
| **0.8 Pull requests** | pull requests, one branch by run, waves without commits | the variant of SC-03 |
| **1.0 For everybody** | install it without knowing its authors; files that later versions still read | all, but what is parked |

What is parked (section 4) has no version: SC-13, the split of SC-05, the wave made of a run alone in the last variant of SC-02, the last rows of SC-07 and, in step 7 of SC-01, the origin taken in. After, without a plan: other harnesses, other systems, by the community (S-90).

## 2. Three moments to decide

At each one the operator says "go on", or we stop and think.

| When | The question | With what |
| --- | --- | --- |
| **After 0.1** | Is a need well cut into runs, and followed to its end? | wave 1 of the real use (section 7) |
| **After 0.5** | Does a wave hold for hours, alone, and does its result serve? Does our own engine still suit (S-89)? | wave 2 of the real use |
| **After 0.6** | Does it serve on real, old projects, before it grows (0.7) and is opened to others? | the projects of the operator |

**What is judged:** how the change was carried, and what of it the project keeps, from the need to the proof; never the code against that of another tool (S-172).

## 3. What a version does while the rest is missing

A key of the settings that is not used yet is refused as unknown. A value of a key that is used, or a command, that asks for what is missing is refused, "not delivered yet" (CG-27).

| Missing | Until | Meanwhile |
| --- | --- | --- |
| A change of the plan other than a check, or a run added to repair a finished one | parked | the diagnosis asks, and no answer changes the plan: go on, or give up. What a run given up left is put back with a copy, those that depend on it are not started, the others go on, and the closing says what is reached |
| A silent agent (CG-16) | 0.5 | the human stops it by hand: `pause`, then `start` |
| What goes on beside a question | 0.7 | a question stops the work, and its files stay in the folder: every roadmap seen so far is a chain (S-185) |
| A message to the human | 0.5 | `start` ends and says it: whoever closed the conversation is not told |
| Waves without commits | 0.8 | `commit: never` is refused |
| A limit of cost | 0.5 | refused in the settings |
| Origin taken in, conflict repaired | parked | not taken in; the end says how many commits of the origin, as known on this machine, the work lacks (WV-47) |
| Skills of the project | parked | not listed; agents may still read them as files |
| Technical analysis | 0.7 | who chooses measures: the solution or the design, in its folder for tries (S-208) |
| Runs side by side | 0.7 | one after the other: neither lane nor what is shared outside the files is asked |
| A second repository | 0.7 | a need that must change two is refused, with the reason |

## 4. The work packages

One package is a set of small changes (DR-20), finished when its "Proof" is seen. They are made in this order, whatever their number.

| Id | Package | Holds | Proof |
| --- | --- | --- | --- |
| | **0.1 A wave that goes to its end** | | |
| WP-01 | **The skeleton that walks** (finished, `ana/ana-20261224-wp-01.md`) | `start --run`, the working process, the journal, a light run when all goes well, its commit, its page; the false harness | SC-02, `test` in the settings, once with the real Claude Code |
| WP-26 | **From the need to the roadmap** (finished, `ana/ana-20261224-wp-26.md`) | steps 1 to 5, their two reviews, the rounds and the profile; the statements and their links (CG-C1) | a real need is cut into runs that a fresh agent finds as good as those really made; a broken link is refused |
| WP-06 | **The full run** (finished, `ana/ana-20261225-wp-06.md`) | needs, design, planning, review, tasks each with its check, verification; the return to the code after a refusal | `start --run` with a need that is not light, with the false harness, then with the real one |
| WP-27 | **From the roadmap to the closing** (finished, `ana/ana-20261226-wp-27.md`) | the runs one after the other, each with its commit; what a run receives; observation of the criteria; the page, that shows the chain (`trace` waits, S-177) | SC-03 but what is learnt, with the real harness, on a project thrown away; an agent that weakens a test is caught (SC-11) |
| | **Decided: a need is well cut and followed, go on** (S-180) | | |
| | **0.2 The first use** | | |
| WP-28 | **The first use** (finished, `ana/ana-20261227-wp-28.md`) | the test command found, judged and tried; `--help` | SC-01 but what is learnt, driven by an assistant from `--help` alone |
| | **0.3 When it does not pass** | | |
| WP-05 | **Tests that prove** (finished, `ana/ana-20261227-wp-04.md`) | tests red at the start or unstable; tests that never end | a red, an unstable and an endless test are each named |
| WP-04 | **Another way** (finished, the same report) | diagnosis: `retry`, a check corrected, `ask`; two directions at most, the large model after the first `retry` (CG-32); chance plays the rules of the engine. Before the code, each way back of the tables of states goes through the diagnosis, or says why not: two were forgotten by S-158 (S-168) | SC-05, up to its third step and without its split |
| | **0.4 Stop and wait** | | |
| WP-02 | **Stop, and go on** (finished, `ana/ana-20261229-wp-02.md`) | one way to stop and one to go on: the lock, the work begun, the restore points, a program that dies, `pause`, `status`, what only has to be put right, a harness unavailable | killed at each kind of moment, it ends in the same way (DR-12); SC-06 |
| WP-11 | **It waits** (finished, `ana/ana-20261229-wp-02.md`) | questions, one at a time, `answer`, `close`, files changed by the human meanwhile | SC-07, SC-10, SC-11 |
| | **0.5 It lasts** | | |
| WP-13 | **It lasts for hours** (finished, `ana/ana-20261229-wp-13.md`, S-190) | the test command kept in knowledge; a limit of cost; the message to the human; a silent agent (CG-16) | a real wave of a whole night |
| | **To decide: does a wave hold?** | | |
| | **0.6 A living project** | | |
| WP-14 | **MCP server** (finished, `../spikes/trials/first-use/README.md`, step 4) | the same commands through another door | a run (SC-02) and a question driven by MCP |
| WP-20 | **To see** (finished, `../spikes/trials/first-use/README.md`, step 5) | `dashboard`, one page written when asked; the works side by side and the figures from one wave to the next wait | a wave of the false harness followed on the page (S-198) |
| WP-08 | **What is learnt** (S-200; its changes are made, its trial is good, SC-12 is played whole by the false harness, `check:all` is green on Node 24 and 26: finished) | items read, added, corrected, removed; retrospective; commands written by an agent | SC-12; the next run receives what this one learnt |
| WP-29 | **The plan changes** (in part, S-207; the split is WP-31; its changes are made and its trial is good: finished, `../spikes/trials/stuck/README.md`, step 4) | a commit that a hook of the project refuses goes to the diagnosis; the first line of its message can be corrected | the story of `spec-03`, section 12, where the hook refuses the commit; a real agent repairs what a hook refuses |
| WP-19 | **To measure before choosing** (in part, S-208; the analysis is WP-32; its change is made; its trial is played and does not answer, `../spikes/trials/measure.md`) | who chooses measures, in its folder for tries, and gives the command and the figures | a real design that must measure does it well alone |
| WP-16 | **Only the tests that serve** (S-210; its five changes are made, SC-08 is played whole by the false harness; its trial is good (`../spikes/trials/stuck/README.md`, step 5), and the two defects that it found are fixed: finished) | durations, partial or complete, clock, debt, which run broke a test, a run added to repair a finished one, one copy to look at tests, with `prepare` | SC-08, whole |
| WP-07 | **What cannot be undone** (S-211; its four changes are made: the action is named, the human types yes, before the first run of a wave, or allows or forbids it in the settings, and the script does it once, at the end of its run; its trial is good (`../spikes/trials/stuck/README.md`, step 6), and the three defects that it found are fixed: finished) | the question, the yes typed, as every answer that must be, the action done once, what is allowed or forbidden in advance | SC-04 but for its step 3 |
| | **0.6 is finished, without its use by the operator (S-221, `ana/ana-20270101-version-0-6.md`). To decide, before 0.7: does it serve on a real project?** | | |
| | **0.7 Several at once** | | |
| WP-30 | **On npm** (S-222, S-227; what can be made before the sending is made; the rest waits for the access of the operator to npm) | the package `@tmorin/runizer`: what it holds, its page, its versions; the first publication by the operator, the next ones by GitHub Actions (`dev/dev-02-stack.md`, section 3) | on a machine without the sources, `npm install -g @tmorin/runizer@<version>`, then SC-02 |
| WP-32 | **A hard choice is measured** (S-225) | the technical analysis, asked by the solution or the design, in a copy thrown away | SC-14 |
| WP-21 | **Several repositories** | a run changes one; locks, branches and tests of each | SC-09, its runs one after the other |
| WP-22 | **Runs side by side** | lanes, copies, joins; what goes on beside a question, and how its answer reaches a work that moves (S-12) | SC-09 |
| | **0.8 Pull requests** | | |
| WP-25 | **Pull requests and one branch by run** | what the specifications mark [later]; the choice of the working branch (`branch`, WV-80) | the variant of SC-03 |
| | **1.0 For everybody** | | |
| WP-24 | **For everybody** | forms that later versions still read (DR-24), licences (DR-26), security and contributions (DR-27), README, one file for those without Node | someone who does not know Runizer does SC-01 alone |

**Parked (S-196, S-207, S-208, S-229),** out of this order until a need shows:

| Id | Package | Holds | Proof |
| --- | --- | --- | --- |
| WP-15 | **The project moves** (in part: the end says what the origin holds that the work lacks, S-192, and `exit: push` pushes the branch of a reached work, S-193) | the fetch at the start and the warning that an earlier wave is not merged (WV-03, RN-A0); origin taken in, conflict repaired | SC-07, its last rows |
| WP-18 | **Skills of the project** | listed, named by the planning | the stories of `spec-05`, section 8 |
| WP-29 | **The plan changes,** the rest (S-207; what brings each part back: `ana/ana-20270101-version-0-6.md`) | the limits of a run changed: its expected result, its criteria, its form | a run stuck because the roadmap gave it too much, or too little, goes on |
| WP-31 | **A run too big** (S-225, S-229, S-230; its form, and what opens it again: `dev/version-0.7.md`, section 6) | a run cut in parts at its needs, before any code; a run alone that is cut becomes a wave | the split of SC-05; the last variant of SC-02 |
| WP-19 | **To measure before choosing,** the rest (S-208; what brings each part back: `ana/ana-20270101-version-0-6.md`) | the range of cost measured in the project, said at the start (CG-B7) | the range said holds the cost of the work |
| WP-23 | **OpenCode** | its adapter, and nothing else (PR-16); the simulated model written again to play the facts of `spec-08` (HA-02) | SC-13, then SC-02 and SC-03 with the real OpenCode |

Numbers no longer used: WP-09 (in WP-11), WP-10 (in WP-26, WP-27), WP-12 (in WP-04), WP-03 (in WP-02 and WP-13), WP-17 (in WP-05).

## 5. Rules for all the packages

- **A package begins with a real try** of what the one before delivered (S-152).
- **An activity enters with its hard case,** if it is one of the five of DR-17.
- **From 0.2 on, every version finds the test command** when nobody gave it (S-122).
- **Nothing is built for a later package,** except the forms of files: they are those of the specifications from the start, so that a journal or a measure stays readable.
- What is learnt in a package corrects the specifications before the next one starts.

## 6. Which requirement, in which version

Everything not named here is in 0.1. A requirement written here may be held to in part before, and one of 0.1 may name what comes later: section 3 says how. Checked by `spikes/trials/roadmap.py`.

| Version | Requirements |
| --- | --- |
| 0.2 | CG-A0, CG-AI |
| 0.3 | CG-50 to CG-56, CG-A7, CG-A8, CG-AG, RN-34, AG-13, AG-21, FM-56 |
| 0.4 | CG-19, CG-60, CG-61, CG-63, CG-64, CG-89, CG-90 to CG-93, CG-B4, CG-B9, WV-12, WV-13, RN-A4, EN-32, EN-34, EN-35, EN-37, EN-38 |
| 0.5 | CG-16, CG-6A to CG-6C, CG-75, KN-01, KN-03, KN-27 |
| 0.6 | CG-1A, RN-12, CG-67, CG-68, WV-26, WV-94, RN-04, RN-60 to RN-65, KN-02, KN-04, KN-10 to KN-13, KN-20 to KN-24, KN-26, KN-30 to KN-37, KN-40 to KN-44, KN-52 to KN-54, AG-25, AG-26, CG-65, CG-6F to CG-6H, WV-44, RN-35, RN-36, RN-45, RN-46, EN-36, CG-76, CG-82, CG-94, CG-95, CG-A1, CG-A3 to CG-A6, CG-A9, CG-AB, CG-AH, WV-52, WV-53, WV-62 to WV-64, WV-66, WV-81, KN-25, KN-38, KN-50, KN-51, KN-55, FM-55 |
| 0.7 | CG-62, WV-45, CG-8C to CG-8I, WV-60 (dependencies and lane only), WV-70 to WV-79, AG-27 to AG-29, EN-21 |
| 0.8 | CG-CC, RN-A5, WV-54, WV-80, WV-82, WV-83, WV-96 |
| Parked | RN-A6 (its wave: until then, such a need is refused, with the reason), WV-65, RN-03, RN-80 to RN-86, WV-03 (its fetch and its warning), WV-47 (but its count of commits, made), WV-48, WV-49, RN-A3, CG-B7 (its range of cost), AG-30 to AG-35, AG-37, AG-38, HA-21 |

## 7. The real use that goes with the work (S-165)

**The aim is a Runizer that is good at carrying a change, not a change of ArchiCode.** A true need is its test ground, so that it is made for what is met and not for what is supposed: a bridge between ArchiCode and CALM. The need, what is accepted and what fails are in `spikes/trials/calm/README.md`, written before the first launch. It suits: the official tool of CALM says yes or no, no agent has to; and the guides were not corrected on it.

| When | What is played on it | What it says of Runizer |
| --- | --- | --- |
| End of WP-26 | the roadmap of wave 1 | does it cut a need that it has never met as well as the operator did? **Yes, once** (`ana/ana-20261224-wp-26.md`) |
| WP-06 | its first run, alone, to the end | does a full run give what its checks promise, by a judge from outside? **In part: three promises of seven are kept partly. And why it was made so is not kept in the project** (`ana/ana-20261225-wp-06.md`) |
| WP-27, end of 0.1 | wave 1 without its way back, to its closing | does each demand lead to its proof, with no hand of ours, and can someone who only has the project find why each thing is there? **Yes for the chain, through three runs; but the wave was restarted once by our hand** (`ana/ana-20261226-wp-27.md`) |
| 0.2 | the start of a run, without the test command in the settings | does it find by itself two suites of tests, Java and JavaScript? **Yes, and two more; then 16 tests red because of the machine stopped it** (`ana/ana-20261227-wp-28.md`) |
| 0.3 | not played: two runs of the small shop, built to be stuck, in its place | does it find another way by itself? **Yes, twice of two; the start was prepared** (`ana/ana-20261227-wp-04.md`) |
| 0.5 | wave 2: links to decisions and rules, points of access | does a wave hold, alone, and does its result serve? |

**Played again as Runizer grows:** always the same need, from the same commit of ArchiCode, in a new copy. Each trial keeps the version of Runizer, the model, the roadmap or the change obtained, the time, the tokens, and what failed. Two trials of the same version differ too: one better result proves nothing, a defect that comes back does. The guides end up fitting a need played too often: before 1.0, another need, never seen, says whether they hold elsewhere.

**The least tokens for the most learnt.** Before each trial, one line says which question it answers and what each answer would change; without it, no trial. Then the cheapest that can answer: the false harness (no token); one step alone, on the accepted results kept from a trial before (one launch); a small need; the whole wave, at the end of a package only.

**What a trial is judged on (S-172):** a fresh agent receives a clone of the project obtained, nothing else, and answers with the place of each answer:

1. Why does this line exist? For three lines of the change, down to the words of the need.
2. Does each requirement, functional or not, have its proof, or is it said that it has none?
3. Would each proof fail if its promise were broken?
4. Which design was chosen, and what was set aside, and why?
5. What did the machine decide alone, and what did its readers refuse or leave open?
6. Can the next change start from there without asking anybody?

**Always in a copy; the result is not meant to enter ArchiCode.** What a trial shows is corrected in Runizer, never by hand in the result: a good bridge obtained with our help is a failure of the trial.
