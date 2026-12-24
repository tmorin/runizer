---
id: DEV-04
type: glossary
status: draft
concern: Which word for which thing, in the code?
---

# The words of the code, first draft

The word of the specifications is the name in the code, and has one sense there (DP-08). About thirty words of the specifications have several senses, or are close to another: this page says which sense the code keeps. **The specifications are not reworded:** they remain right for a reader; the code needs more precision than a sentence.

| Word | Its one sense in the code | It is not | Where |
| --- | --- | --- | --- |
| **wave** | from a need to an objective reached or not, through several runs | a group of runs chosen by hand | spec-01 §1 |
| **run** | one change, verified. A noun only | the verb: code says *execute* (a shell command) or *launch* (an agent); never a function `run…` | spec-01 §1, S-2 |
| **run alone** | a run started without a wave; same journal, same folder as a wave | a small wave; a light run (that is a *form*) | S-10, CG-06, RN-86 |
| **need** | what the human asks for, in their words; or one filed for later (`needs/`) | the phase *Needs* of a run; the size an activity needs (CG-30): code says *size wanted* | WV-01 |
| **step** | one of the seven parts of a wave | a phase; "no step for 30 minutes" (CG-16) is *progress*; "one step up" (CG-32) is a *level* | S-1 |
| **diagnosis** | the activity after a failure, which finds the cause (guide of the diagnosis) | step 2 of a wave, *Diagnosis*: code says *cause*, the name of its activity | spec-05 §10 |
| **phase** | one of the seven parts of a run | a step | S-2 |
| **part** | a piece of a split run (`r02a`) | a task; a part of a delivery | CG-08, RN-80 |
| **task** | a part of the code of a run, with its own check (`T1`) | a tool of a harness with the same name (stays in `adapter`) | spec-01 §1 |
| **launch** | one execution of an agent, or of the tests (`L17`) | the start of a wave (WV-01, CG-22 say "launch") or of the working process: code says *start* | spec-01 §1 |
| **attempt** | the number of the work inside a loop; it chooses the model | a round; a launch done once more without counting (*relaunch*, CG-15) | CG-10, CG-32 |
| **round** | one check or one review inside a loop; what the loop counts | an attempt; a return (which is a round of the loop verification to code) | spec-01 §1, CG-40 |
| **check** | a yes-or-no question of a run (`K1`) | what the script verifies on a result (a *control*); what is verified before a start (a *condition to start*); the automatic checks of the repository (CI) | spec-01 §1, RN-10 |
| **criterion** | a state wanted at the end of a wave, with how it is observed (`C1`) | what a validator is given to judge by (CG-10: "the criteria" of a launch, qualified *criteria of the review*) | later.md, wave |
| **statement** | one numbered item of an accepted result, with its type and its `from` (`C1`, `NFR2`) | a sentence of a page; an instruction of the language | spec-01 §4 |
| **requirement** | a statement `FR` or `NFR` of a run | a line of the specifications (`CG-13`): code cites its number, never the word | CG-C0 |
| **demand** | a statement `N`, a quoted piece of the need, for whom and what for | the need itself (the whole text); a command | S-108 |
| **proof** | what shows that a check is true: a test or a shell command the script saw pass, or a reading | the evidence of a fact or of an item of knowledge: code says *evidence* | CG-C2 |
| **chain** | the statements in force and their links, from the need to the proofs | a list of runs that depend on each other (*dependencies*) | CG-C6 |
| **seen**, **confirmed** | *seen*: what the script observed at a run. *Confirmed*, of a criterion: observed at the closing | a decision or an item *confirmed* by the human: always qualified (criterion, decision, item) | CG-CA |
| **verdict** | `pass` or `rework`, given by a validator | the answer to a check (`yes`, `no`, `cannot tell`, RN-53); how a check was proven (RN-54: *proof*); a line of measures (CG-71) | CG-29 |
| **result** | what a launch returns, in the form given | a test report; the end of a wave (`reached`, `partly`, `not-reached`) | CG-12 |
| **state** | where a wave, a run or a task is, computed from the journal; in code, `State` is all that `evolve` computes from one journal | a mark; a file (`status.md` is a rendering) | CG-01 |
| **mark** | added to a state, not a state: of a wave, **paused** (set and lifted, with reasons) and **waiting** (computed) | a state: `waiting` is also one for a run and for a criterion, always qualified; the *mark of the processes* of a launch (qualified: *process mark*) | CG-91, later.md, wave §2 |
| **pause** | the mark *paused*: no new launch starts. Reasons: harness unavailable, foreign change, limit, defect, the human | a stop. `--now` adds a stop to it | CG-91 |
| **stop** | Runizer ends a process (a launch, with all it started), or the working process is found dead | a pause; the end of a loop (*loop stopped*, always qualified); a step that "asks to stop" (a question) | CG-16, CG-90 |
| **interruption** | a launch ended without a result, not by its own fault; the second at the same place stops the loop | a stop asked by the human, which is never counted | CG-46 |
| **go on** / **resume** / **follow** | *go on*: `start` without a need, after a stop. *Follow*: `start` shows a work that moves. *Resume*: lift a pause | each other | CG-90, CG-93, CG-B2 |
| **put back** | the script gives files the content of a restore point (CG-86), saving first what it replaces | work set aside then taken again (WV-52): code says *taken again*; a command: there is none (S-96); the kind of question `undo`, which means "what cannot be undone" | CG-86 |
| **given-up** / **failed** | *given-up*: an end of a run, asked or decided. *failed*: an end of a task | each other; "refused" (by the script, with an id); "rework" (by a validator); "dropped" (an operation of knowledge, or a command addressed to a working process that died) | RN-73, spec-03 §5 |
| **action** | something the script does to files or processes; `decide` gives actions, the engine has them done | a **command**, which someone else asks for: `pause --now` is a command, killing the launch is the action; an **effect**; a **plan action** (RN-45: the planned action that cannot be undone, one kind of action, always qualified) | CG-04 |
| **effect** | what an action has left on disk; a line reports it | something still to do | CG-03 |
| **command** | someone asks Runizer for a change, which may be refused: `start`, `answer`, `pause`, `resume`, `give-up`, `close`, which leave a line `asked` (except the first `start` with a need); `confirm` and `remove`, which change an item of knowledge, and leave this line only while a work moves | a *query*; an *action*; a **shell command** (`npm test`, CG-1A: always qualified) | CG-01, CG-96 |
| **query** | someone wants to see something, and nothing is written: `status`, `trace`, `measures`, the screens of the dashboard | a *question* (Runizer asks the human); a request (a web request to the dashboard, CG-95) | CG-95, CG-96 |
| **CLI command** | what is typed after `runizer`, or called as a tool of MCP: a command or a query. `mcp` and `dashboard` only open a door | a *command*, which changes something. **The specifications say "command" for all that is typed** | S-85, CG-94 |
| **line** | one fact in the journal, never changed; its `kind` names the fact | a line of measures (*measure*, CG-70); an event | CG-03 |
| **event** | what a harness emits while an agent works | the column "event" of the state tables of the specs: in code, a kind of line or a command | CG-17 |
| **question** / **answer** | what Runizer asks the human (`q-1`), and what the human says | what a launch is asked (*instructions*, CG-10); what a check asks and gets (*check*, *verdict*); the answer of a diagnosis (CG-53): code says *remedy* | CG-60, CG-64 |
| **rule** | an item of knowledge that must be respected | what the domain applies: code cites the requirement; a *control* | KN |
| **fact** | a statement `E`, with its evidence | an item of knowledge of type fact: *known fact*; what the journal says: *line* | CG-C1 |
| **closing** | the last step of a wave | the last phase of a run: *run closing*; the last commit | S-1, S-2 |
| **copy** | a second working folder of a repository: for a run done in parallel, or for a technical analysis, thrown away and never joined | a file saved before it is put back (CG-8A): code says *saved file*; a restore point | spec-01 §1 |
| **technical analysis** | one question measured for a solution or a design; it does not choose | steps 1 to 4 of a wave (`analysing`, `review-analysis`); a document of `docs/ana/` | AG-27 |
| **architecture document** | a file of the project, named by the design, changed by a task | an item of knowledge of the family `architecture` | RN-25 |
| **guide** | the text of one activity in a brief | a skill; the whole brief | GD-01 |
| **human** / **assistant** | *human*: who decides (the specs' H; `human:operator` in knowledge). *assistant*: an agent in the harness where the human talks; a user of Runizer. A command records `by: typed` or `by: assistant` | "user" (only in doors); "operator" in code (it is the word of this project's own documents) | S-45, S-91, CG-64 |

**Words of structure:** a **door** (`cli`, `mcp`, `dashboard`); the **working process**, the only one that decides and acts; a **piece**, a folder of `src/`; the **domain**, the pure piece; a **refusal**, a clear message with its exit code; a **defect**, which stops the program and keeps the journal (DR-08); **measures**, whose folder is `metrics/`.
