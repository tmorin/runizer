---
id: DEV-05
type: architecture
status: draft
concern: How does the human use Runizer, and how do the systems talk to each other?
---

# Interfaces, first draft

`dev-01-c4.md` says what the pieces are. This page says what passes between them, who waits for whom, and what the human sees. The examples of screens show the content, not the final words.

## 1. The work is asynchronous, the commands are not

**A wave lasts hours; a command lasts a second.** `start` launches a **working process** apart, answers and ends. The work goes on alone.

Could `start` simply stay until the end, left in the background by the harness? It is simpler to say, and was argued seriously. It loses three things that are required:

| What is lost | Why |
| --- | --- |
| **The rest goes on while a question waits** (CG-62) | to announce a question, the command would have to end, and stop the work that does not depend on it |
| **A pause lets a launch finish** (CG-91) | the only way to pause would be to kill, and pay again for the work of the agents |
| **A wave of hours, alone, at night** | a harness limits its commands: in the Claude Code of today, 30 minutes by default in the background, 2 hours at most. By MCP, a call is shorter still |

And it saves almost nothing: the journal, the lock and the resuming are needed anyway. A service always there, for all projects, was set aside too: to install, to watch, to update, for no need here.

**The asynchronism stays inside.** For who types, a command answers "accepted" or "refused, because...". Only `answer`, `pause`, `resume`, `give-up` and `close` speak to a work that is moving. The working process ends by itself when the work is over, or when only an answer is missing. During a pause for the quota it stays, asleep, as it goes on by itself (CG-92).

**How a command reaches the working process** (waits for P-9, which changes CG-01):

```mermaid
sequenceDiagram
  participant C as Command
  participant J as Journal
  participant W as Working process
  C->>J: asked: pause
  opt no working process
    C->>W: launches it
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
  assistant <-->|"2. commands or MCP"| runizer
  human -->|"3. same commands; answers<br/>only they may give"| runizer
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
| 2 | assistant, Runizer | a command, or a tool of `runizer mcp` | an ask or a read; an answer in text or JSON | the assistant, about a second. `status --wait` lasts until there is something to say. Two callers at once: the first answer wins, the second is refused by name | the work goes on; `status` says where it is |
| 3 | human, Runizer | a command typed in a real terminal | the same commands; and the answers that only they may give, on what cannot be undone, a protection, a limit (CG-67) | the human, about a second | typed again |
| 4 | Runizer, human | a page in the browser | waves, runs, tasks, questions. Reads only | nobody | started again; nothing is lost |
| 5 | Runizer, human | a command chosen by the human: mail, phone, sound (CG-6A) | which wave, why, where to answer | Runizer, 10 seconds at most | noted, nothing else changes |
| 6 | Runizer, agent | the harness, launched without a conversation, through the adapter | what a launch receives, in files (CG-10); one result in JSON (CG-12); what it does meanwhile | Runizer, without being blocked: other launches go on | no result or a bad one: once more, then diagnosis (CG-15) |
| 7 | Runizer, project | `git`, the test command | restore points, commits, results of the tests | Runizer, with a limit of time | the state is found again from the journal and the disk |
| 8 | human, project | their editor | their own changes | nobody | a file changed by the human is never lost; if it touches the work, the wave pauses and says so (CG-8A, CG-91) |

**An agent never talks with Runizer while it works.** It receives a brief, returns a result, and ends: it asks nothing on the way, and drives nothing; it may only read the state (CG-96).

## 3. Four scenes

### From the need to the result

```mermaid
sequenceDiagram
  actor H as Human
  participant A as Assistant
  participant R as Runizer
  participant G as Agents
  H->>A: let users export their invoices
  A->>R: start "..."
  R-->>A: accepted, w-12
  A-->>H: it is started, I tell you
  A->>R: status --wait (in the background)
  loop alone, for hours
    R->>G: launch, with what it needs
    G-->>R: result
    R->>R: tests, checks, commits
  end
  R-->>A: over: reached, page of w-12
  A-->>H: done. Here is what changed
```

### Runizer needs an answer

```mermaid
sequenceDiagram
  actor H as Human
  participant A as Assistant
  participant R as Runizer
  R-->>H: message: your answer is awaited
  R-->>A: status --wait ends: question q-2
  Note over R: what does not depend on it goes on
  A-->>H: keep the old address? I advise yes
  alt ordinary question
    H->>A: yes
    A->>R: answer q-2 keep
  else cannot be undone, protection, limit
    A-->>H: type this yourself: runizer answer q-3 yes
    H->>R: runizer answer q-3 yes
  end
  R-->>A: accepted, the work goes on
```

### Stopping

```mermaid
sequenceDiagram
  actor H as Human
  participant A as Assistant
  participant R as Runizer
  participant G as Agents
  H->>A: stop, I need my machine
  A->>R: pause --now
  R->>G: stopped, with all they started
  R-->>A: paused. 1 launch will be done again
  H->>A: you can resume
  A->>R: resume
  R->>G: a new launch of the same work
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
  R-->>A: w-12 goes on from its journal
```

## 4. What a command answers

The same content in two forms: text for a human, JSON for a program (`--json`, and always by MCP).

| Field | Holds |
| --- | --- |
| outcome | `accepted`; `refused`, with the reason; `pending`: asked, not seen yet |
| questions | those open, with their options, the advice, and **who may answer**: the human alone, or the assistant for them |
| next | the commands that make sense now |

`next` and "who may answer" let any assistant drive Runizer without having learnt it. The exit code says the same as the outcome.

## 5. How the assistant is told

This is the weak point: **no way to wake an assistant is both stable and common to the harnesses.** What works everywhere is that a harness tells its assistant when a command left in the background ends.

| Way | When |
| --- | --- |
| `status --wait`, by the command line, in the background | the usual one. The waking was tried with Claude Code in a cloud session, not yet the whole chain. It ends when an answer is awaited, at a pause, when the work is over, or when nothing works any more. The harness stops it after a time (30 minutes by default in Claude Code): the assistant launches it again, as it only reads |
| the message to the human (5 in the table) | if they set one. The only one left when the conversation is closed, or when the quota shared by the assistant and the agents is used up |
| MCP | the assistant asks for the state when the human speaks. A call cannot last for hours |

Harnesses and MCP are preparing better ways (messages sent to a conversation, tasks, events), all experimental on 2026-12-23. They would be added for one harness, never required.

## 6. The first use

Three things are set once: Runizer is installed; the harness of the human is told about it (MCP server registered, or a few lines in the instructions of the project); the human chooses, if they wish, the command that sends them a message, in their own account and not in the project (CG-6A). How `runizer` helps to do this is to be designed.

## 7. Not settled

- **Not tried:** the end of a session of the system that kills the processes of the user; a sandbox; OpenCode as the harness of the human.
- CG-69 says that a question is "shown in the terminal": the working process has none. It should say `status.md` and `status --wait`.
- Section 3 supposes `pause --now` (P-10), and `undo` removed.
