---
id: ANA-20261222-SETTINGS
type: analysis
status: decided
authority: decision-support
concern: Which settings does a project have?
---

# Settings of a project

**Decided, and carried by the specifications, which win since then.** Section 2 is still used by a specification. What follows is left as it was.

Asked by the operator on 2026-12-22: list the settings, and recommend. The settings are in one file that only the
human changes (S-29), and Runizer never changes them from its measures (S-35).

## 1. The settings

| Setting | Runizer, already decided | Recommendation |
| --- | --- | --- |
| Profile | LOW, MEDIUM, HIGH; LOW by default (S-23, S-26) | keep, with the three |
| Models behind the profile | small, medium, large, translated for each harness | **new:** `models`, optional, to replace one size, per harness. Applied after the ceiling: it changes the model behind a size, never the size allowed |
| Several repositories | none | **new:** a map (Q-1) |
| Commit | one per run by default (S-24, S-27) | keep |
| Branch | one per wave by default, or per run, or current | keep |
| Push | nothing leaves by default | one key, `exit`, with the pull request |
| Wave and run files in the commit | the project says (S-24) | **new:** `include_run_files`, no by default. "Its own rule" of commit is dropped: a script cannot apply it |
| Pull request | per run or per wave | **new:** `exit: none`, `push` or `pull-request`; it follows the branch, so per wave or per run without another key |
| Who merges | the project says | no key: Runizer never merges. To be added if the need appears |
| Line at the end of commits | none | **new** |
| Form of the message | the form of the project | no key: the contribution guide and the history give it |
| Permanent instruction | none | **new**, as "what the human always wants"; anything longer is knowledge |
| Parallel | runs only, off (S-30, S-134) | **new:** `parallel`, first version (S-58): `false`, a number, or `true` for 3. With it, `prepare`: the command that makes a copy ready |
| Limits | cost, duration, files off limits, only if given | **new:** `limits`, empty by default |
| Actions that cannot be undone | always asked (S-45) | **new:** `actions`, `allow` or `never`; the rest is asked (S-71) |
| Tools of the agents | none | **new:** `tools`, added to the short list (S-86) |
| Line pointing to knowledge | none | **new:** `index_line`, no by default (S-73) |
| Test command | in no document | **new:** `test`, command and folder, optional: given by the human, no agent can replace it by a weaker one. Otherwise knowledge gives it, or the first step finds it and a script tries it (CG-A0). `related`, `fast`, `report` and `share` are added (S-51, `ana-20261222-tests-over-time.md`, section 6) |
| Harness | chosen by the human | **new:** `harness`; without it, the one Runizer is launched from; if there is none (terminal, CI), the start is refused |

**Not settings:** the number of loops (it belongs to the profile), security (it belongs to the harness), the measures (always made; committed whenever the project commits, S-34),
the label of the runner (it belongs to the machine, given at launch).

## 2. The rules

**First:**

- **Everything is optional.** No file: the defaults.
- **An unknown key or value is refused before anything is written.** A removed key is refused with what to write instead.
- **The file is committed with the project;** no personal file on top. The command that tells the human is not a setting of the project: it stays on their machine (S-44).
- **What the file changes is shown** at the start of the wave.

**New, so that no agent loosens a protection:**

- **The launch may only choose** the profile, the harness, the line at the end of commits and the label of the runner, or make a limit tighter. An assistant
  often launches Runizer: it must not be able to allow a pull request.
- **The file is read once,** at the start of the wave. A limit reached may be raised by the human for this wave only (S-45). A script refuses a run that changes it: such a change is proposed to the human as a new need.
- **No setting lifts an escalation,** except the actions that cannot be undone named one by one under `actions: allow` (S-71).

**What goes together:**

| `commit` | `branch` | `exit` | Parallel runs |
| --- | --- | --- | --- |
| `never` | `current`, taken by itself; another value is refused | `none`; another value is refused | done one after the other, and Runizer says so |
| `per-run` | `current` | `none`, or `push` after each run; `pull-request` is refused | done one after the other, and Runizer says so |
| `per-run` | `wave` | `push` after each run; `pull-request` once, at the closing of the wave | allowed |
| `per-run` | `run` | `push` and `pull-request` at the closing of each run | allowed |

**Refused in the first version** ("not delivered yet", CG-27): `branch: run`, `exit: pull-request`, and `commit: never` for the project in a wave. The table applies to each repository; one on `commit: never` is only read (CG-8C).

## 3. The file

A complete example. An absent key takes its default, shown on the right.

```yaml
# .runizer/settings.yaml
harness: claude-code             # the one Runizer is launched from
profile: LOW                     # LOW
instruction: "Answer in English."   # none
parallel:
  runs: 2                        # false; a number, or true for 3
repos:                           # default: this repository alone, with the values below
  main:
    path: .
    branch: wave                 # wave | run | current
    commit: per-run              # per-run | never
    exit: none                   # none | push | pull-request
    test: {run: make test, in: .}   # none: found by the first step; also related, fast, report, share
    prepare: {run: make install, in: .}   # none: found by the first step; makes a copy ready, for parallel runs
  api:                           # another repository, with the same keys
    path: ../api
    test: {run: npm test, in: .}
include_run_files: false         # false; the files are in the project
commit_trailer: "Refs: ABC-1"    # none
limits:                          # none
  cost: 20                       # US dollars, computed from the tokens
  duration: 8h                   # waiting left out
  off_limits: [infra/prod/]
actions:                         # none: everything that cannot be undone is asked
  allow:                         # exact command and target
    - {run: make migrate-test, target: test database}
  never:                         # a command or a target
    - {target: production}
tools: [mcp__jira]               # none; added to the short list given to every agent
index_line: true                 # false; a line in the instruction file points to knowledge
models:                          # those of the profile
  claude-code: {medium: sonnet}
```

Most projects need no file, or two or three lines.

**Counter-review:** a fresh agent found that a launch could widen what the file forbids, and that some combinations were invalid or undefined. Section 2 was
rewritten.

## 4. Questions for the operator

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| Q-1 | Several repositories in one wave? | **Accepted (S-36):** keep the map in the form now, deliver one repository first. **Changed by S-58:** several from the first version | adding it later would change the form of the file. |
| Q-2 | The rest of the table? | **Accepted (S-38):** as recommended | completes what was decided |
