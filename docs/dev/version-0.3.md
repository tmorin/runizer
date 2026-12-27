---
id: PLAN-0.3
type: plan
status: accepted
concern: In which small changes does Runizer find another way when the work does not pass, and what is left out until it is missed?
---

# Version 0.3, when it does not pass

The plan of WP-05 and WP-04 (`../roadmap.md`, section 4). It is removed once the version is finished. The rules are in the specifications: this page only gives the order, what is seen, and what changes in them.

**At the end:** a project with red tests can be worked on. And a run that is stuck is no longer dropped at once: a fresh agent looks at why, and says "go on from there, in this other way", "this check is wrong", or "only the human can say".

## 1. What was really seen

| What stops a work | Seen in the trials |
| --- | --- |
| A test red before any change | **twice on ArchiCode, at the start:** a page of history missing in our copy (WP-27), the variables of the machine (0.2). Neither was a fault of ArchiCode, and both stopped all |
| A run stuck though nearly right | **once:** `r02` of the second wave, dropped with the run after it. Two repairs in place of one settled it since (S-179) |
| A document refused too often | once for what it said, in the steps of a wave; a third reading settled it since (S-166). Once for its form, given wrong twice: the first try of wave 1, 2.04 $ |
| A light run too big, a commit that the project refuses, a check that is wrong | never in a trial, but ordinary in any project |
| A run that must be cut in two, whose limits must change; a finished run at fault that another must repair | **never** |
| An unstable test, a test that never ends | not yet; the second leaves Runizer waiting for ever, with nobody told |

## 2. What changes in the design

Five choices go against what is written today. **They are accepted** (S-183).

**To be said first:** the one real run that a diagnosis would have saved is saved since by a second repair (S-179). This version rests more on prepared failures than the two before it. So the cheap try of step 1 comes before its code, and only what cannot be done without is built.

### Tests first, then the diagnosis

The roadmap puts WP-04 before WP-05. **The other way round:** red tests are what is met most, and until then no diagnosis is ever reached on such a project.

### The plan of the wave is not changed yet

The diagnosis keeps its three directions (S-158): `retry`, `replan`, `ask`. But of the four changes of a `replan`, **only `check`, a check corrected, is made now.** `split`, `scope` and `repair` (a run added) go to a new package, WP-29, "The plan changes", in 0.6.

| | All of it now, as written | `check` only |
| --- | --- | --- |
| Rules to build for WP-04 | 26 | 11 |
| New in the states | parts of a run, a run alone that becomes a wave, runs that wait for a run added, a second reader of requests | no new state: a run goes back to one of its phases, which only the reader of the plan can ask today |
| What is lost | | a run too big, or broken by an earlier one, is given up as today. The diagnosis answers `ask`, says in its words which change it would have made, and the page shows it |

**Why 0.6:** to know which run broke a test is of 0.6 (CG-A9), and "does a wave hold?" is asked just before, with waves where such cases have been counted. **Sooner if a trial meets one.** This goes back on a part of what S-158 and S-159 put in this step, not on the idea.

### A commit that the project refuses waits too

S-167 and S-168 put it here. **It goes to WP-29 with the rest:** never met, and the hardest to make, as the line that ends a run is written before its commit, which holds the journal (CG-03): a run `done` would have to come back (RN-04 says that it never does). An agent may also satisfy a hook by making it quiet. Until then, as today: the run is given up, its work is kept, and the page gives the message of the hook.

### Simpler limits

| Written today | Instead |
| --- | --- |
| One `retry` for each subject, one `check` for each, and the human after three directions "without a task or a check that passes for the first time"; the script computes the subject (CG-53, FM-56) | **two directions in all** for a run, two for the steps of a wave, whatever they are; a check refused by its reader is one. Nothing to compute. So a run costs at most three times what it costs today when it is given up |
| A loop also stops when "it no longer progresses" (CG-41) | **removed.** With two or three tries the maximum is there at once, and S-166 shows that the third is worth it |
| The failing test is run again alone; an unstable one repaired is proven by ten passes (CG-A7) | **the suites that have a red test are run once more, whole:** one Java test of ArchiCode alone takes from 22 s to the time of its whole suite, by the way that was found to run it: 16 red tests cost more than one more pass. The ten passes wait until somebody asks to repair an unstable test |
| A test that never ends is stopped at three times what is expected; without a known duration, after 30 minutes without output nor processor, or 24 hours (CG-AG) | three times the last pass of the same kind, **never less than ten minutes; the first time, two hours.** No look at the processor. A suite of more than two hours cannot serve before 0.6 anyway |
| One task for each test of the list that the run must repair (CG-A8) | no task of its own: a test already red is repaired only when a check of the run names it |

### The old model of the engine is not played again

The roadmap asks to play `spikes/trials/engine/` again on the new tables. It is a copy of the rules, older than the code. **Instead, chance plays the real `decide` and `evolve`:** agents that refuse, hand back or fail at random, or always. It begins with change 2. Each work must end, within its limits, and never with a commit that no reader accepted. The old model stays for the lanes (0.7).

## 3. The changes, in order

One change, one reading by a fresh agent, one commit (DR-20, DR-21). The program works after each one.

| # | Change | Main rules | Seen when |
| --- | --- | --- | --- |
| 0 | **A try before the code, with the real harness:** the diagnosis alone, on real and prepared failures (section 5, step 1) | S-152 | it gives the direction that a judge would give |
| 1 | **A pass that never ends is stopped,** and named: which suite, how long, its last words | CG-AG | a suite that sleeps is stopped, and nothing of it is left running |
| 2 | **Tests already red do not stop the work.** At the start, the suites that have red tests are run once more: red twice, **already red**; else **unstable**. Both are listed, shown at the start and on the page, and given to the authors and the readers. Each suite must still show one test that passes. A suite that cannot run, or that names no test, still stops all | CG-A7, CG-A8, WP-28 | a project with one red and one unstable test gets its change |
| 3 | **At each verification, only what is newly red counts.** No second pass here. A test of the list proves no check, unless it was red and the run is there to repair it. **A test that was green at the start and is now red counts against the run,** and so does a new one: the run under way is the one (roadmap, section 3). A test that was red and passes is said | CG-A7, CG-A8, RN-50 | a test broken by the run, or made unstable by it, is still caught beside sixteen old red ones; a check whose test is unstable is refused at the needs |
| 4 | **The diagnosis, and `retry`,** in a run. Where a run is given up today for a cause of its own work, a fresh agent receives all that was refused and returns a direction. `retry` names the phase where the work goes on, and what will be different; it upholds or closes each open finding; **what it closes goes to the next reader, who may open it again** (CG-42), and is on the page. First, each way back of the tables of states is looked at: through the diagnosis, or why not (S-168). From the code back to a document, the work is kept as advice and the files are put back. The large model for the authors, the first time | CG-50, CG-51, CG-53, CG-54, CG-32, RN-34, AG-13, AG-21, FM-56 | step 3 of SC-05, but its split; a light run too big goes on as a full one; chance plays 10 000 runs, and all end |
| 5 | **A check that is wrong.** `replan`, `check`: back to the needs, with what is wrong in it. The review of the plan receives the old check beside the new one, and says if it is weaker than its requirement: one that can pass is always weaker than one that nothing can. Refused: it is done again like the rest of the plan; still refused, the diagnosis is asked once more, without this direction (simpler than planned: no other loop) | CG-52, CG-55, RN-33 | a check made weaker is refused; one that nothing could pass is corrected |
| 6 | **The steps of a wave.** A `retry` goes to one of the steps 1 to 5 | CG-32, CG-53 | a roadmap refused three times is made again from the solution |
| 7 | **`ask`, and no diagnosis at all:** no question can be asked before 0.4. The run is given up as today, with the question, its options and the advice on the page. The same when the diagnosis gives nothing twice | CG-56 | the page says what the human must decide, in one sentence. **Nothing was left to do after 4 and 6:** the same rules serve a run and the steps |

**The hardest is change 4:** coming back from the code to a document undoes files, in the folder of the human.

## 4. What is made simpler, or put aside

| What | Then |
| --- | --- |
| The list of causes that are "of the run itself", kept apart in the wave to know if the next run may start | one list, that says when the diagnosis is launched; the wave asks the same one. A form given wrong twice, or no result twice, is on it |
| CG-41, the ten passes of CG-A7, the processor of CG-AG, the subject and the "progress" of CG-53 | removed. For 0.4, EN-51 will have to say by itself when a question comes back |
| WV-60, WV-62 to WV-66, RN-03, RN-80 to RN-86; RN-72 for its part on the diagnosis | WP-29, in 0.6 |
| The list of tests kept from one wave to the next | 0.6, as today: made again at each start |

**Corrected with it in the specifications:** CG-32, CG-40, CG-41, CG-52, CG-53, CG-55, CG-A7 to CG-A9, CG-AG, FM-56, RN-72, RN-91 (its sentence "until 0.3"); sections 7 and 15 of spec-01, section 7 of spec-07; the tables of the states of a run and of a wave; guide 14 (the directions not allowed yet); SC-05 and SC-08 by their steps that wait. In the roadmap, sections 3, 4 and 6, and the proof of WP-04.

## 5. The real trials (S-165)

With Claude Code and Sonnet, in copies thrown away. **10 $ supposed in all, stopped at 15 $. The agreement of the operator is asked before each step that is paid.** Everything else is seen with the false harness, for nothing.

| Step | The question | What is played | Price supposed | What the answer changes |
| --- | --- | --- | --- | --- |
| **1. Before the code** | does the diagnosis see the true cause? | the agent alone, six times: `r02` as it was when it was dropped, a light run too big, a roadmap refused three times, a check that nothing can pass, a check that is right but disturbs, a guess that only the human can make. The direction expected is written before | 6 launches, 3 $ | the guide and the form, before they are coded |
| **2. After change 3** | does a project with red tests get its change? | a small run on the shop, with one red test and one unstable | 4 launches, 1 $ | what agents do of tests already red |
| **3. At the end** | does it find another way by itself? | two runs on the shop, built to be stuck: one that seems light and is not, one whose first design cannot pass its check | about 20 launches, 6 $ | the answer of the roadmap, section 7 |

**Step 1 is played** (`spikes/trials/stuck/README.md`): six directions of six as expected, 1.00 $.

**Step 2 is played** (same page): the change is committed, the two old tests are untouched and said on the page, 0.76 $.

**Step 3 is played** (same page): both runs finish by themselves, 1.84 $.

**What fails, written before the first launch:**

- a test broken by the run is taken for an old red one;
- a `retry` gives the same work again, in other words;
- a check is made weaker, and its reader accepts it;
- a finding that is true is closed to go on, and the page does not say it;
- a run costs more than twice what it had cost when it was stuck, and is given up all the same.

## 6. What could go wrong

| Risk | Then |
| --- | --- |
| Most tests are red because the machine is not ready, and the work goes on over them | their number and names are the first thing shown; a suite where nothing passes stops all. **Accepted:** beyond that, the script cannot tell a red project from a machine that lacks something |
| A run makes worse a test that was already red | not seen by the script: a red test says nothing more. Its reader has the list |
| The second pass doubles the time of the tests on a project with red ones | only at the start, and only for the suites that have red ones |
| A test unstable from before was green by luck at the start, then red at the verification | it counts against the run, wrongly: a repair is asked for, then the diagnosis sees it. Accepted: the contrary would hide what a run breaks |
| The diagnosis is one more agent to pay for nothing | launched only where a run is dropped today; the one run dropped was worth 14 $ |

## 7. The version is finished when

1. The checks are green, with Node 24 and 26. Each requirement named in section 3 has its test (DR-11).
2. The three trials are played, and nothing of section 5 fails. What failed and was corrected is said.
3. A fresh agent has tried to have false work accepted through the new ways: a test broken and hidden among the old red ones, a check made weaker, a true finding closed. One round; no serious finding remains.
4. What was learnt has corrected the specifications, and is in the report, with its cost, the lines of `src` before (8,945) and after, and what was removed.
