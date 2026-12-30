---
id: PLAN-0.6
type: plan
status: draft
concern: What is the least that lets the human follow a work on the screen?
---

# Version 0.6, its next package: to see

The plan of WP-20 (`../roadmap.md`, section 4), a real need of the operator (S-195): following a work on the screen. The package before, the MCP server (WP-14), is finished: `../../spikes/trials/first-use/README.md`, step 4. This file is removed once the version is finished.

**At the end:** the human sees one page that says whether they are awaited, what moves, what is proven, and what the work took. How it reaches them is question 1 of section 8.

## 1. What exists, and what is missing

| The human asks | Today | Missing |
| --- | --- | --- |
| Am I awaited? What moves? | `status`, typed again each time; `start`, where the lines go by | a place that stays, and is up to date |
| What is proven already? | `wave.md`, written again only when a run ends. Before the closing it says "not looked at yet" for each criterion | the states of CG-CA, during the work |
| Where are the runs, the tasks, the rounds? | spread over the lines of `start` | one view |

All of it is in the journals: nothing new is recorded, and no agent is launched.

**Tried on 2026-12-30** (0 $, Chrome 158, a server of 15 lines): a page without any script, that asks for itself again every 2 seconds, stays where the reader had scrolled. A `<script>` and an `onerror` put in its text did not run. But a folded part closes at each refresh: nothing is folded.

## 2. The design

`runizer dashboard`: the same program, a third door beside `cli` and `mcp`, as `dev-01-c4.md` draws it. It uses `queries` only, adds no rule, and the work does not depend on it. No dependency.

**One page, made whole by the program, without any script,** for the work of this folder or, once it has ended, the last one:

1. **Where it is:** the question whole with the line to type, or what moves, the time and the cost. The words of `status`, less what stays in `local/` (section 3).
2. **Each criterion:** its state, the runs that promise it, their checks and the proof of each (for a run alone, its demands: CG-CB).
3. **The runs in order,** each with its phase; for the one that moves, its tasks and how many times each was asked.
4. **The last 30 lines,** in the words of `start`.

The title says it first: "awaited", "paused", "stopped", "works", "over". The page gives the time when it was made.

**Two ways to bring it to the human.** The page is the same:

| | A. A local server | B. One HTML file |
| --- | --- | --- |
| **How** | the command stays open and prints an address; the page asks for itself again every 10 seconds | the command writes the file in `.runizer/local/`, prints its path, and ends. The human opens it, or the assistant shows it |
| **From a session in the cloud** | **the address leads nowhere,** trial included. With `ssh`, a tunnel | works, if the harness can show a file: to be tried first |
| **Up to date** | by itself | **only when it is asked for again:** by the human, or by the assistant, which `follow` wakes at each stop |
| **To make and maintain** | `node:http`, the refusals of a request, the exceptions to the rules of modules and of tests (DR-13) | less: none of these |
| **Risks of its own** | another site, another account of the machine (section 3) | an old file taken for a new one: hence its time. Shown by the assistant, it leaves the machine |
| **Decisions to change** | none | S-93 and CG-95 (a server that follows, that writes nothing), S-102 (seen from the machine only) |

## 3. The security

| Danger | What is done |
| --- | --- |
| **A text of an agent, a need or the name of a test holds HTML** | all the HTML is made by one function that escapes what it is given, after `shown`, which takes out what hides or turns a text round. And the browser is told to run no script and to load nothing but our style (`Content-Security-Policy`) |
| **A only: another site, open in the same browser, reads the page** | it listens on `127.0.0.1` only, and refuses a request whose `Host` is neither `127.0.0.1` nor `localhost`, whatever the port, so that a tunnel (`ssh -L`) works. No other site may frame it |
| **A only: a request changes something** | nothing to change: `GET` only, no button, no form (S-102) |
| **A secret is shown** | only what the journals hold, which is public (FM-09). `statusOf` also prints the last words of a program and the message of a defect, which are in `local/`: the page calls it without them (`words`, `defect`), and says to type `runizer status` when there are some |

**A only, to be accepted knowingly: another account of the same machine can read it,** while it is open: the need, the criteria, the names of files. S-102 wants no secret in the address. The README says it.

## 4. The changes, in order

One change, one reading by a fresh agent, one commit (DR-20, DR-21). Way A adds the server to change 1.

| # | Change | Main rules | Seen when |
| --- | --- | --- | --- |
| 1 | **The door, and the page with its status and its last lines.** The words are those of `statusOf` and `followed`, not written twice. One line in `--help`, one paragraph in the README. A: the table of modules lets `dashboard`, and it alone, use `node:http`; DR-13 lets a test speak to this machine | CG-95, S-102, DR-04, DR-0B, FM-09 | one story `@common`: a work with the false harness, stopped at its question; the page gives it with the line to type, and nothing else has changed in the folder. One test where the title and the name of a test hold HTML; one where the last words and a defect are not on the page. A: one for each refusal, another `Host`, another method |
| 2 | **The criteria, the runs, the tasks.** The state of a criterion is one function of `domain`, and `wave.md` uses it too: its "not looked at yet" goes, and the exception of CG-CA with it | CG-CA, CG-CB, S-110 | one test in memory for each state that can be reached |
| 3 | **The trial** (section 6) | `../roadmap.md`, section 7 | its answers are written in `spikes/trials/first-use/README.md` |

**Corrected with them:** CG-95 and CG-CA (change 2), `dev-02-stack.md`, `dev-05-interfaces.md` section 3. **Removed:** `spikes/trials/dashboard/`, whose answer is in `../ana/ana-20261222-trials.md`.

**Put off, until missed.** The specifications ask for the first two:

| What | Why |
| --- | --- |
| The works side by side, the command `measures` (CG-76, `spec-06`, section 4) | there is little to compare: the form of the journal has changed often, and an older one is not read. It comes back when several works can be read. To count what was done again, the reason of a launch (`why`) is not enough: it stays `first` for a light work or a verification done again, and `cut` is a pause or an outage |
| The chain up to the words of the need (CG-CC), a page for each run | the pages of the project show it (S-177); the screen gives their path |
| A chart, a sound | the title is enough to know where it is |
| Several projects on one page, a browser opened by Runizer | one project at a time; the address or the path is printed |

## 5. The risks

| Risk | What is done |
| --- | --- |
| **The human is not at the machine where Runizer works** (a session in the cloud) | question 1 of section 8 |
| Reading the journal again at each page is slow | 20,000 lines take less than 0.1 s (`dev-01-c4.md`) |

## 6. The trial

**The question: from the screen alone, does the human know where the work is?** The false harness, slowed down, plays a wave of two runs in a project: a task refused then done again, a question, a pause, the end. The operator looks at the page only, from where they usually work, and says:

1. What moves now?
2. Am I awaited, and what do I type?
3. Which criteria are proven, and by what?
4. What did this work take?

Four right answers: the package is good. A wrong or a slow one: that part is corrected, and played once more. **0 $,** about ten minutes of the operator.

## 7. The package is finished when

The trial is good, and the checks are green with Node 24 and 26. The proof of the roadmap, "a wave followed on the screen", is this one. The next real wave of the operator is followed on it too, at no cost of its own: what is missed there comes out of the list put off.

## 8. What the operator decides

| # | Question | Advice |
| --- | --- | --- |
| 1 | **A, a local server, or B, one HTML file?** (section 2) | **B:** it serves from a session in the cloud and on a machine, for less code and fewer risks. What it loses is the page that follows by itself; A can be added on the same page if that is missed. If you always look from the machine where Runizer works, A |
| 2 | May the works side by side, and `measures`, wait? The roadmap names them in WP-20 | yes, until several works can be read |
| 3 | A only: other accounts of the same machine can read it while it is open: accepted? | yes, said in the README. Otherwise a secret in the address, against S-102 |
