---
id: DEV-01
type: architecture
status: draft
concern: What is Runizer made of, and what does each piece know?
---

# C4 model, second draft

Three levels of the C4 model: the system among its neighbours, what runs and what is stored, the pieces of the program. The code itself is not drawn. **Only the pieces of part 1 are meant to be exact;** the others give the direction, and are looked at again when their part starts (S-78).

## 1. Context: the human talks with an assistant (S-91)

```mermaid
flowchart TB
  human["<b>Human</b><br/>gives a need, answers questions,<br/>reads the final page"]
  assistant["<b>Assistant, in a harness</b><br/>the conversation of the human"]
  runizer["<b>Runizer</b><br/>takes a change from the need<br/>to a verified result"]
  agents["<b>Agents, in a harness</b><br/>one launch per question asked"]
  repos["<b>Git repositories</b>"]
  tests["<b>Tests of the project</b>"]

  human -->|"talks"| assistant
  assistant -->|"commands or MCP"| runizer
  human -->|"dashboard; same commands;<br/>answers only they may give"| runizer
  runizer -->|"launches, watches, stops"| agents
  agents -->|"read and change files"| repos
  runizer -->|"restore points, commits"| repos
  runizer -->|"runs"| tests

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef system fill:#1168bd,stroke:#0b4884,color:#fff
  classDef other fill:#6b6b6b,stroke:#4a4a4a,color:#fff
  class human person
  class runizer system
  class assistant,agents,repos,tests other
```

- **The harness appears twice,** with two roles: the one where the human talks, and the ones Runizer launches. They may be the same product; they share nothing.
- **The assistant is a user, not a part.** It may pass on an ordinary answer. An action that cannot be undone, a loosened protection, a raised limit: the human types the command (S-45, CG-67).
- **Runizer never talks to a model** and never sees a login: the harness does (PR-17). It opens no connection to the network; git may, to read the origin (WV-47) or to push when the settings ask (CG-82).

## 2. What runs, what is stored

```mermaid
flowchart TB
  caller["<b>Assistant or human</b>"]
  subgraph rz["Runizer, on the machine of the human (Linux)"]
    door["<b>Command</b><br/>start, status, answer, undo...<br/>answers at once, then ends"]
    mcp["<b>MCP server</b><br/>runizer mcp: same commands,<br/>as long as the harness lives"]
    dash["<b>Dashboard</b><br/>runizer dashboard: local web<br/>server, reads only"]
    work["<b>Working process</b><br/>apart from the harness; the only one<br/>that decides and acts"]
    local[("<b>.runizer/local/</b><br/>journal, results, lock,<br/>restore points, pages")]
    kept[("<b>Committed files</b><br/>settings, measures,<br/>needs, knowledge")]
  end
  agent["<b>Harness of an agent</b><br/>one process per launch"]

  caller --> door
  caller --> mcp
  caller --> dash
  mcp -->|"does the same as"| door
  dash -->|"reads"| local
  dash -->|"reads"| kept
  door -->|"start: launches it"| work
  door -->|"adds what is asked,<br/>reads the outcome"| local
  work -->|"follows the journal,<br/>adds what was done"| local
  work --> kept
  work -->|"starts, watches, stops"| agent

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef run fill:#1168bd,stroke:#0b4884,color:#fff
  classDef store fill:#2f7d5b,stroke:#1f5a40,color:#fff
  classDef other fill:#6b6b6b,stroke:#4a4a4a,color:#fff
  class caller person
  class door,mcp,dash,work run
  class local,kept store
  class agent other
```

- **`start` launches the working process apart, and answers at once.** The work goes on when the command of the assistant ends (tried, `../ana/ana-20261222-trials.md`). **The work depends on no server:** the MCP server and the dashboard are doors, which may be closed at any time. No database. The working process ends when the work ends, or when only an answer is missing.
- **A command that asks for something adds a line to the journal,** "asked: pause". The working process sees it, decides, acts, and adds the line of what was done; the command reads the outcome there. There is no other channel: the journal stays the only source of state. When nothing works, the command also launches the working process, so that there is a single way of doing things. A demand to undo, give up or close, found long after a crash, is dropped and named, never applied late. **Waits for the operator: CG-01 says today that one process writes the journal.** It would become "one process decides and acts; a command only adds what is asked".
- **How the assistant knows that it is awaited:** a command that ends only when an answer is awaited or the work is over, which a harness can leave in the background. Proposed: `status --wait`.

## 3. The pieces of the program

```mermaid
flowchart TB
  subgraph doors["Doors"]
    cli["<b>cli</b><br/>commands"]
    mcp["<b>mcp</b><br/>same commands,<br/>for an assistant"]
    dash["<b>dashboard</b><br/>screens, reads only"]
  end
  commands["<b>commands</b><br/>one function per command,<br/>its rules and its answer"]
  engine["<b>engine</b><br/>waits, asks decide,<br/>has it done, writes the line"]
  decide["<b>decide</b><br/>lines = state; state + time =<br/>next actions. Touches nothing"]
  subgraph acts["Pieces that act"]
    agents["<b>agents</b><br/>brief, result, form"]
    workspace["<b>workspace</b><br/>git, restore points"]
    tests["<b>tests</b><br/>runs them, reads the result"]
    report["<b>report</b><br/>status, pages, measures"]
  end
  subgraph base["Base"]
    journal["<b>journal</b><br/>lines, results, lock"]
    settings["<b>settings</b><br/>read and checked"]
    process["<b>process</b><br/>the only one<br/>that knows Linux"]
  end
  adapter["<b>adapter</b><br/>the only one<br/>that knows a harness"]

  doors --> commands
  commands --> engine
  commands --> settings
  commands --> report
  engine --> decide
  engine --> acts
  engine --> journal
  engine --> process
  agents --> adapter
  adapter --> process
  workspace --> process
  tests --> process
  report --> process
  journal --> process

  classDef pure fill:#8a5a00,stroke:#5e3d00,color:#fff
  classDef piece fill:#1168bd,stroke:#0b4884,color:#fff
  classDef edge fill:#6b3fa0,stroke:#482a6d,color:#fff
  class decide pure
  class cli,mcp,dash,commands,engine,agents,workspace,tests,report,journal,settings piece
  class process,adapter edge
```

An arrow means "uses"; any other use is forbidden, and a test checks it (DR-04). **knowledge** comes with part 2 and is not drawn. Two small pieces are not drawn either: **model** (forms that several pieces share, identifiers), which all may use, and **files** (writing safely, DR-07), which all but `decide` may use. A piece that acts never uses another one.

| Piece | Holds | Part 1 | Later |
| --- | --- | --- | --- |
| **cli** | names of the commands, help, exit codes, answers readable by a program | `start`, `status`, `pause --now`, `undo`, `give-up`, `measures` | the others |
| **commands** | what each command accepts, refuses and answers; who may give it (CG-67, CG-96). The doors add nothing to it | the same | the others |
| **mcp** | the tools offered to an assistant, one per command (CG-94) | the same commands | the others |
| **dashboard** | a local web server and its screens: waves, one wave, one run (CG-95) | no, or one run (question) | all |
| **engine** | the checks before the first line; then waits for the end of an action, a new line of the journal, or a time | one run | several |
| **decide** | computes the state from the lines; gives what to start, what to stop, when to wake up | the states of part 1 | cut inside by subject: wave, run, loop, questions, tests, profile |
| **journal** | lines, accepted results, lock | all | locks of other repositories |
| **settings** | defaults, refusals by name | all keys; those not delivered are refused | |
| **process** | starting, time limits given by the caller, stopping a process and all it started | all | another system |
| **adapter** | command, models, events, quota, protected files of one harness | Claude Code | OpenCode (part 7) |
| **agents** | what a launch receives and returns | one role | the others |
| **workspace** | files changed, restore points, undoing | in the folder | commits (2), repositories (5), copies (6) |
| **tests** | the command given by the settings | complete | partial, durations |
| **report** | `status.md`, page, measures, message to the human | yes | wave |
| **knowledge** | items, evidence, index | no | reading (2), writing (3) |

**Compared with another cut,** by subject (wave, run, knowledge, each with its rules and its actions): easier to read, and for several agents at once; but nothing proves any more that the rules touch nothing, which is what makes stops and tests without tokens safe. Layers are kept, and `decide` is cut by subject inside.

## 4. How it goes on, and how it resumes

```mermaid
sequenceDiagram
  participant E as engine
  participant J as journal
  participant D as decide
  participant A as a piece that acts
  loop until the end, or until only an answer is missing
    E->>D: lines of the journal, time
    D-->>E: to start, to stop, when to wake up
    E->>A: starts or stops, without waiting
    A-->>E: later: it is over, with this result
    E->>J: one line, safe on disk
  end
```

**Each action says three things:** how to do it, how to find on disk that it was done, how to undo it. On resuming, the engine first stops the processes left alive, then for an action without its line asks "was it done?": yes, the line is written; no, it is undone and done again. An action that cannot be undone has a line before it, and the human is asked (CG-65). A launch cut short leaves a line of its own, and its identifier is not used again.

## 5. Not settled

- After `answer`, when nothing works: does the work go on by itself, or is `start` needed? Proposed: it goes on.
- Several runs at once (part 6), looked at again with S-89 at part 4.
