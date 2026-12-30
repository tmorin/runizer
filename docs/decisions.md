# Decisions of the operator

The only list. A later decision wins over an earlier one; numbers are never used again.

| # | Decision |
| --- | --- |
| S-1 | The wave has seven steps: findings, diagnosis, objective, solution, roadmap, supervision of the runs, closing |
| S-2 | A run has seven phases: needs, design, planning, code, verification, retrospective, closing. Runs follow one another; none restarts |
| S-3 | Knowledge is not a step. It is shared: the wave and the runs read it and add to it |
| S-4 | A run writes knowledge in its retrospective, the wave at its closing, and nowhere else |
| S-5 | Verified facts enter knowledge alone, with their evidence. A rule that guides the agents is proposed at the closing, and the human accepts it (end changed by S-16) |
| S-6 | By default Runizer stops before launching the runs. It does not when asked from the start to go to the end (replaced by S-16) |
| S-7 | Once the runs are launched, the roadmap no longer moves. If it proves wrong, the run blocks, says why, and the human decides (replaced by S-22) |
| S-8 | A blocked run stops only the runs that depend on it |
| S-9 | One run at a time (now the default, S-30) |
| S-10 | A small job is a run alone, without a wave |
| S-11 | Two stops before the runs: the human chooses the objective and the solution, then launches (replaced by S-16) |
| S-12 | The human is told at once about a blocked run, and asked to answer only when nothing else can move |
| S-13 | A wave whose objective is not reached closes and says so. The gap is a new need; the wave never adds runs to itself |
| S-14 | "Go to the end" also keeps the recommended solution, and still stops before what cannot be undone (replaced by S-16) |
| S-15 | Runizer is above all an autonomous solution |
| S-16 | Autonomous first: the human is in the loop **on escalation only** |
| S-17 | What a script can do, a script does. What an agent does, another agent validates |
| S-18 | The retrospective keeps knowledge efficient and useful run after run: it rationalises before it adds |
| S-19 | The recommendations of the run document (Q-1 to Q-4) and of the knowledge document (Q-1 to Q-4) are accepted |
| S-20 | An escalation is for what the agents cannot arbitrate. Security belongs to the guardrails of the harness |
| S-21 | Work loops with its check until it passes. A maximum stops the loop, and reaching it does not necessarily call the human: the run may be too big, for instance |
| S-22 | The scope of a run may change during the wave |
| S-23 | The maximum of the loops is a parameter, set by a profile: LOW, MEDIUM or HIGH |
| S-24 | A run may be a branch leading to a pull request; so may a wave. Generally one commit per run. **The project has the last word on what is committed and how** |
| S-25 | No limit of cost per wave: a long wave is not a sign of bad management |
| S-26 | LOW is the default profile |
| S-27 | Q-6, Q-7, Q-10 and Q-11 of section 6 are accepted as recommended: one author for what is reviewed together, nothing leaves the machine unless the project says so, the profile is a ceiling, a run may go up one profile once |
| S-28 | Time spent, tokens consumed and model used are measured, so that the operator can analyse and optimise (`ana/ana-20261222-metrics.md`) |
| S-29 | The settings of the project are in one file apart from knowledge, `.runizer/settings.yaml`, that only the human changes |
| S-30 | On one host and for one project: one wave at a time, n runs, n tasks. Two separate settings allow runs, and tasks, to be done in parallel; both are off by default. The roadmap and the planning say what may be done together: a **lane** is a set of runs, or of tasks, that can be done at the same time. Replaces S-9 |
| S-31 | A light run takes two calls: first the checks, which a script tries, then the rest |
| S-32 | A wrong guess is "costly", hence escalated, when undoing the commit of the run is not enough to undo it |
| S-33 | The diagnosis of a stopped loop is validated by one more agent only when it splits a run or changes a scope. Exception to S-17: it is already the third eye |
| S-34 | The measures are committed with the project, to give one view of the whole, whoever or whatever ran the runs |
| S-35 | Runizer never changes its own settings from the measures: it shows, and may propose |
| S-36 | A wave may change several repositories: the settings file has a place for them from the start; one repository is delivered first (end changed by S-58) |
| S-37 | Knowledge is written in the OKF form, one file per item (`ana/ana-20261222-knowledge-format.md`) |
| S-38 | The settings are those of `ana/ana-20261222-settings.md` |
| S-39 | The wave works in the folder of the project, clean at the start. A change made by someone else is never committed; it pauses the wave only if it touches a file the wave has changed or is about to change |
| S-40 | The branch the wave came from is taken in before each run, only if it moved, then all the tests run. An agent repairs a conflict, another validates. If that fails the merge is undone, the wave goes on from its own base and the human is told |
| S-41 | **The wave repairs the tests already red, or unstable.** All the tests run at the start; the first run repairs those that fail; the run that discovers an unstable test repairs it. A test is never weakened or removed. If the repair fails, the test is shown on the final page and the wave goes on. A run alone repairs only the tests related to its change, and shows the others |
| S-42 | A finished run that proves wrong: each verification tries again the criteria already met; then **one** repair run per wave at most, if the objective depends on it. Exception to S-13. Beyond, it is a new need |
| S-43 | Each run writes the tests of its own change, no more. A first run for tests only when several runs need the same means of checking |
| S-44 | The human is told by a command of their choice, set on their machine and not in the shared settings, when an answer is awaited, when the wave pauses, when it ends. Without it: a status file and the terminal |
| S-45 | The assistant may pass on ordinary answers. For an irreversible action, a loosened protection or a raised limit, the human types the answer in Runizer. A convention, not a barrier |
| S-46 | Everything is specified, each requirement marked "first version" or "later". Later: parallel work, several repositories, waves without commits, pull requests (list changed by S-58) |
| S-47 | Tests grow from run to run and from wave to wave: what is verified, and when, is chosen (`ana/ana-20261222-tests-over-time.md`). Where a document says "all the tests", that one decides |
| S-48 | The tests run partial at once, and complete by a clock: 4 at a verification (20 % of the time), 1 at a closing or for a wide effect, always before an action that cannot be undone |
| S-49 | A wave may close while a complete pass is owed, when the tests last longer than the work done. The page says it first, the next wave inherits it |
| S-50 | Unstable tests are repaired together by the first run of the next wave, unless the run under way wrote, changed or needs them. Makes S-41 precise |
| S-51 | Five optional settings for the tests: `run`, `related`, `fast`, `report`, `share`. Added to S-38 |
| S-52 | The four specifications (`docs/spec/`) are accepted, with S-53 to S-57 |
| S-53 | Files changed by a hook of the project at the commit are accepted after a new verification |
| S-54 | A run alone without commits that is too big is blocked, not split; given up, its changes stay in the folder |
| S-55 | Editing an item of knowledge by hand does not confirm it: a confirmation is explicit |
| S-56 | The words of the human grow old like any evidence without a file: the human can be wrong. Only the human confirms them again |
| S-57 | Agents may correct the instruction files for agents (`CLAUDE.md`, `AGENTS.md`), within the limits of the other documents of the project |
| S-58 | Runs and tasks in parallel, and waves over several repositories, belong to the first version. Parallel work stays off by default (S-30) |
| S-59 | A run changes one repository; a wave may change several |
| S-60 | An optional setting for each repository, `prepare`, makes the copy of a parallel run ready. Without it, Runizer finds the command and tries it; if that fails, the runs are done one after the other |
| S-61 | When the project only says yes to parallel work, 3 at the same time, runs and tasks counted apart |
| S-62 | With several repositories, the only repair of a wave may be one run in each repository concerned, counted as one. Makes S-42 precise |
| S-63 | When the harness refuses an action, an agent may only use another way that the harness allows, never a way around the refusal. Otherwise the access is reported missing. Makes S-20 precise |
| S-64 | The only repair of a wave may also serve a test the wave broke, outside its objective. Widens S-42 |
| S-65 | The partial tests last no longer than the work of the run: the slowest are left to the next complete pass, and named |
| S-66 | Removed: a wave with one run turned into a run alone, a step of the analysis reopened by the human, a need filed when the tests slow down, suspicion on the knowledge written by a same run, decisions written by Runizer in the ADR folder. Changes the part of S-37 on that folder |
| S-67 | The vision says what Runizer guarantees, in eight promises. A mechanism stays only if a promise or a decision needs it |
| S-68 | Before a review, the script runs only the test command of the project, the one that prepares a copy, and tests named through the first. Any other command written by an agent waits until a validator has read it |
| S-69 | The set-up files of the harness are protected like the settings of Runizer: a run that changes them is refused |
| S-70 | Five principles guide every choice made without the human, in this order: what the human said, what the project does, what can be undone, what can be verified, the simplest |
| S-71 | For actions that cannot be undone, the human may give instructions in advance in the settings: `allow` (exact command and target), `never`, and `ask` for the rest. An agent first looks for a way that can be undone. Changes S-45 for what is allowed in advance |
| S-72 | The promises say what the design can hold, and a ninth one is added: proven knowledge |
| S-73 | Removed or reduced: the return from planning to design without review; the field naming the run that wrote an item; the second reading limited to what changed; the clean state asked of a repository that is only read. The line in the instruction file that points to knowledge is kept |
| S-74 | The five principles of S-70 are reworded: one decides only if an option passes it and the other fails; a habit that causes a defect is not copied; flexibility for a need nobody stated does not count; a dependency is accepted when own code would be riskier. DRY, Lean and MECE are plain questions of the validators, not principles given to all; KISS is the fifth principle |
| S-75 | Throw-away trials are allowed before the analysis of the application: one question written first, one small file in `spikes/trials/`, never taken into the product |
| S-76 | The operator runs the trials with a real model themselves: no token is created. Claude Code comes first; OpenCode stays in the first version, later |
| S-77 | The first version is delivered in parts, in this order: minimal base, light run alone, full run alone, wave, several repositories, parallel. S-58 stands |
| S-78 | The analysis of the application starts again from zero, in two documents of two pages at most: the cut and what is hard to change later; then the first part only. Each later part is analysed when it starts. The former analysis serves only for the facts it checked |
| S-79 | Runizer is compared with the direct use of Claude Code on five to ten real needs, from the light run on: time of the human, defects found afterwards, tokens |
| S-80 | The operator asked the agent to run the trials itself, in the working session. An exception to S-76 and PR-18 for these trials; the automatic tests still spend no token |
| S-81 | In a light run, the first launch names the files to change as well as the checks |
| S-82 | Runizer pauses before the limit of the quota is reached, to leave a part of it to the human. The threshold is chosen once a quota almost used up has been seen |
| S-83 | The needs used to compare Runizer with Claude Code alone (S-79) are listed by the operator before any result is known |
| S-84 | The parts of the first version are those of `ana/ana-20261222-cut.md`, in this order: minimal base, light run alone, full run alone, wave, several repositories, parallel, and OpenCode last. Completes the order of S-77 |
| S-85 | The commands are those of the same document (Q-2), the same for a run and a wave |
| S-86 | Agents receive a short list of tools, the same for all; the settings of a project may add some. The rules of refusal of the operator still apply. Changes CG-18 |
| S-87 | In the light run as first delivered, knowledge is read and not written; the page says so |
| S-88 | The product is written in TypeScript: one code, run by Node, and made into a single file by Bun for those who have no Node (`ana/ana-20261222-language.md`) |
| S-89 | Runizer has its own small workflow engine, without a framework. The question is opened again at part 4, with waves and work on several runs. Until then, what decides stays apart from what acts, so that the engine can be replaced |
| S-90 | The first version supports Linux only. macOS and Windows wait for the community, if the need shows. On another system, `start` is refused with that reason. What depends on the system (finding and stopping processes) stays in one piece |
| S-91 | The usual way to use Runizer is from a harness: the human talks with an assistant, which drives Runizer by its commands or its MCP server. The assistant is a user of Runizer, not a part of it: S-15 and S-45 stand, and a human can use the same commands alone. |
| S-92 | The first version has an MCP server, `runizer mcp`: the same commands and the same rules as the command line. It only opens the door: the work never runs inside it |
| S-93 | `runizer dashboard` starts a local web server, with screens that show the progress of waves, runs and tasks. With `mcp`, adds to the commands of S-85 |
| S-94 | Long-term support (LTS) comes first in the choice of the tech stack, and is a principle of development |
| S-95 | `start` stays open and follows the work: the harness of the human leaves it in the background, and its end wakes the assistant (a question, a pause, the end). The work is a process apart, which goes on if `start` is cut; `start` again follows it. There is no `status --wait`. By MCP, `start` answers at once |
| S-96 | The command `undo` is removed. The final page lists the files changed and says where their initial copy is. Undoing the work of a launch stays inside Runizer (CG-86). Changes S-85 |
| S-97 | One wave, or one run alone, at a time in a **working folder**, not in a project: two worktrees of the same project may each have their own. Makes CG-06 precise |
| S-98 | The single file, for those who have no Node, is made by Node 26 itself, not by Bun. Accepted exception to "never a beta" (DP-07): Node does not declare this function stable yet. Changes the end of S-88 |
| S-99 | A command writes what is asked in the journal itself. One process decides and acts. A `give-up`, a `close`, a `resume` or a yes to what cannot be undone, asked to a process that died before reading it, is dropped and named |
| S-100 | `pause --now` stops the agents at once and keeps the run; their launches are done again at the `resume` |
| S-101 | An assistant may ask `pause`, `resume`, `give-up` and `close`, naming the exact run or wave; if several runs would end, it must confirm their number. Only what authorises, loosens or raises is typed by the human in person: an assistant may pass on a "no". Makes S-45 precise |
| S-102 | The dashboard has no button, and no secret in its address: it only reads, and is seen from the machine only |
| S-103 | At run time, four dependencies: `commander`, `yaml`, `zod`, `@modelcontextprotocol/server`. For development: TypeScript, Biome, `rolldown`. Delivered on npm first |
| S-104 | No copy is kept once the work is over: git is the initial copy. The restore points serve only while the work moves. Changes the end of S-96 |
| S-105 | Four mechanisms are removed: the search by halves of the run at fault, the part of the work kept when a run is split during the code, the retrospective of a run given up, the links learnt between files and tests |
| S-106 | What the results say is written as statements, each with a type, a number and a link to what it comes from: fourteen types, among them the functional (FR) and non-functional (NFR) requirements, written only when they say more than the criterion |
| S-107 | One model of the dependencies between these types: the script refuses what breaks the chain from the need to the proof, and shows the rest to the reviewer. A test or a command proves only if the script saw it pass |
| S-108 | The need is cut into demands, each quoting the human or the document it comes from |
| S-109 | A run receives the criteria it promises with all they come from, and every choice and exclusion of the wave. Changes what WV-42 gives |
| S-110 | The dashboard and the final page show, for each criterion, its state, its run and its proof. The command `trace` follows the chain; adds to the commands of S-85 |
| S-111 | Non-functional subjects are answered once per wave: speed, security and private data, reliability, access for all, maintenance, compatibility. Not in a run alone |
| S-112 | Agents have the rights that the harness already has in the folder. Runizer adds none at the launch: the short list of S-86 says which tools exist, not which are allowed. Tried (`ana-20261223-first-use.md`, section 6) |
| S-113 | Installed once per machine. No `init`, no wizard, no command to check the set-up: `start` checks everything before it launches an agent, and shows all the problems at once |
| S-114 | `start` always says what it will do: branch, commits, files written, limit of cost, tests. The end says how to keep or drop the work |
| S-115 | Nothing to set up for the assistant: the human names Runizer, `--help` does the rest. Runizer may print lines for an instruction file, and never writes them nor any set-up of a harness |
| S-116 | Files that git does not know do not stop the start. They are protected as the changes of someone else. Makes S-39 precise |
| S-117 | After an update, a wave goes on if the new version knows the form of its journal; otherwise it is refused, naming a version that does |
| S-118 | Without a harness named nor one it is launched from, Runizer takes the only one installed, and says so; with several, it is refused with their names |
| S-119 | Everything is written anew: nothing is copied from another project |
| S-120 | Before the roadmap, the technical and functional specifications go further, with the agents and the skills that each activity left to a harness needs |
| S-121 | One roadmap covers the whole product. It gives the number of versions, the work packages and their order. Then the code is written, work package by work package, version by version. No cut exists before it: replaces S-77, S-84 and S-87 |
| S-122 | An agent finds the test command when nobody gave it, in every version that runs tests (CG-A0). It is never left out to deliver sooner |
| S-123 | The briefs of the agents are kept in Runizer: one base, three roles (author, validator, diagnosis), and for each activity its question, its criteria and its form. Nothing is installed in the project nor in the harness |
| S-124 | The skills of the project are given as a short list (name, description, place) to the agents that write or judge what is written; they read the file when needed. The tools stay limited, to keep the first context light |
| S-125 | The skills of the account of the human and those brought by plugins are not given |
| S-126 | Runizer has no skill of its own at first. Five hard cases are built to find which know-how is needed; one enters only when a case fails without it |
| S-127 | Runizer writes in the language of the project. There is no setting for it; an assistant passes the questions on in the language of its human |
| S-128 | An agent never changes the skills of the project. A need that asks for it comes back to the human. Widens S-69 |
| S-129 | The specification of the agents (`spec/spec-05-agents.md`) is accepted |
| S-130 | The specification of the formats (`spec/spec-06-formats.md`) is accepted |
| S-131 | The specification of the engine (`spec/spec-07-engine.md`) is accepted |
| S-132 | Agents stay launched by the harness without a conversation (`claude -p`, `opencode run`). What is around is made lighter: three rules to start again after a stop, three ways for a launch to end, no server for OpenCode, nothing said twice |
| S-133 | After a stop, the agent goes on with the work begun; it is not undone. A file that the human changed meanwhile may be taken for the work of the agent: it is named on the page. A file that the run did not plan stays a foreign change (replaced by S-187) |
| S-134 | Tasks are never done in parallel inside a run. Runs may still be |
| S-135 | A launch may read the folder of its inputs and the repositories declared, even outside its own folder. It is the only right that Runizer adds |
| S-136 | Before the roadmap, one trial of a whole light run with the real Claude Code, on a small project, thrown away afterwards: it shows which rules serve. It is not product code |
| S-137 | The specification of the link with the harness (`spec/spec-08-harness.md`) is accepted |
| S-138 | For each activity left to an agent, the specifications say what it produces, how, and how it is verified: a template, guidance to produce and guidance to verify, each said once for all, then for the activity. It comes before the scenarios |
| S-139 | The guides of the activities are accepted as a first version. Their effect is measured with the real Claude Code, with and without them, on defects that the validator does not know; a guide that brings nothing is shortened |
| S-140 | Each demand also says for whom it is and what for, as a user story does, without a new document. What the need and the project do not say is written "not said", never invented; the validators look whether the result serves that use |
| S-141 | The guides name the known methods that they follow, beside the instruction, which stays the rule: vertical slices, risk first, walking skeleton, expand and contract, test first, characterization test; after a review by fresh agents, also bisect, five whys, pre-mortem, boundary values, specification by example, preparatory refactoring, semantic conflict. No sprint, no points, no computed priority |
| S-142 | In a run: needs, technical analysis if needed, design, planning, tasks. In a wave: objective, technical analysis if needed, solution. The agent that designs decides what it needs, on written conditions, and a validator says if a document is missing or too many. The analysis compares and measures, made by another agent in a copy thrown away; the design chooses. The design is one document: short, with more parts when the change is structural, and then an RFC. An analysis never blocks. The architecture is decided in the design, and its document is changed with the code |
| S-143 | The second measure of the guides, on a real project, saw no effect either; both times the short brief already found nearly everything. The guides stay as they are. From now on a line is added only when a trial or a real run shows the failure that it prevents, and a line that repeats a question of "Verify" is removed. Two were added: an analysis measures with the smallest thing that answers; a change corrects the documents that it makes false or incomplete. No limit of time for an analysis, no search of documents by script, no third measure |
| S-144 | The scenarios (`spec/spec-09-scenarios.md`) are accepted: they say what each version can do, and are the acceptance tests of the product. The very first run of a project stays full (RN-14), unless the human wrote the test command in the settings |
| S-145 | The roadmap (`roadmap.md`) is accepted: seven versions, twenty-five packages in order, four moments to decide. A package is planned, and the plan accepted, before its code |
| S-146 | The plan of WP-01 (`dev/wp-01.md`, removed since: finished on 2026-12-24) is accepted, and its code may be written. Accepted with it: TypeScript, Biome, `@types/node`, `commander`, `yaml`, `zod` (DR-23), and one real run at its last change, in the working session, as S-80 |
| S-147 | The file of the review, `review.md`, is removed, with the check that asked for it (DR-21). Each change of the code is still read by a fresh agent |
| S-148 | Runizer uses the version of git that is there: none is required. The risk that remains is accepted: with a git older than 2.36, a power cut can lose a commit already said to be made |
| S-149 | What comes after version 0.1 is set aside in `later.md`: the wave, runs side by side, several repositories, the dashboard, MCP, OpenCode, pull requests. It is not kept in agreement with the rest, and is written again when use asks for it. The wave remains the goal; it comes after a run alone that serves. Changes S-46, S-58, S-121 and S-145 |
| S-150 | The plan of WP-02 is suspended. First, one small real need is done on Runizer itself, with the code as it is, in a copy made by `git worktree`. Then the operator decides if a run works in a copy or in the folder of the human |
| S-151 | The eleven guides that the program does not use are removed; git keeps them. Changes S-139 and S-143 |
| S-152 | Three rules take the place of others: nothing is added without a real case (DR-17); a reader also says what can be removed (DR-21); a package begins with a real try (`roadmap.md`, section 5). No tests at night (DR-12). Changes S-126 and S-143 |
| S-153 | A run works in the folder where it is launched: no automatic copy. Who wants a copy makes it with `git worktree`. Seen at the first real need: the copy costs a preparation (dependencies, files made by a command, settings, trust) for a small gain |
| S-154 | The target is Sonnet, then other models through other harnesses. So the checks stay in Runizer, and never rest on what one harness offers; a part of a guide is removed only when a trial with Sonnet shows that it is of no use |
| S-155 | Runizer is compared with Claude Code alone at the next need, not at the end of the list: same need, same model (Sonnet) on both sides. Changes the order of the roadmap |
| S-156 | One round of reading for each change or deliverable. A second agent checks the findings against the files; only those that hold are corrected, without a new round |
| S-157 | The wave and the run are the heart of Runizer, there from the start: the flow of value as first specified stands. An agent codes; a program, not a model, orchestrates, follows and checks. What must be made simpler is the exceptions only: one global way to treat them, with escalation and an agent that says where to go. Cancels S-149 and S-151 |
| S-158 | **One way for all that goes wrong.** When a loop stops, an agent hands back, work no longer fits or a finished run is seen false, the program writes what happened and keeps what is verified; the diagnosis gives one of three directions: `retry` once for the same check, `replan` (split, scope, check, repair of a finished run), `ask`. Another agent judges a `replan`. After three directions without progress, or an answer that cannot be had, the human is asked. It takes the place of the ten causes, the causes of block, the state `blocked` and their rules. Outside it, by the program alone: a stop, the quota, a limit, an unstable test; and by the human: a missing right, a file of theirs changed, what cannot be undone. Changes S-21 and S-33 |
| S-159 | Runs are added to a wave only to repair a finished run, three per wave at most; the parts of a split are not counted. A run seen at fault at the closing can still be repaired. Changes S-42 |
| S-160 | No special run repairs the tests. A test already red or unstable is repaired by the run whose change it concerns; the others are named on the final page. Changes S-41 |
| S-161 | The product is built in five steps, the wave first: a wave of small runs from the need to its closing; the full run; when it does not pass; stop and wait; learn and last. Then the rest: tests chosen, origin, several repositories, runs side by side, dashboard, MCP, OpenCode. An action that cannot be undone is refused until the fourth step. Changes S-145 |
| S-162 | The plan of WP-26 is accepted: the cut of a need into runs is tried with the real Claude Code before its code is written. The script runs no command written by an agent before 0.2 (S-68 holds from then on), and a silent agent is stopped by the script from 0.4 |
| S-163 | The full run is in the first version: no run of the three roadmaps tried was light (`ana/ana-20261224-cut-try.md`). In order: from the need to the roadmap (WP-26), the full run (WP-06), from the roadmap to the closing (WP-27). The guides are corrected from the try; the wave is played again by the product at the end of WP-26. Changes S-161 |
| S-164 | Two profiles, LOW (default) and HIGH: in HIGH, the large model where the work needs one, and one more round. The effort follows the model: high for the medium one, medium for the large one. No agent asks for a profile any more: work launched again by a `retry` of the diagnosis receives the large model, once per run, and once for the steps of a wave. Changes S-23 and S-27 |
| S-165 | One real use goes with the work on Runizer, from now to 0.5: the bridge between ArchiCode and CALM, a true need of the operator, in one or two waves. It is a test ground: the aim is a Runizer good at carrying a change, not to change ArchiCode. Each version proves itself on it (`roadmap.md`, section 7) |
| S-166 | The steps of a wave are read three times at most in both profiles. Seen: in LOW, a wave that progressed was dropped at its second reading for one true defect, that one more round would have settled for a fifth of what was lost. Changes S-164 |
| S-167 | The plan of WP-06 is accepted, and its real trial in three steps, each one agreed before it is launched. Every document is read three times at most, in both profiles. Three rare cases go to 0.3, with the diagnosis: a light run that turns out too big, a commit that a hook of the project refuses, a loop that no longer progresses. Until then the run stops, says why, and its work stays in the folder. Changes S-164 |
| S-168 | One way for what blocks, without exception for two cases: a light run that turns out too big, and a commit that a hook of the project refuses, go to the diagnosis like the rest, which says where to go on. Their own rules are removed. The cost: one more launch, in rare cases. Completes S-158 |
| S-169 | After a task, the script runs the tests of its checks, and no other. The other tests that its author wrote are run with all the rest at the verification. A test alone takes half a minute on ArchiCode, its build included, and those written in another suite are not seen by the test command: each one asked by its name would cost much, and refuse right work |
| S-170 | What the verification of the whole refuses makes one task more, written by the script, in place of the tasks concerned each opened again. Its author sees all that was refused at once, and nothing is to be shared out between owners; the light form goes back in the same way. The agent that did a task is gone: a task opened again would have known no more. A run with nothing to change, whose reader says no, goes to the diagnosis: its checks were wrong. Completes S-158 and S-168 |
| S-171 | After its check, only a sensitive task is read alone; a hard one is read with the whole, at the verification. Seen on the first full run (`spikes/trials/calm/run-1.md`): five readings of tasks, for 2.54 $, found only what a build had left. The script now puts that back, for nothing: what the code changes, and that neither the plan nor its author names. And who judges may try: a true defect was missed by all the readers, and found by the one who wrote an example. Changes RN-43 |
| S-172 | **Runizer is not compared with Claude Code alone any more,** neither to judge a version nor to choose what comes next. It is judged on how it carries a change through the life of a software: need, requirements, functional or not, design and what was set aside, plan, proofs, journal, and what of it the project keeps. The code is still read by a judge from outside, without a rival: a perfect trace to a false proof is worth nothing. The cost is followed as its own bill |
| S-173 | **What a wave and a run produce is kept in the project,** in `.runizer/waves/<wave>/`: the journal, then pages made from it, for the wave (`wave.md`) and for each run (`needs.md`, `design.md`, `plan.md`, `result.md`). Written once, in place, with no copy from `local/`, where only what is raw or passing stays. The journal is the only source: it holds the accepted results and the reasons of the refusals. What is committed is public: no place of the machine enters the journal (FM-09). The measures are computed from it, and kept nowhere else. What is of the machine (process, what the commands ask) stays in `local/`. A project that ignores this folder keeps nothing |
| S-174 | **The six non-functional subjects are answered in each run alone too,** light or full, at its needs: a run alone has no objective of a wave where they would be. One that is concerned gives a requirement NFR, so a check. A run of a wave does not answer them again: it receives the answers of the wave. Seen in the run paid for WP-06: thirteen functional requirements, none that is not, and nothing said it |
| S-175 | **What nobody asked is looked for around the change, no longer answered on a closed list.** Three questions first (who or what else meets the change, what it brings in or sends out, which rules the project already holds), then a short list, said not to be complete, as a reminder only. Only what is found is written, each thing with the requirement, the fact or the exclusion that answers it. The validator answers the three questions before it compares. Seen in the CALM wave: the six subjects found nothing that the human had not asked, and let pass 154 packages installed where the project is published, and their licences. The studies agree in part: a list makes people believe that they have seen everything, and giving nothing is worse. Lost: the proof that each subject was thought of, which was empty. Tried on a few answers only (`spikes/trials/around.md`): 13 expected things of 14 against 9 on CALM, no difference on a small shop |
| S-176 | **A wave whose runs made commits closes with a commit of its own,** that holds its folder only (WV-95). Without it the project would never hold how the wave ended: the line that ends it comes after the commit of the last run |
| S-177 | **`trace` waits: the pages show the chain.** The page of the wave leads from each criterion to the runs that promise it, their checks and its proof; that of a run, from each demand to its checks and its tasks. They are in the project, for all; a command shows the same to the one who has Runizer only. It comes back when somebody misses it |
| S-178 | **The reader of a run no longer gives the new name of a test.** It was asked, and read by nobody. A test that proved a check or a criterion and has changed its name proves nothing any more: the script says so, and its reader sees it on the list of the tests gone (RN-51) |
| S-179 | **The verification of a run may send it back to its code twice, in both profiles.** Seen on the first wave of several runs (`spikes/trials/wave-2.md`): a run whose eleven checks were true was dropped at its second verification, since the repair of one rare defect had made another; the run after it was lost too. A judge from outside found its criteria true, and eleven lines short of right. S-166 had met the same loss in the steps of a wave. Changes S-164; the diagnosis, which finds another way, stays in 0.3 |
| S-180 | **Version 0.1 is finished, and the work goes on with 0.2:** the first of the three moments to decide of the roadmap. The chain from the need to the proof holds through three runs of a real project; the wave was restarted once by hand, as going on after a stop is of 0.4 (`ana/ana-20261226-wp-27.md`). `trace` stays aside until somebody misses it (S-177) |
| S-181 | **The plan of WP-28 is accepted, with three changes of the specifications.** The test command is looked for by a step of its own before all the others, no longer inside the first one. The script runs no other command written by an agent before 0.5, where it is decided again. Until knowledge exists, Runizer gives the lines to paste in the settings, and remembers nothing. A project without any test is told what to add |
| S-182 | **Version 0.2 is finished.** Runizer serves on a project that was told nothing about it: one sentence to an assistant made a whole change on a small one; on a large one, the start only was played, and stopped at red tests (`ana/ana-20261227-wp-28.md`). The plan of 0.3 is written next |
| S-183 | **The plan of 0.3 is accepted, with five changes.** 1. Tests already red come first, then the diagnosis. 2. Of the changes of the plan by a diagnosis, only a check corrected is made now; a run cut in parts, its limits changed, a run added wait for 0.6 (WP-29), or for a trial that meets one: none did. 3. So does a commit that the project refuses: its work is kept, as today. 4. Two directions at most for a run, and for the steps of a wave; a loop is stopped by its maximum only. 5. Chance plays the real rules of the engine, no longer a copy of them. Changes S-158, S-159, S-167 and S-168 |
| S-184 | **Version 0.3 is finished.** Two runs built to be stuck found another way alone, up to their commit; a project with red tests gets its change. Neither a check corrected nor the steps of a wave made again were seen with real agents: a real wave will say (`ana/ana-20261227-wp-04.md`). The plan of 0.4 is written next |
| S-185 | **The plan of 0.4 is accepted, with six choices. To wait is to be stopped:** a work moves, or it is stopped at a line of its journal with its files in the folder, and the same `start` goes on whatever stopped it. 1. A question stops the work; the rest goes on only from 0.7. 2. No command waits in a file: `pause` is a signal, `answer` and `close` start the program with what is asked. 3. `pause` cuts at once and `start` goes on: no `--now`, no `resume`, no number of runs to confirm, and no `give-up` of one run, which is an answer or a `close`. 4. Runizer does nothing that cannot be undone before 0.6: the human does it, and answers "done". 5. What only has to be put right pauses the work, and closes nothing. 6. The message to the human, and the answers that must be typed, come with 0.5. Seen in 33 real works: no quota used up, no action that cannot be undone, no run that could have gone on beside another. Changes S-12, S-44, S-45, S-71, S-99, S-100, S-101 |
| S-186 | **Files of the work changed by the human during a stop: a pause, and no question.** It names them; the next `start` takes them in as they are, and all is tested and read again. It is what is already done for set-up files: one convention, no question of its own with its options. An answer to a question takes them in at once. What the tests change in the files of the work is put back like the rest (EN-39): the run was given up for it |
| S-187 | **An action without its line of end never happened.** After a cut, the files go back to the last state that a line of the journal holds, and the action is done again; what differed is copied aside and named, whoever wrote it. `pause` does the same to what it cuts, before its line. Whatever differs after that line is the human's (S-186): no date is looked at any more. Only the commit and the branch are looked for in git before they are made again. The loss is accepted: the launch under way is paid again, and what the human wrote since that state, in any file, leaves the folder for the copy. What was compared stays. Replaces S-133 |
| S-188 | **The plan of 0.5 is accepted, with its eight choices; knowledge between works is left aside.** Its first trial found nothing done wrong for want of a line (`spikes/trials/learn/README.md`). So 0.5 is: the test command kept in knowledge, a limit of cost, the message to the human, the silent agent. The rest of learning is made only once a work fails for want of a line; its specifications stay as written, and **these choices apply when it is built:** 1. one retrospective, at the end of the work (the closing of a wave, or a run alone); inside a wave, a run receives what the ones before did and advise. 2. Facts and rules, no decision nor reference: the choices are on the pages of the waves. 3. No index: every agent receives everything, 200 lines at most; full, nothing enters before something leaves. 4. Add, correct, remove, and no document of the project corrected by these. 5. The human edits or removes the file, and that is all: no command, no confirmation, no age; an agent never corrects nor removes a rule, it says on the page what it would change. Then RN-60, RN-64, RN-65, KN-04, KN-25, KN-31, KN-32, KN-37, KN-38, KN-50, KN-51, KN-53 and KN-55 go, KN-30 loses its counts, and SC-12 follows. **In force now:** 6. No command written by an agent is run by the script, but that of the tests. 7. A limit of cost only, none of duration, on the figure that the harness gives for each launch; reached, an ordinary question: go on up to a new amount, or give up; the assistant may pass the answer on, and the page says so. 8. No pause before the quota is used up, for now. Answers that must be typed come with what cannot be undone |
| S-189 | **The agents of a run add tests rationally.** Tests grow with the features, added rationally: before writing a new one, one to change or reuse is looked for. The time of the tests stays reasonable |
| S-190 | **Version 0.5 is finished, without its use by the operator, and 0.6 begins.** A wave held 6 h 48 alone on a copy of ArchiCode, with tests green and no error from the official CALM tool (`spikes/trials/calm/night.md`); that its result serves is not proven. 0.6 begins with the tests that serve (WP-16): in that trial each complete pass of the tests took 7 to 14 minutes |
| S-191 | **The plan of the tests that serve is accepted** (`dev/version-0.6.md`): a state already tested is not tested again, and the page names the slowest tests. Partial passes, the clock, the debt and which run broke a test wait for a project that shows the need |
| S-192 | **The plan of the project that moves is accepted** (`dev/version-0.6.md`): the end says how many commits of the origin, as known on this machine, the work lacks. Taking them in, repairing a conflict and pushing wait for the need to be seen |
| S-193 | **Runizer pushes itself, when the settings say so** (changes S-192). With `exit: push`, a wave or a run alone whose objective is reached pushes the branch of its work; without the setting nothing leaves the machine (CG-82), never forced (CG-81), and a refused push is said and undoes nothing |
| S-194 | **The plan of what cannot be undone is accepted** (`dev/version-0.6.md`): the advice on a refused command says not to allow one that cannot be undone, and the README says where the protection is. The question, the yes typed and the action done by the script wait for a real work that meets such an action |
| S-195 | **The MCP server and the dashboard are real needs of the operator** (WP-14, WP-20): the first is the way between the harness that the human drives and Runizer, the second follows a work on the screen. The MCP server comes first |
| S-196 | **What remains is sorted.** Kept: what is learnt (WP-08), the plan that changes (WP-29), measure before choosing (WP-19), the tests that serve (WP-16), what cannot be undone (WP-07), runs side by side (WP-22), several repositories (WP-21), for everybody (WP-24), pull requests (WP-25). Parked, until a need shows: the project that moves (the rest of WP-15), the skills of the project (WP-18), OpenCode (WP-23), so that the first versions work with Claude Code only. The order of what is kept is that of `roadmap.md`, section 4; each still gets its plan. The GitHub issues follow them, with the label `kept` or `parked` and the version as milestone |
| S-197 | **The plan of the MCP server is accepted** (`dev/version-0.6.md`): the tool `follow` completes the tools of S-95; the package is proved on a run, not a wave; one real trial of about 1.50 $, stopped at 4 $ |
| S-198 | **The plan of the dashboard is accepted, with its way B** (`dev/version-0.6.md`): `runizer dashboard` writes one HTML file in `.runizer/local/`, and ends; there is no server. The works side by side and the command `measures` wait |
| S-199 | **What is learnt is made the full way** (WP-08): an agent writes what was learnt, another reads it, the agents of the next works receive it. Its plan is to be accepted |
| S-200 | **The plan of what is learnt is accepted, with its four choices** (`dev/version-0.6.md`): for knowledge, the specifications win, so choices 1 to 5 of S-188 no longer apply and S-4, S-37, S-55, S-56 and S-57 hold again; from change 2, the script runs a command of an agent once another agent has judged it harmless, which ends choice 6 then; the two changes of the specifications (guide 12, KN-27) are made with change 3; the trial comes after change 3, stopped at 4 $ |

**How they replace one another**

- S-200 ends choices 1 to 5 of S-188 for knowledge (S-4, S-37, S-55, S-56 and S-57 hold again), and its choice 6 once change 2 of its plan is made; choices 7 and 8 stay.
- S-198 changes S-93 (no web server: `dashboard` writes one file and ends; it does not follow the work) and S-102 (nothing listens: the page is a file of this machine, in `local/`, until the human or an assistant shows it; still no button and no secret). The works side by side and `measures` are put off.
- S-188 changes S-4, S-37, S-55, S-56 and S-57 once knowledge is built; now S-38 (no limit of duration), S-45 and S-101 (a new limit of cost is an ordinary answer) and S-185 (when typed answers come); it decides what S-181 left, and puts off S-82.
- S-196 changes S-76 (OpenCode leaves the first version), S-188 (knowledge is no longer made only if missed), and in S-191 and S-194 what was left for a need is kept, with its plan to come.
- S-185 replaces S-99 and S-100, and in S-101 the names and the number to give; it puts off S-12 to 0.7, S-44 and S-45 to 0.5, S-71 to 0.6.
- S-177 puts off the command `trace` that S-110 adds.
- S-175 replaces the list of S-111 and S-174; what stays of them: once for each wave, and once for each run alone.
- S-174 changes S-111: no longer once per wave only.
- S-173 replaces S-34, and in S-99 the place where a command writes what is asked: `local/`, no longer the journal.
- S-172 cancels S-79, S-83 and S-155.
- S-16 replaces S-6, S-11 and S-14: there is no planned stop any more. It changes the end of S-5: a rule waits for the human only if it loosens a protection.
- S-22 replaces S-7: the objective of the wave does not move, the roadmap may.
- S-166 takes the steps of a wave out of "one more round" of S-164, then S-167 every document: only the checks of a task and the returns to the code still differed; since S-179, only the checks of a task.
- S-164 replaces the three profiles of S-23 and, in S-27, "a ceiling" and "one profile up".
- S-142 adds to S-27 an author for a technical analysis, and to S-30 a copy made for it even without parallel runs.
- S-30 and S-58 replace S-9, and "runs follow one another" in S-2: this is now the default only.
- S-42 is the only exception to S-13, with the split of a run. S-47 limits the criteria tried again under S-42 to those the change can break; a complete pass tries them all.
- S-50 replaces the part of S-41 on unstable tests.
- S-38 allows a limit of cost or duration, given by the human or the project; S-25 stays the default.
- S-19 and S-27 speak of the questions of `ana/ana-20261222-run-in-detail.md`, `-knowledge.md` and `-wave-in-detail.md` (section 6).
- S-121 replaces S-77, S-84 and S-87, and the cut in parts of `ana/ana-20261222-cut.md`. "Part 4" in S-89 now means: when waves and work on several runs are built. "First version" in S-58 now means the product; the roadmap says in which version. Several repositories before OpenCode, said by the operator for S-84, is a wish given to the roadmap.
- S-134 replaces what S-30, S-58 and S-61 say of tasks. S-135 is the only exception to S-112. S-136 follows S-75 and does not change S-121.
- S-186 is the only exception to S-39: a file of the work changed during a stop may be committed; it is named on the page.
- S-98 replaces "made into a single file by Bun" in S-88.
- S-93 adds `mcp` and `dashboard` to the commands of S-85, S-110 adds `trace`; S-96 removes `undo` from them; S-95 says how `start` behaves.
- S-86 takes the tools out of "the set-up of the operator" below. S-92 brings back an MCP server, as a door only.
- S-58 changes the end of S-36 and the list of S-46. Still later: waves without commits, pull requests and one branch per run.

## Principles kept from the first design

| # | Principle |
| --- | --- |
| PR-16 | The core ignores the harness: only an adapter knows Claude Code or OpenCode |
| PR-17 | Runizer never uses the credentials of a subscription outside the official harness that issued them |
| PR-18 | The automatic tests (CI) spend no token and hold no secret. Tests with a real model run on the machine of the operator only; tokens and keys stay in `pass` |

Also decided then, and still true:

- The product is named Runizer, is open source (Apache 2.0), and everything in the repository is in English.
- The first version works with Claude Code and OpenCode (changed by S-196: OpenCode is parked).
- Agents are plain processes of the harness (`claude -p`, `opencode run`), with the set-up of the operator and without a sandbox. **Accepted risk:** an agent has the rights of the operator on the machine; the
  deny rules of the harness are the protection. A technical analysis installs and runs packages that nobody has read (S-142): the same risk.

## Set aside

The first design (December 20 to 22, 2026) was removed from the repository on 2026-12-22: register `arc` and its checker, ADR-0001 to ADR-0011, design plan, first analyses (December 20 and 21), prototypes. It described another product: sandbox, MCP server, plan
approved in advance. Its technical choices (Python without dependency, for instance) were decided again (S-88, S-103).
