---
id: ANA-20261222-WAVE-IN-DETAIL
type: analysis
status: draft
authority: decision-support
concern: What does each step of a wave receive, do, hand over and decide?
viewpoint: Business Process Cooperation
---

# The wave, step by step

Second step of the restarted design. It details the seven steps of the wave fixed with the operator on 2026-12-22, starting
from `ana-20261222-human-value-stream.md` (sections 6 and 7). It stays above the application: no command, file format or tool
is chosen here.

## 1. What is settled

The operator's decisions of 2026-12-22. They take precedence over the value stream analysis where the two differ.

| # | Decision |
| --- | --- |
| S-1 | The wave has seven steps: findings, diagnosis, objective, solution, roadmap, supervision of the runs, closing |
| S-2 | A run has seven phases: needs, design, planning, code, verification, retrospective, closing. Runs follow one another; none restarts |
| S-3 | Knowledge is not a step. It is shared: the wave and the runs read it and add to it |
| S-4 | A run writes knowledge in its retrospective, the wave at its closing, and nowhere else |
| S-5 | Verified facts enter knowledge alone, with their evidence. A rule that guides the agents is proposed at the closing, and the human accepts it |
| S-6 | By default Runizer stops before launching the runs. It does not when asked from the start to go to the end |
| S-7 | Once the runs are launched, the roadmap no longer moves. If it proves wrong, the run blocks, says why, and the human decides |
| S-8 | A blocked run stops only the runs that depend on it |
| S-9 | One run at a time |
| S-10 | A small job is a run alone, without a wave |
| S-11 | Two stops before the runs: the human chooses the objective and the solution, then launches |
| S-12 | The human is told at once about a blocked run, and asked to answer only when nothing else can move |
| S-13 | A wave whose objective is not reached closes and says so. The gap is a new need; the wave never adds runs to itself |
| S-14 | "Go to the end" also keeps the recommended solution, and still stops before what cannot be undone |
| S-15 | Runizer is above all an autonomous solution |

S-15 came after S-6 and S-11 and questions their default: see Q-5.

The operator also accepted sections 2 to 5 as the base of the wave.

## 2. Three places for what is written

| Place | Holds | Lives |
| --- | --- | --- |
| **Wave file** | findings, diagnosis, objective, solution, roadmap, progress, advice to the next runs | as long as the wave, then archived |
| **Run file** | what the run needs, designs, does and proves | as long as the run, then archived |
| **Knowledge** | what stays true after the wave: facts, decisions, rules | with the project, in its own files, under git |

A hypothesis of the diagnosis stays in the wave file. It becomes knowledge only once proven, at the closing.

## 3. The steps

Each step starts from the written result of the previous one, never from the memory of a conversation. A wave can therefore
stop after any step and resume at the next.

**What section 1 does not say is proposed here.** (Q-n) marks what section 6 asks the operator.

**Going back.** Before the launch, the human may reopen any step; the steps after it are redone. At any time, they may close the
wave, even while runs are moving: the current run stops, and the closing says what is missing.

### 3.1 Findings: what do we see?

- **Receives:** the human's words (a need, an intention, a problem, an opportunity, an architecture to reach), and knowledge.
- **Does:** gathers facts in the code, the documents and the history. Keeps facts apart from opinions.
- **Hands over:** a short list of facts, each with its evidence, and what could not be observed.
- **Done when:** each fact can be checked by someone else.
- **Stops if:** the facts contradict the need (it is already met, or the problem does not show). The human then decides.

### 3.2 Diagnosis: why?

- **Receives:** the facts.
- **Does:** looks for the cause, and tries to prove it wrong. For an opportunity or a target architecture there is no cause to
  find: it shows what prevents the gain today, or the gap to the target.
- **Hands over:** the cause and how it was shown; the causes ruled out.
- **Done when:** the cause explains the facts, and something observable supports it.
- **Stops if:** the cause cannot be shown. The next wave or run is then an investigation, not a fix.

### 3.3 Objective: what will be true once it is done?

- **Receives:** the need and the diagnosis.
- **Does:** writes a state, not an activity. Says how it will be observed, and what is left out.
- **Hands over:** the objective, the way to observe it, the starting value where there is one, the exclusions.
- **Done when:** the observation has been tried on today's project, and gives "not yet", or cannot be tried yet for
  a stated reason (the thing to observe does not exist).
- **Stops if:** nothing can observe the objective, or it holds several objectives: it is then several waves.

### 3.4 Solution: how do we get there?

- **Receives:** the objective, the diagnosis, the decisions already in knowledge.
- **Does:** compares real options, "do nothing" included, with cost, risk and what cannot be undone. Recommends one.
- **Hands over:** the options, the recommendation and its reason, then the choice.
- **Done when:** the choice is made. A fresh agent has reviewed steps 1 to 4 once before the human sees them; what it
  finds is corrected, or shown with the options.
- **Decides:** **the human**, on the objective and the solution together (Q-1, Q-4).

### 3.5 Roadmap: in which order?

- **Receives:** the objective and the solution chosen.
- **Does:** cuts the work into runs. Each has a result that can be checked alone. Runs are linked only by real dependencies.
  An intermediate checkpoint is added only where going on without it would be wasteful or dangerous.
- **Hands over:** the runs, their expected results, their dependencies, the limits (attempts, what is off limits), the sensitive
  runs with the reason, the decisions still awaited, and the expected cost.
- **Done when:** a program has checked that every dependency exists, that there is no cycle, and that the objective is covered
  by at least one run.
- **Stops if:** only one run is left: no wave is needed, and the run takes over the file (S-10).
- **Decides:** **the human**, by launching (S-6). The launch covers the objective, the runs, their order and the limits, not
  the detail of each run.

### 3.6 Supervision of the runs: where are we?

Carried by a program, not by a model. The assistant that started Runizer shows progress and passes questions on.

- **Receives:** the roadmap as launched.
- **Does,** in a loop:
  1. take the first run whose dependencies are done;
  2. give it its need, the advice of earlier runs and knowledge;
  3. let it go through its seven phases;
  4. read its result on disk, not in what the agent says;
  5. replay the checkpoint that follows, if there is one;
  6. go on; if the run is blocked, skip the runs that depend on it.
- **Hands over:** each run done, blocked or not started, with the evidence.
- **Done when:** no run can start any more.
- **Decides:** nobody while it moves. For a blocked run the human has three answers, asked once, when nothing else can
  move (Q-2). A checkpoint that fails is treated as a blocked run:

| Answer | Effect |
| --- | --- |
| Unblock | the human answers the question or lifts the obstacle; the run resumes where it stopped, or the checkpoint is replayed |
| Give up the run | the runs that depend on it are given up too; the wave goes on to its closing |
| Close the wave | the closing says what is missing; a new wave can start from there |

None of the three changes the roadmap (S-7). "Unblock" is not offered when the roadmap itself is wrong, nor after the same block
twice: this is what keeps the wave from turning in circles.

**Consequences of S-8**

- A blocked run leaves unfinished changes. They must be set aside, and the project put back to its last sound state, before an
  independent run starts. Otherwise the next run inherits the broken work.
- To resume that run, its changes are put back on the current state and its checks replayed. If they no longer fit, it stays
  blocked.
- An intermediate checkpoint counts as a dependency: if it fails, only what comes after it waits. A roadmap with a checkpoint
  after every group would cancel S-8, hence "only where needed".

### 3.7 Closing: is the objective reached?

- **Receives:** the runs and their evidence, the objective and its observation, the rules proposed by the retrospectives.
- **Does:** replays the observation of step 3.3 on the real result, whatever each run said. Adds the lasting decisions to
  knowledge, corrects what the wave made false, archives the wave file.
- **Hands over:** one page: objective reached, partly reached or not reached; what changed; what is not proven; what to try;
  the rules to accept; the needs discovered.
- **Done when:** the page is written, and each decision or correction it lists is in knowledge. The wave closes even if the
  objective is not reached (Q-3).
- **Decides:** **the human**, on the rules and the needs. The wave does not wait for these answers: a rule not accepted is
  simply not applied, and a rule accepted later is written then, as part of this closing.

## 4. When the human is needed

| Moment | By default | "Go to the end" |
| --- | --- | --- |
| Objective and solution (3.4) | chooses | Runizer keeps its recommendation, and says so in the final page |
| Launch (3.5) | launches | no stop |
| Nothing can move (3.6) | answers | answers |
| Rules and needs (3.7) | when they want | when they want |

"Go to the end" does not remove the stops of steps 3.1 to 3.3: Runizer never invents a cause or an objective. It also stops
before anything that cannot be undone, whether a solution or a sensitive run.

## 5. What changes

It compared Runizer with a former tool, which is not public: left out.

## 6. Questions for the operator

Q-1 to Q-4 were accepted as recommended on 2026-12-22 (S-11 to S-14). Q-5 is open.

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| Q-1 | One stop or two before the runs? | two: choose the solution, then launch | the roadmap depends on the choice; showing both at once invites a yes to everything |
| Q-2 | When is the human told about a blocked run? | at once, but asked to answer only when nothing else can move | no surprise at the end, no needless interruption |
| Q-3 | What if the objective is not reached although every run is done? | the wave closes and says so; the gap is a new need | a wave that adds runs to itself never ends (S-7) |
| Q-4 | Does "go to the end" also choose the solution? | yes, except when it cannot be undone | otherwise the request means nothing |
| Q-5 | Given S-15, is "go to the end" the default? | yes; the two stops become an option asked for at the start | the work stays on its own branch and is never pushed unasked, so a wrong choice can be undone. The stops of section 4 remain: no shown cause or objective, nothing that cannot be undone, nothing left that can move |

## 7. Counter-review (2026-12-22)

A fresh agent read the first version: 10 findings (4 high, 5 medium, 1 low), all applied. The main ones: a failed checkpoint had no
exit, a wrong roadmap could loop, resuming ignored the work set aside, and there was no way back before the launch.

## 8. Next step

The run, phase by phase: `ana-20261222-run-in-detail.md`. Then knowledge: what it holds and how it stays short.
