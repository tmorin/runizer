---
id: DEV-05
type: architecture
status: draft
concern: How does the human use Runizer, and how do the systems talk to each other?
---

# Interfaces, first draft

`dev-01-c4.md` says what the pieces are. This page says what passes between them, who waits for whom, and what the human sees. The examples of screens show the content, not the final words.

## 1. One CLI command to follow, a work apart

**`start` stays open and shows the work, as an ordinary program.** The harness leaves it in the background. It ends when there is something to say: a question, a pause, the end. Its end tells the assistant (S-95).

**Inside, the work is a process apart,** the working process. If `start` is cut, the work goes on, and `start` again follows it. If the work were inside `start`, three things would be lost:

| What would be lost | Why |
| --- | --- |
| **The rest goes on while a question waits** (CG-62) | to announce a question, `start` must end, and would stop the work that does not depend on it |
| **A pause lets a launch finish** (CG-91) | the only way to pause would be to kill, and pay again for the work of the agents |
| **A wave of hours, alone, at night** | a harness limits its shell commands: in Claude Code, none in a session open on the machine; in one without anybody, or in the cloud, 30 minutes by default in the background, 2 hours at most (its documentation, not tried). By MCP, a call is shorter still |

A service always there, for all projects, was set aside: to install, to watch, to update, for no need here.

Only `answer`, `pause`, `resume`, `give-up` and `close` speak to a work that is moving. They answer in about a second. The working process ends by itself when the work is over, or when only an answer or a `resume` is missing. During a pause for the quota it stays, asleep, and `start` stays with it (CG-B1, CG-92).

**How a command reaches the working process** (S-99, CG-01):

```mermaid
sequenceDiagram
  participant C as Command
  participant J as Journal
  participant W as Working process
  C->>J: asked: pause
  opt no working process
    C->>W: starts it
  end
  W->>J: sees the line, decides, acts
  W->>J: outcome: accepted, or refused
  J-->>C: outcome
  Note over C: after a few seconds without outcome: "asked, not seen yet"
```

**What the working process survives** (tried): the end of the command, the harness killed with all its group, the terminal closed. **What it does not:** the end of the machine, of a container, of a cloud session or of a sandbox that takes its processes with it. Then nothing is lost: `start` goes on from the journal (CG-90).

## 2. Who talks with whom

```mermaid
flowchart LR
  human(["<b>Human</b>"])
  assistant["<b>Assistant</b><br/>in a harness"]
  screen["<b>Dashboard</b><br/>in the browser"]
  runizer["<b>Runizer</b>"]
  agent["<b>Agents</b><br/>in a harness"]
  project["<b>Project</b><br/>git, files, tests"]

  human <-->|"1. conversation"| assistant
  assistant <-->|"2. CLI commands or MCP"| runizer
  human -->|"3. same CLI commands; answers<br/>only they may give"| runizer
  runizer -->|"4. progress"| screen --> human
  runizer -->|"5. a message: answer<br/>awaited, pause, end"| human
  runizer <-->|"6. launch, result"| agent
  runizer <-->|"7. changes, tests, commits"| project
  agent <-->|"files"| project
  human -->|"8. may edit<br/>files meanwhile"| project

  classDef person fill:#08427b,stroke:#052e56,color:#fff
  classDef system fill:#1168bd,stroke:#0b4884,color:#fff
  classDef other fill:#6b6b6b,stroke:#4a4a4a,color:#fff
  class human person
  class runizer,screen system
  class assistant,agent,project other
```

| # | Between | By | What passes | Who waits | If it breaks |
| --- | --- | --- | --- | --- | --- |
| 1 | human, assistant | the harness | words | — | Runizer goes on |
| 2 | assistant, Runizer | a CLI command, or a tool of `runizer mcp` | a command or a query; an answer in text or JSON | the assistant, about a second; `start` lasts until there is something to say; by MCP it answers at once (CG-94). Two callers at once: the first answer wins, the second is refused by name | the work goes on; `status` says where it is |
| 3 | human, Runizer | a CLI command typed in a real terminal | the same commands and queries; and the answers that only they may give: a yes to what cannot be undone, to a weaker protection, to a higher limit (CG-67) | the human, about a second | typed again |
| 4 | Runizer, human | a page in the browser | waves, runs, tasks, rounds, questions; each criterion with its state, its run and its proof (S-110). Reads only | nobody | started again; nothing is lost |
| 5 | Runizer, human | a shell command chosen by the human: mail, phone, sound (CG-6A) | which wave, why, where to answer | Runizer, 10 seconds at most | noted, nothing else changes |
| 6 | Runizer, agent | the harness, launched without a conversation, through the adapter | what a launch receives, in files (CG-10); one result in JSON (CG-12); what it does meanwhile | Runizer, without being blocked: other launches go on | no result or a bad one: once more, then diagnosis (CG-15) |
| 7 | Runizer, project | `git`, the shell command of the tests | restore points, commits, results of the tests | Runizer, with a limit of time | the state is found again from the journal and the disk |
| 8 | human, project | their editor | their own changes | nobody | a file changed by the human is never lost; if it touches the work, the wave pauses and says so (CG-8A, CG-91) |

**An agent never talks with Runizer while it works.** It receives its work, returns a result, and ends: it asks nothing on the way, and drives nothing; it may only read the state (CG-96).

## 3. Scenes and screens

### From the need to the result

```mermaid
sequenceDiagram
  actor H as Human
  participant A as Assistant
  participant R as Runizer
  participant G as Agents
  H->>A: let users export their invoices
  A->>R: start "..." (left in the background)
  R-->>A: accepted, w-12
  A-->>H: it is started, I tell you
  loop alone, for hours
    R->>G: launch, with what it needs
    G-->>R: result
    R->>R: tests, checks, commits
  end
  R-->>A: start ends: reached, page of w-12
  A-->>H: done. Here is what changed
```

### Runizer needs an answer

```mermaid
sequenceDiagram
  actor H as Human
  participant A as Assistant
  participant R as Runizer
  R-->>H: message: your answer is awaited
  R-->>A: start ends: question q-2
  Note over R: what does not depend on it goes on
  A-->>H: keep the old address? I advise yes
  alt ordinary question
    H->>A: yes
    A->>R: answer q-2 keep
  else cannot be undone, protection, limit
    A-->>H: type this yourself: runizer answer q-3 yes
    H->>R: runizer answer q-3 yes
  end
  A->>R: start (follows again)
```

### Stopping

```mermaid
sequenceDiagram
  actor H as Human
  participant A as Assistant
  participant R as Runizer
  participant G as Agents
  H->>A: stop, I need my machine
  A->>R: pause w-12 --now
  R->>G: stopped, with all they started
  R-->>A: paused. 1 launch will be done again
  H->>A: you can resume
  A->>R: resume w-12
  R->>G: a new launch of the same work
  A->>R: start (follows again)
```

### The conversation is closed, or the machine stops

```mermaid
sequenceDiagram
  actor H as Human
  participant A as Assistant
  participant R as Runizer
  H-xA: closes the conversation
  Note over R: goes on alone
  R-->>H: message: over, or answer awaited
  H->>A: new conversation: where are we?
  A->>R: status
  R-->>A: w-12, step 6, run 3 of 4
  Note over R: the machine stops: nothing works any more
  Note over H: no message is possible
  H->>A: go on
  A->>R: start
  R-->>A: w-12 goes on from its journal, and is followed
```

### Which run met which criterion?

The screen of a wave in the dashboard, and `runizer trace` without a name (CG-CA, CG-CC). Here, during the wave:

| Criterion | State | Runs | Proof |
| --- | --- | --- | --- |
| C1 A user gets a CSV of their invoices | seen true, at r02 | r02 | test `export.test.ts › seven columns` |
| C2 10 000 invoices in less than 5 s | under way | r01 done, r03 in its code | test `list.test.ts › pages`, seen green at r01 |
| C3 The button is on the page | **seen false,** at r05; at fault: r05 | r04 | test `page.test.ts › button`, red at r05 |
| C4 The page is easy to read | checks passed | r04 | reading by a validator, at r04 |
| C5 The old address still answers | waiting: question q-2 | r06 | |
| C6 The export exists in French | **no run:** r07 given up | | |

After the closing, each one is `confirmed`, `false` or `not observed`; the final page has the same table. A run alone shows its demands in the place of the criteria (CG-CB).

A click on C2, or `runizer trace C2`, shows its chain:

```
N2 "It must stay quick with many invoices"
└ C2 10 000 invoices in less than 5 s                 under way
  ├ r01/NFR1 a page of the list in less than 200 ms
  │ └ r01/K1 a page of 500, timed                     test list.test.ts › pages, seen green at r01
  └ r03/K2 an export of 10 000 lines, timed           no proof yet
```

## 4. What a CLI command answers

The same content in two forms: text for a human, JSON for a program (`--json`, and always by MCP).

| Field | Holds |
| --- | --- |
| outcome | of a command: `accepted`; `refused`, with the reason; `pending`: asked, not seen yet |
| questions | those open, with their options, the advice, and **who may give each one**: the human alone, or the assistant for them |
| next | the commands and queries that make sense now |

`next` and "who may give each one" let any assistant drive Runizer without having learnt it. The exit code is 0 for "accepted" and for every normal end of `start`, question and pause included: a harness shows another code as a failure (CG-B1).

## 5. How the assistant is told

This is the weak point: **no way to wake an assistant is both stable and common to the harnesses.** What works everywhere is that a harness tells its assistant when a shell command left in the background ends.

| Way | When |
| --- | --- |
| `start`, by the command line, in the background | the usual one. The whole path was tried with Claude Code (`../ana/ana-20261222-trials.md`). The harness says only that it ended: the assistant then reads its output. If the harness cuts it, the assistant starts it again: it follows the same work. When the human types an answer themselves, the assistant must launch it again too; it knows it when the human speaks |
| the message to the human (5 in the table) | if they set one. The only one left when the conversation is closed, or when the quota shared by the assistant and the agents is used up |
| MCP | the assistant asks for the state when the human speaks. A call cannot last for hours |

Harnesses and MCP are preparing better ways (messages sent to a conversation, tasks, events), all experimental on 2026-12-23. They would be added for one harness, never required.

## 6. The first use

Install, then ask (S-113 to S-118). Everything else is optional.

```mermaid
sequenceDiagram
  actor H as Human
  participant A as Assistant
  participant R as Runizer
  H->>H: npm install -g runizer@0.x.y
  H->>A: with runizer, fix the date in the invoice footer
  A->>R: --help
  A->>R: start --run "..." (left in the background)
  alt something is missing
    R-->>A: all the problems, with what to type. Nothing written
  else
    R-->>A: branch, files written, cost, tests: what will be done
    A-->>H: here is what it will do
    Note over R: works
    R-->>A: done. To keep: ... To drop: ...
  end
```

- **Optional:** lines in the instruction file, so that the assistant thinks of Runizer by itself; the MCP server, for an assistant without a shell; the shell command that sends a message (CG-6A); a settings file.
- **Rights:** agents have those that the harness already has in the folder (S-112, tried). A human who approves each request by hand has recorded none: the first start says which line to record (CG-B9).
- **To try without touching one's folder:** a worktree (S-97).
- **To leave:** `npm uninstall -g runizer`. `.runizer/`, `docs/knowledge/` and the branches stay, as plain files.

**Not tried:** a real assistant told only "with runizer".

## 7. Not settled

- **Not tried:** the end of a session of the system that kills the processes of the user; a sandbox; OpenCode as the harness of the human.
