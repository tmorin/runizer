---
id: DEV-01
type: architecture
status: draft
concern: What is Runizer made of, and what does each piece know?
---

# C4 model, first draft

Three levels of the C4 model: the system among its neighbours, what runs and what is stored, the pieces of the program. The fourth level, the code, is not drawn: it would be out of date at once. Drawn for the whole first version; the last column of section 3 says in which part each piece comes (S-84). This document says where things are; what they must do is in `../spec/`.

## 1. Context

```mermaid
flowchart TB
  human["<b>Human</b><br/>gives a need, answers questions,<br/>reads the final page"]
  runizer["<b>Runizer</b><br/>takes a change from the need<br/>to a verified result"]
  harness["<b>Agent harness</b><br/>Claude Code, later OpenCode"]
  model["<b>Model provider</b>"]
  repos["<b>Git repositories</b><br/>the project, and others declared"]
  tests["<b>Tools of the project</b><br/>tests, preparation of a copy"]
  told["<b>Command of the human</b><br/>tells them that they are awaited"]

  human -->|"commands, answers"| runizer
  runizer -->|"status, questions, final page"| human
  runizer -->|"launches agents, reads their results"| harness
  harness -->|"with its own login"| model
  harness -->|"agents read and change files"| repos
  runizer -->|"restore points, commits, branches"| repos
  runizer -->|"runs"| tests
  runizer -->|"calls, if set"| told

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef system fill:#1168bd,stroke:#0b4884,color:#fff
  classDef other fill:#6b6b6b,stroke:#4a4a4a,color:#fff
  class human person
  class runizer system
  class harness,model,repos,tests,told other
```

- **Runizer never talks to a model** and never sees a login: the harness does (PR-17).
- **Runizer itself opens no connection to the network.** Git may: to read the origin (WV-47), and to push when the settings ask for it (CG-82).

## 2. Containers: what runs, what is stored

```mermaid
flowchart TB
  human["<b>Human</b>"]
  subgraph machine["Machine of the human (Linux)"]
    subgraph rz["Runizer"]
      work["<b>Working process</b><br/>holds the lock, writes the journal:<br/>start, or undo and confirm<br/>when nothing else works"]
      ask["<b>Short commands</b><br/>status, measures, answer, pause...<br/>same program, another terminal"]
      local[("<b>.runizer/local/</b><br/>journal, lock, restore points,<br/>results, pages. Never committed")]
      kept[("<b>.runizer/ and docs/knowledge/</b><br/>settings, measures, needs,<br/>knowledge. Committed")]
      account[("<b>Folder of the account</b><br/>command that tells the human,<br/>copies for parallel runs")]
    end
    agent["<b>Harness process</b><br/>one per launch"]
    tools["<b>Tests of the project,<br/>command of the human</b>"]
    code[("<b>Repositories</b>")]
  end

  human --> work
  human --> ask
  work -->|"writes, then reads again on resuming"| local
  work --> kept
  work --> account
  ask -->|"reads"| local
  ask -->|"reads the measures"| kept
  ask -->|"requests"| work
  work -->|"starts, watches, stops"| agent
  work -->|"runs"| tools
  agent --> code
  work -->|"git"| code

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef run fill:#1168bd,stroke:#0b4884,color:#fff
  classDef store fill:#2f7d5b,stroke:#1f5a40,color:#fff
  classDef other fill:#6b6b6b,stroke:#4a4a4a,color:#fff
  class human person
  class work,ask run
  class local,kept,account store
  class agent,tools,code other
```

- **One program, no server, no database.** The working process stays while something can move (CG-62) or while a pause for the quota waits (CG-92). It ends when only an answer is missing: nothing runs then.
- **The state is in the journal only** (CG-01). The pages are made from it and can be made again.
- **How a short command reaches the working process** when there is one, and writes when there is none (an answer given while nothing runs), is not settled: section 5.

## 3. Components: the pieces of the program

```mermaid
flowchart TB
  cli["<b>cli</b><br/>commands, terminal"]
  loop["<b>engine</b><br/>decide, do, write; again"]
  decide["<b>decide</b><br/>state + time = next actions.<br/>Touches nothing"]
  subgraph acts["Pieces that act"]
    agents["<b>agents</b><br/>brief, result, checks of the form"]
    workspace["<b>workspace</b><br/>git, restore points, files changed"]
    tests["<b>tests</b><br/>partial, complete, durations"]
    knowledge["<b>knowledge</b><br/>items, evidence, index"]
    report["<b>report</b><br/>status, pages, measures, message"]
  end
  subgraph base["Base"]
    journal["<b>journal</b><br/>lines, state, lock"]
    settings["<b>settings</b><br/>read, checked, refused by name"]
    process["<b>process</b><br/>start, watch, stop a tree.<br/>The only one that knows Linux"]
    model["<b>model</b><br/>forms, identifiers, states, actions.<br/>Touches nothing; all may use it"]
  end
  adapter["<b>adapter</b><br/>one per harness.<br/>The only one that knows it"]

  cli --> loop
  cli --> settings
  loop --> decide
  loop --> journal
  loop --> acts
  loop --> process
  cli --> report
  cli --> journal
  agents --> adapter
  adapter --> process
  tests --> process
  workspace --> process
  knowledge --> process
  report --> process
  journal --> process

  classDef pure fill:#8a5a00,stroke:#5e3d00,color:#fff
  classDef piece fill:#1168bd,stroke:#0b4884,color:#fff
  classDef edge fill:#6b3fa0,stroke:#482a6d,color:#fff
  class decide,model pure
  class cli,loop,agents,workspace,tests,knowledge,report,journal,settings piece
  class process,adapter edge
```

An arrow means "uses". Every piece may also use `model`; the arrows to it are not drawn. Any other use is forbidden, and a test checks it (DR-04). A piece that acts never uses another one: the engine passes from one to the next what they need.

| Piece | Holds | Specification | Part |
| --- | --- | --- | --- |
| **model** | the forms of the data, the identifiers, the names of states and actions | CG-08, CG-12 | 1, then each part |
| **cli** | names of the commands, help, exit codes | CG-06, CG-22, S-85 | 1 |
| **engine** | the loop: reads the state, asks `decide`, has the action done, writes the line | CG-01, CG-03, CG-90 | 1 |
| **decide** | the rules: states of a wave, a run, a task; loops, diagnosis, escalation, profile | most of `spec-02` and `spec-03`; CG-09, CG-1A, CG-46, CG-60 to CG-6G | 1, then each part |
| **journal** | the lines, the state computed from them, the locks | CG-01 to CG-06, CG-8D | 1; other repositories in 5 |
| **settings** | `settings.yaml`, defaults, refusals | CG-20 to CG-28 | 1 |
| **process** | starting; the time limits given by the caller; stopping a process and all it started; is this process alive? | CG-16, CG-AG | 1 |
| **adapter** | command, models, events (so what a step is, for the silence of CG-16), quota of one harness | CG-16, CG-17, PR-16 | 1; OpenCode in 7 |
| **agents** | what a launch receives; the form of what it returns | CG-10 to CG-15 | 1, then 2 |
| **workspace** | restore points, files changed, commits, branches, copies | CG-80 to CG-8I | 1; commits in 2; repositories in 5; copies in 6 |
| **tests** | the test command, then partial and complete passes, durations | CG-A0 to CG-AG | 1, then 2 to 5 |
| **report** | `status.md`, pages, measures, message to the human | CG-02, CG-69, CG-6A, CG-70 to CG-76 | 1, then each part |
| **knowledge** | reading, then writing and checking items | `spec-04` | 2 to read, 3 to write, 4 for the wave |

Against the first cut in `ana-20261222-part-1.md`: the lock joins `journal`, as both protect the same thing; `agents` is apart from `adapter`, so that a second harness brings only what is its own; the loop leaves the command line and becomes `engine`; `model` and `tests` are new; `restore` is now `workspace`, and `launch` is `process`. This document wins for the names.

## 4. One step, from the state to the line

```mermaid
sequenceDiagram
  participant E as engine
  participant J as journal
  participant D as decide
  participant A as a piece that acts
  E->>J: read the state
  E->>D: state, time
  D-->>E: next actions
  E->>A: do one (a launch, a commit, tests)
  A-->>E: what happened
  E->>J: write the line, safe on disk
  Note over E,J: a crash before the line: the action is found again on disk, or undone and done again.
  Note over E,J: an action that cannot be undone: a line first (CG-65)
```

## 5. Not settled

- **Requests between terminals.** Proposed: a short command writes a request file in `local/`; the working process reads it and is the only one to write the journal. When nothing works, the command takes the lock and writes the line itself. To be tried before it is coded.
- **Parallel runs (part 6).** One engine for several runs, as CG-01 asks: `decide` already returns several actions. To be looked at again with S-89 at part 4.
