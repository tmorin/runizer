---
id: DEV-01
type: architecture
status: draft
concern: What is Runizer made of, and what does each piece know?
---

# C4 model, third draft

Three levels of the C4 model: the system among its neighbours, what runs and what is stored, the pieces of the program. The code itself is not drawn. It describes the whole first version, whatever the order in which it is made.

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
  assistant -->|"CLI commands or MCP"| runizer
  human -->|"dashboard; same CLI commands;<br/>answers only they may give"| runizer
  runizer -->|"launches, watches, stops"| agents
  agents -->|"read and change files"| repos
  runizer -->|"restore points, commits"| repos
  runizer -->|"runs"| tests
  runizer -->|"message: answer awaited,<br/>pause, end"| human

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef system fill:#1168bd,stroke:#0b4884,color:#fff
  classDef other fill:#6b6b6b,stroke:#4a4a4a,color:#fff
  class human person
  class runizer system
  class assistant,agents,repos,tests other
```

- **The harness appears twice,** with two roles: the one where the human talks, and the ones Runizer launches. They may be the same product; they share nothing.
- **The assistant is a user, not a part.** It may pass on an ordinary answer or a "no", and ask `pause`, `resume`, `give-up` and `close` (S-101). To allow an action that cannot be undone, loosen a protection or raise a limit, the human types the CLI command (S-45, CG-67).
- **Runizer never talks to a model** and never sees a login: the harness does (PR-17). It opens no connection to the network; git may, to read the origin (WV-47) or to push when the settings ask (CG-82).

## 2. What runs, what is stored

```mermaid
flowchart TB
  caller["<b>Assistant or human</b>"]
  subgraph rz["Runizer, on the machine of the human (Linux)"]
    door["<b>Command line</b><br/>start, status, answer, pause...<br/>start follows the work"]
    mcp["<b>MCP server</b><br/>runizer mcp: same CLI commands,<br/>as long as the harness lives"]
    dash["<b>Dashboard</b><br/>runizer dashboard: local web<br/>server, reads only"]
    work["<b>Working process</b><br/>apart from the harness; the only one<br/>that decides and acts"]
    local[("<b>.runizer/local/</b><br/>journal, results, lock,<br/>restore points, pages")]
    kept[("<b>Committed files</b><br/>settings, measures,<br/>needs, knowledge")]
    account[("<b>Account of the human</b><br/>message command (CG-6A),<br/>copies of parallel runs<br/>and of technical analyses")]
  end
  agent["<b>Harness of an agent</b><br/>one process per launch"]

  caller --> door
  caller --> mcp
  caller --> dash
  mcp -->|"does the same as"| door
  dash -->|"reads"| local
  dash -->|"reads"| kept
  door -->|"reads"| kept
  door -->|"start: starts it"| work
  door -->|"adds what is asked,<br/>reads the outcome"| local
  work -->|"follows the journal,<br/>adds what was done"| local
  work --> kept
  work --> account
  work -->|"starts, watches, stops"| agent

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef run fill:#1168bd,stroke:#0b4884,color:#fff
  classDef store fill:#2f7d5b,stroke:#1f5a40,color:#fff
  classDef other fill:#6b6b6b,stroke:#4a4a4a,color:#fff
  class caller person
  class door,mcp,dash,work run
  class local,kept,account store
  class agent other
```

- **`start` starts the working process apart, and follows it** (S-95, CG-B1, CG-B2). The work goes on if `start` is cut (tried, `../ana/ana-20261222-trials.md`). **The work depends on no server:** the MCP server and the dashboard are doors, which may be closed at any time. No database. The working process ends when the work ends, or when only an answer or a `resume` is missing; it stays, asleep, during a pause for the quota.
- **A command adds a line to the journal,** "asked: pause". The working process sees it, decides, acts, and adds the line of what was done; the command reads the outcome there. The journal stays the only source of state. If there is no working process, the command starts one, which does the same. The mechanism is in `dev-05-interfaces.md`, section 1.
- **One exception, `start` with a need:** there is no journal yet. `start` gives the need to the working process, which checks the conditions to start, then creates the journal; a refusal comes back to `start` directly, and nothing is written (CG-21, WV-02).
- **What was asked to a working process that died before reading it,** if it is a `give-up`, a `close`, a `resume` or a yes to what cannot be undone, is dropped and named, never applied late (S-99, CG-B5).
- **How the assistant knows that it is awaited:** `start` ends, and the harness tells the assistant (`dev-05-interfaces.md`, section 5).
- **One lock per working folder, and one in each repository declared** (CG-06, CG-8D, S-97) say who works there. Tried: when several processes find the lock of a dead one, a simple file gave several winners, 12 times out of 40. Taking over is therefore done under a second file, created by one process only. Before a wave has a journal, it is what decides between two `start`.

## 3. The pieces of the program

Two ideas shape this cut. **Commands are apart from queries** (CQRS): a **command** asks for a change and may be refused (`start`, `pause`); a **query** shows something and never changes anything (`status`, `trace`). An **action** is neither: it is what the engine decides to do by itself (launch an agent, commit). **The code speaks the language of the specifications** (from DDD): the rules live in one pure piece, `domain`, cut by subject of the business, with the words of `dev-04-words.md`.

```mermaid
flowchart TB
  subgraph doors["Doors"]
    cli["<b>cli</b>"]
    mcp["<b>mcp</b>"]
    dash["<b>dashboard</b><br/>reads only"]
  end
  commands["<b>commands</b><br/>start, answer, pause, resume,<br/>give-up, close..."]
  queries["<b>queries</b><br/>status, trace, measures, screens"]
  engine["<b>engine</b><br/>the working process"]
  subgraph acts["Pieces that act"]
    agents["<b>agents</b>"]
    workspace["<b>workspace</b>"]
    shell["<b>shell</b>"]
    knowledge["<b>knowledge</b>"]
  end
  subgraph pure["Pure: touch nothing"]
    report["<b>report</b><br/>state to page, status, measures"]
    domain["<b>domain</b><br/>accept, evolve, decide<br/>wave, run, loop, question, tests,<br/>statement, knowledge, profile, changes"]
  end
  journal["<b>journal</b><br/>lines, results, locks"]
  adapter["<b>adapter</b><br/>the only one that knows a harness"]

  cli --> commands
  mcp --> commands
  cli --> queries
  mcp --> queries
  dash --> queries
  commands -->|"adds what is asked"| journal
  commands -.->|"starts"| engine
  commands -->|"start follows"| queries
  commands -->|"confirm, remove"| knowledge
  queries --> report
  queries -->|"reads"| journal
  engine -->|"adds what was done"| journal
  engine --> report
  engine --> acts
  engine -->|"what now?"| domain
  commands -->|"is it possible?"| domain
  report --> domain
  agents --> adapter

  classDef pureC fill:#8a5a00,stroke:#5e3d00,color:#fff
  classDef piece fill:#1168bd,stroke:#0b4884,color:#fff
  classDef edge fill:#6b3fa0,stroke:#482a6d,color:#fff
  class domain,report pureC
  class cli,mcp,dash,commands,queries,engine,agents,workspace,shell,knowledge,journal piece
  class adapter edge
```

An arrow means "uses". The table gives all the uses allowed, base included; a test refuses any other (DR-04).

| Piece | May use |
| --- | --- |
| `cli`, `mcp`, `dashboard` | `commands` (not `dashboard`), `queries`, `domain` |
| `commands` | `domain`, `journal`, `queries`, `knowledge`; `process`, to start `engine` and for the clock |
| `queries` | `domain`, `journal`, `report`, `settings`, `files`; `process`, for the clock |
| `engine` | `domain`, `report`, `journal`, the four pieces that act, `settings`, `files`; `process`, for the clock only |
| `agents` | `domain`, `adapter`, `files`, `process` |
| `workspace`, `shell`, `knowledge` | `domain`, `files`, `process`; never each other |
| `adapter` | `domain`, `process`, `files` |
| `journal`, `settings` | `domain`, `files`, `process` |
| `report` | `domain` |
| `domain`, `files`, `process` | nothing |

**Who does what is not obvious:**

- `agents` writes what a launch receives (CG-10), and hands on what the adapter knows: protected files, quota.
- `engine` gathers the measures and copies them at a commit (CG-07); `report` only gives them their form.
- A door says a fact, "typed in a terminal" or "from inside a launch"; `accept` judges it (CG-67, CG-96).
- `domain` judges the result of an agent (form, links between statements, what is refused); `agents` only brings it back.
- **The engine must not become the place where everything goes.** One action is one call to one piece that acts. The engine has no condition on the state: a sequence is several `decide`. The conditions to start are actions like the others.

| Piece | Holds | Touches the outside |
| --- | --- | --- |
| **cli**, **mcp**, **dashboard** | doors: names, help, exit codes; tools for an assistant (CG-94); screens (CG-95). They add no rule | yes |
| **commands** | one per change that may be asked. Each one: is it possible (`accept`)? add the line `asked`; start the working process if there is none; wait for the outcome. `start` then follows the work, as a query does, and adds the line `announced`: up to which line everything was said (CG-B1). `confirm` and `remove` (KN-54) need no wave: they change the item of knowledge, as the human could by hand, without a line. While a work moves, they leave a line `asked` like the others, so that the change is not taken for that of an agent | adds `asked` and `announced`; `confirm`, `remove`: one item |
| **queries** | what only shows: journal, state, `report` | reads only |
| **engine** | the working process: asks `decide`, has the actions done, adds the lines, writes the readable files, tells the human | yes |
| **domain** | the lines, the states, the actions, and all the rules, by subject | **no** |
| **report** | from a state to a page, a status, measures, a message | **no** |
| **agents**, **workspace**, **shell**, **knowledge** | a launch and its result; git, restore points, copies; the shell commands: tests of the project, checks, criteria, `prepare`, plan actions, the message to the human (CG-6A); the files of knowledge | yes |
| **adapter** | shell command, models, events, quota, protected files of one harness | yes |
| **journal**, **settings**, **files**, **process** | the base: lines, results, locks; settings; writing safely (DR-07); the only one that knows Linux, the clock and the timers (DR-0C) | yes |

**The domain is three functions, without any effect:**

| Function | Question | Used by |
| --- | --- | --- |
| `accept(state, command)` | Is this command possible now? Yes, or a refusal with the id of its requirement | `commands`, to refuse at once; `decide`, whose answer counts |
| `evolve(state, line)` | What is the state after this line? `journal` gives each line with the accepted result it names, so that nothing is read here | all who need the state |
| `decide(state, now)` | What is to be done now? A list of actions; one of them is only "add this line". `now` holds the time, and which working process asks (CG-B5) | `engine` |

**A launch leaves two lines,** `launch-started` and `launch-ended`: between them it moves, and `pause --now` knows what to stop. `accept` is only a shortcut that refuses at once, without starting a process; `decide` has the last word.

**Inside `domain`, the arrows go one way:** `wave` uses `run`; both use `loop`, `question`, `tests`, `statement` (the chain, S-107), `profile`, `changes` and `knowledge`; none of these uses `run` or `wave`. States are written so that most impossible ones do not compile; the sketch does not do it yet.

**Not taken from CQRS and DDD,** as one journal and one working process make them useless: a second store for reading, a bus of messages, one class per command, aggregates, repositories, factories, several "contexts", copies of the state. Replaying a journal of 20 000 lines takes less than 0.1 s.

**Tried in a sketch** (`spikes/trials/domain/`), with one run: a pause at once then a resume; two answers to the same question (the first wins, the second is refused by name); an old `give-up`, dropped. The whole run, the wave and parallel runs were tried on a model (`spec-07-engine.md`, section 7).

## 4. How it goes on, and how it starts again after a stop

```mermaid
sequenceDiagram
  participant E as engine
  participant J as journal
  participant D as domain
  participant A as a piece that acts
  loop until the end, or until only an answer or a resume is missing
    E->>D: decide: state, now
    D-->>E: to start, to stop, when to wake up
    E->>A: starts or stops, without waiting
    A-->>E: later: it is over, with this result
    E->>J: one line, safe on disk
  end
```

When it goes on after a stop, the engine first stops the processes left alive, except an action that cannot be undone, which is left to finish; then it follows the three rules of `spec-07-engine.md`, section 4: find the commit, never guess an action that cannot be undone, do the rest again. An action that cannot be undone has a line before it, and the human is asked (CG-65). A launch cut short has its own line of end, `launch-ended` with `lost` (FM-52), and its identifier is not used again.

**When the working process itself fails** (a defect, DR-08), it is detached and nobody sees it. It leaves its message in `.runizer/local/`; `start` and `status` show it, instead of waiting without end.

**Known limits.** The folder must be on a disk of the machine: writing lines from several processes was tried there only, not on a network folder. Timers stop while the machine sleeps: the clock is looked at every minute. A lock seen from another container cannot be checked by its process: the working process refreshes it, and it counts as dead after five minutes without a sign.

## 5. Not settled

- Several runs at once: the three functions and our own engine hold on a model only; S-89 is looked at again when waves are made.
