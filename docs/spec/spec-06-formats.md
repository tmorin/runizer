---
id: SPEC-06
type: specification
status: accepted
concern: The exact form of what Runizer reads and writes
---

# Formats

What each file, message and result looks like. What they mean is in the other specifications. The examples are complete and checked by `spikes/trials/forms.py`.

**What people and other programs read is hard to change:** sections 2 to 7. **What only Runizer reads may change** with its version: sections 8 and 9.

## 1. Rules for all

| Id | Who | Requirement |
| --- | --- | --- |
| FM-01 | S | Files are UTF-8, with line ends `\n`. Keys are in `snake_case`, fixed values in `kebab-case`. The profile alone is in capitals |
| FM-02 | S | A time is in UTC, `2026-12-22T10:05:00.000Z`. A duration is a whole number of milliseconds, its key ends with `_ms`; in the settings, a number and `m`, `h` or `d` |
| FM-03 | S | A path starts from the top of its repository, with `/`; outside the project it is `<repository>:<path>` (CG-8F) |
| FM-04 | S | A figure that is not known is `null`. A key that does not apply is absent; only the outer form of section 8 always has all its keys, as a harness checks it |
| FM-05 | S | Each form has a number, in the key `form`; it goes up only when an older reader would be wrong. A file without the key is in form 1. A number that this version does not know is refused by name |
| FM-06 | S | **Read strictly or not.** A key unknown is refused in the settings, the results of agents and the journal. In the committed files made by Runizer, it is kept, and ignored: a newer version may have written it |
| FM-07 | S | A committed form of an older version is always read, and written again in its new form only when the file changes for another reason. A journal is read if its number is known (CG-90) |
| FM-08 | S | A name of statement is short inside its wave or its run (`C1`), whole in a file read outside it (`20261222-export-csv-91bd-r02/K3`), and `r02/K3` in the text of a commit or of a page that names the wave. In a run of a wave, the names go on after those of the wave: after `D2`, its first choice is `D3`, and a short name says one thing only. The number of a launch is short: a wave never resets it |
| FM-09 | S | **What is committed is public.** No committed form has a place for a credential, a name of user or of machine. The text of a command and its output are kept in `local/` only, except the evidence of knowledge and the command of an action, which the plan and its question hold (its output stays in `local/`): what the harness, the tests or a hook said may hold a secret. The journal says what happened; the last words are on the screen of `start`, and in `local/waves/<wave>/words.txt`. Nothing enters the journal, nor an accepted result, before the script has replaced the folders of this machine: the top of the project is `.`, the folder that holds it `..`, the home folder `~`, also where a tool named a folder of its own after one of them (`-home-alice-shop` is `-`); a folder at the very top of the machine (`/app`) says nothing of anybody, and is left. The settings are kept as they are: they are run, and already in the project. A quote is looked for in a file read in the same way. A key written in a text is not recognised. An action refused by the harness leaves there its tool, with its program for a command, and the name alone of a file outside the project |

## 2. Settings

`.runizer/settings.yaml`, written by the human only. Every key is optional.

```yaml
harness: claude-code
profile: LOW
instruction: "Write the pages in French."
parallel:
  runs: 2
repos:
  main:
    path: .
    branch: wave
    commit: per-run
    exit: none
    test: {run: make test, in: ., one: "make test ONLY={test}", related: "scripts/related.sh {files}", fast: make test-fast, report: build/junit.xml, share: 20}
    prepare: {run: make install, in: .}
  api:
    path: ../api
    test: {run: npm test, in: .}
commit_trailer: "Refs: ABC-1"
limits:
  cost: 20
  off_limits: [infra/prod/]
actions:
  allow:
    - {run: make migrate-test, in: ., target: test database}
  never:
    - {target: production}
tools: [mcp__jira]
index_line: false
models:
  claude-code: {medium: sonnet}
```

| Key | Values | Without it |
| --- | --- | --- |
| `form` | a number | 1 |
| `harness` | a known harness | CG-26 |
| `profile` | `LOW`, `HIGH` | `LOW` |
| `instruction` | a text | none |
| `parallel.runs` | `false`, `true` (3), a number from 2 | `false` |
| `repos.<name>` | the name: letters, figures, hyphens | the project alone, with the values below |
| `.path` | a folder, from the project | required if there is `repos`; one, and only one, is `.` |
| `.branch` | [later]: `wave`, `current`, `run` | `wave` |
| `.commit` | [later]: `per-run`, `never` | `per-run` |
| `.exit` | `none`, `push`; `pull-request` [later] | `none` |
| `.test` | one suite, with the keys below, or a list of suites: they are run one after the other, each with its own commands | found (CG-A0) |
| `.test.run` | the command of all the tests of the suite. `run`, `one` and `report` go together | found |
| `.test.in`, `.prepare.in` | a folder of the repository | `.` |
| `.test.one` | a command that runs one named test; `{test}` receives its name, as the report writes it. In the `see` of a check, `<file> › <name>`, only what follows the first ` › ` is given | found |
| `.test.related` | a command; `{files}` receives the files changed, seen from `.test.in`. It always writes the same `report`, that names no test when none concerns them, and then ends with 0. Only the human gives it | none |
| `.test.fast` | a command of tests that are quick, run in each partial pass where there is no `related`; it writes the same `report`. Only the human gives it | none |
| `.test.report` | the result file, in the form JUnit XML, whose name ends with `.xml`; `*` stands for any part of the name of a file or of a folder. Removed before and after each pass, so git ignores it | found |
| `.test.share` | 1 to 100: greatest share of the time given to complete passes, at an ordinary verification (CG-A3); of several suites, all are run or none: the smallest one given holds for all | 20, which makes a clock of 4 |
| `.prepare.run` | the command that makes a copy ready (CG-A9); given with `.test`, refused without it | found with the tests, or none |
| `commit_trailer` | one line in the form `Key: value`, as git wants it | none |
| `limits.cost` | US dollars, above 0 | none |
| `limits.off_limits` | paths; a folder ends with `/` | none |
| `actions.allow` | list of `run`, `in` and `target`, all exact, without any pattern; `in` is a folder of the repository, without `./` before it nor `/` after it, `.` if absent. Only as the commit of departure holds it (CG-6G) | none |
| `actions.never` | list of `run` or `target`, exact: one of them in each, as each one forbids alone | none |
| `tools` | names of tools, as the harness writes them; a server of tools, by its own name, as `mcp__jira` (HA-12) | none |
| `index_line` | `true`, `false` | `false` |
| `models.<harness>.<size>` | a model of that harness, for `small`, `medium`, `large` | that of the adapter |

| Id | Who | Requirement |
| --- | --- | --- |
| FM-10 | S | What goes together is in `docs/ana/ana-20261222-settings.md`, section 2. A refusal names the key, its value, and what is allowed (CG-21) |
| FM-11 | S | The type of a value is that of the table: `1.10` is not a text, `yes` is not `true`. A key given twice is refused |
| FM-12 | S | `{files}` and `{test}` are replaced by the paths or the name, each one quoted for the shell; a path that starts with a hyphen gets `./` in front, or it would be an option. Without its mark, `related` or `one` is refused; so is a mark inside quotes, as the shell would read the name again, or `{files}` joined to another word, that only the first file would follow. The name of a test written by an agent starts with a letter or a figure and holds only letters, figures, spaces and `_ . , : / = @ % › -`: quotes protect it from the shell, not from `make`, which may read it a second time, nor from a runner that reads it as a pattern, where `+` is no `+` |

**On the machine, not in the project:** `$XDG_CONFIG_HOME/runizer/config.yaml`, or `~/.config/runizer/config.yaml`. One key, `tell`: the command of CG-6A, run by `sh -c` in the home folder of the account. A relative `XDG_CONFIG_HOME` is ignored. The copies of parallel runs and of technical analyses are in `$XDG_STATE_HOME/runizer/copies/`, or `~/.local/state/runizer/copies/`.

```yaml
tell: notify-send Runizer
```

## 3. Needs filed

`.runizer/needs/<need>.md`, committed (CG-09).

```markdown
---
form: 1
title: Quote the names that hold a comma in the CSV
from: 20261222-export-csv-91bd-r02
at: 2026-12-22T14:20:00.000Z
why: found-on-the-way
---
A customer whose name holds a comma shifts the columns of the export.

Seen in `src/export.js`, function `toCsv`.
```

`why` is one of `found-on-the-way`, `put-aside` (WV-24), `missing` (WV-92), `rule-proposed` (WV-94), `late-defect` (WV-66). `runizer start needs/<need>.md` takes its title and its text as the need. The files are written when the work ends.

## 4. Measures

What `measures --json` gives (CG-76), computed from the journals of `.runizer/waves/` each time, kept nowhere (S-173); a `miss`, from `missed` of a pass of the tests, `run` being the one that found it, none at a closing. One object per line.

```jsonl
{"kind":"launch","at":"2026-12-22T10:05:00.000Z","launch":"L17","wave":"20261222-export-csv-91bd","run":"20261222-export-csv-91bd-r02","repository":"main","activity":"task","task":"T2","why":"rework","attempt":2,"harness":"claude-code","harness_version":"2.1.357","runizer":"0.3.1","profile":"LOW","run_form":"full","work":"hard","size_wanted":"large","size":"medium","effort":"high","model_asked":"sonnet","tokens":{"claude-sonnet-5":{"input":120,"output":3400,"cache_read":81000,"cache_write":9200}},"cost_usd":0.21,"partial":false,"duration_ms":182000,"knowledge":["operational/integration-tests-need-redis"],"knowledge_bytes":2100,"skills_listed":6,"lane":null,"inputs_bytes":14000,"refusals":0,"ended":"answered"}
{"kind":"launch","at":"2026-12-22T10:09:00.000Z","launch":"L18","wave":"20261222-export-csv-91bd","run":"20261222-export-csv-91bd-r02","repository":"main","activity":"tests","scope":"partial","why":"first","runizer":"0.3.1","tests":212,"red":0,"unstable":1,"not_run":0,"duration_ms":41000,"ended":"answered"}
{"kind":"verdict","at":"2026-12-22T10:10:00.000Z","launches":["L17"],"by":"L18","passed":true,"serious":0,"noted":0,"open":0}
{"kind":"state","at":"2026-12-22T10:10:01.000Z","of":"task","name":"20261222-export-csv-91bd-r02/T2","from":"running","to":"passed","why":"check-passed"}
{"kind":"miss","at":"2026-12-22T18:00:00.000Z","wave":"20261222-export-csv-91bd","run":"20261222-export-csv-91bd-r03","tests":"P9","count":1,"names":["pages"]}
```

| Key | Values |
| --- | --- |
| `why` of a launch | `first`, `rework`, `returned` (from the verification), `cut` (after a launch cut, or that ended with its work begun, CG-46), `malformed`, `with-analysis` (AG-27) |
| `activity` | an activity of `spec-05-agents.md`, or `tests`, `check`, `prepare`, `action` for the script |
| `at` of a launch | its start |
| `knowledge` | the identifiers of the items given (KN-30, KN-44) |
| `launches` | the launches judged: several for a review of several steps or phases |
| `ended` | `answered`, `no-result`, `unavailable`; by Runizer: `stopped` |
| `by` of a verdict | a launch, or `script` |
| `partial` | `true` if the launch was cut: the figures are those seen |

| Id | Who | Requirement |
| --- | --- | --- |
| FM-20 | S | Once `measures` is there (CG-76): on the change of state of a run to an end state, the line also holds `work`, `tasks` and `files_changed`. A light run has neither `work` nor `tasks`. The time stopped is computed from the lines `question-opened`, `paused` and `resumed`; after a cut, it is not known |
| FM-21 | S | `cost_usd` is the figure of the harness (CG-70), absent when it gives none; a sum that lacks one is said as such |

## 5. Knowledge

The form is OKF 0.3, with the fields of `spec-04-knowledge.md`, section 2. OKF gives the version itself, in the index.

```markdown
---
type: Fact
title: Integration tests need Redis
description: Read before running the integration tests.
generated: {by: runizer/0.3.1, at: 2026-12-22T10:00:00.000Z}
verified:
  - {by: "process:20261222-export-csv-91bd-L31", at: 2026-12-22T10:05:00.000Z}
sources:
  - {resource: "repo:tests/conftest.py", x-runizer-quote: "redis.Redis(host='localhost')"}
  - {resource: "command:make test-integration", x-runizer-exit: 1, x-runizer-output: "connection refused", x-runizer-in: ., x-runizer-harmless: true}
---
Start Redis before the integration tests; without it they hang instead of failing.
```

The command of the tests (KN-27) is the item `operational/test-command`; `x-runizer-test` holds what `.test` does (section 2), and `x-runizer-prepare` what `.prepare` does. Both are among its sources, `prepare` without `harmless`, as it writes:

```markdown
---
type: Fact
title: How the tests are run
description: Read before running the tests.
generated: {by: runizer/0.5.0, at: 2026-12-29T10:00:00.000Z}
sources:
  - {resource: "command:npm test", x-runizer-in: ., x-runizer-harmless: true}
x-runizer-test:
  - {run: npm test, in: ., one: "npm test -- --test-name-pattern={test}", report: build/junit.xml}
---
Found in: the jobs of `.github/workflows/ci.yml`
```

**A source** has the same keys in the results of agents and in knowledge, where those that OKF does not know begin with `x-runizer-`:

| Kind | `resource` | Other keys |
| --- | --- | --- |
| a file | `repo:<path>`, `repo:<repository>:<path>` | `quote`: the passage; or `hash`, in knowledge only, written by a human (KN-10) |
| a document | `document:<path>` | the same |
| a command | `command:<command>` | `exit`; `output`: the words that matter; `in`: the folder; `harmless`: to repeat |
| the human | `human` for the need, from an agent; the script gives the whole name, `human:<wave>`; `human:<question>` for an answer in the same work | `quote` |
| an item | `item:<identifier>` | — |
| a choice | `choice:<whole name of the statement>` | — |

## 6. Git

| Thing | Form |
| --- | --- |
| Branch of a wave, of a run alone | `runizer/<wave>` |
| Work of a run set aside: a reference that is no branch, sent by no ordinary push | `refs/runizer/<wave>/<run>` |
| Subject of a commit | the one of the planning; for the others, in the form of the project: "knowledge of …", "merge of …", "closing of …" |
| Last lines of a commit | `commit_trailer`, then `Runizer: <wave or run> <kind>` |

```text
feat(export): give the invoices as CSV

Not proven: r02/K4 is read by an agent, not by a test.

Refs: ABC-1
Runizer: 20261222-export-csv-91bd-r02 run
```

| Id | Who | Requirement |
| --- | --- | --- |
| FM-30 | S | `kind` is `run`, `knowledge`, `merge` or `closing`. Both last lines are in the form of the trailers of git, in one block, so that `git log` finds them |
| FM-31 | S | If a branch with this name exists and is not that of this wave, the start is refused, with its name |

## 7. What Runizer answers

**The commands.** By MCP, the text of the command line, never JSON (CG-94). **[later]** With `--json`, one object on the standard output, and nothing else there. `start --json` gives one object per line: the lines of the journal as they come, then this object.

The cause of a question says what an answer may do: `undo` is that of an action (RN-45), `protection` that of a protection. Only an option that authorises the action or loosens the protection must be typed (CG-67): "yes", at the roadmap or before the code, and "again" after an execution do; "done", which says what the human did or saw, authorises nothing, and an assistant may pass it on. `waits` and `goes_on_meanwhile` with 0.7.

```json
{
  "form": 1,
  "command": "answer",
  "outcome": "accepted",
  "wave": "20261222-export-csv-91bd",
  "state": "supervising",
  "marks": [],
  "questions": [
    {
      "id": "q-3",
      "kind": "undo",
      "run": "20261222-export-csv-91bd-r04",
      "asks": "Remove the column `old_total` from the table `invoices` of the test database?",
      "why": "It cannot be undone, and the settings do not allow it.",
      "options": [
        {"id": "yes", "option": "yes", "follows": "the column is removed, once", "goes_on_at": "verification", "who": "human"},
        {"id": "give-up", "option": "give up", "follows": "r04 is given up, the others go on", "goes_on_at": null, "who": "assistant"}
      ],
      "advice": "yes",
      "waits": ["r04", "r05"],
      "goes_on_meanwhile": ["r06"]
    }
  ],
  "next": ["runizer start", "runizer status"]
}
```

| Key | Values |
| --- | --- |
| `outcome` | `accepted`, `refused`; for a query, `shown`; for the end of `start`: `question`, `paused`, `ended`, `stopped` (the work was cut) |
| `refusal`, if refused | `id` of the requirement, `text`, `problems`: a list, each with `found` and `type_this` (CG-B6) |
| `goes_on_at` | the step or the phase where the work goes on; `null` for "give up", which is always there |
| `who` | `human`: typed in a terminal (CG-67); `assistant`: either of them |
| `result`, when the wave has ended | `reached`, `partly`, `not-reached`; for a run alone, `done`, `given-up`; with `page`, its path, `keep` and `drop`, the lines of CG-B8 |
| `shown`, for a query | what was asked: `status`, `trace`, `measures` |

| Exit code | Means |
| --- | --- |
| 0 | accepted, shown, or a normal end: question and pause included (CG-B1) |
| 1 | a defect of Runizer, before or after the work began |
| 2 | refused |
| 4 | the work was cut: `start` goes on with it |

**The message to the human** (CG-6B), on the standard input of `tell`, one object:

```json
{"form": 1, "wave": "20261222-export-csv-91bd", "run": "20261222-export-csv-91bd-r04", "reason": "question", "text": "An answer is awaited: q-3.", "folder": "/work/shop", "answer_with": "runizer answer q-3 <yes|give-up>"}
```

`reason` is `question`, `paused`, `ended` or `defect`. `wave` is the name of the work, a run alone included; `run` is `null` when no run moves. `answer_with` is the line to type: `runizer start` for a pause or a defect; absent at the end, and while a harness is waited for. `text` holds no word of an agent. At the limit of cost, `text` also says the sums, and `answer_with` that the new total comes after the option. A failure, a configuration that cannot be read included, is noted in `local/waves/<id>/tell.txt`. The command only sends: it is no way to answer (CG-96 refuses it), and nothing that it starts outlives it. An answer, or at a pause or a defect a `start`, typed while it runs is taken once it has ended (CG-64); a harness that is waited for is followed at once.

**`status`,** read by humans and assistants, always in this order: where it is; what is awaited, with the line to type; what moves; how many times it was stopped at this place (CG-91); time, tokens and cost, with the launches of unknown cost (CG-75). What was chosen without the human is on the page.

## 8. Results of the agents

**One outer form for every launch,** as the cache of a harness is lost when it changes (tried: 24 000 tokens paid again). The harness is given this form alone; the brief says what goes in `fields` and `statements`, and the script checks it (CG-13).

```json
{
  "outcome": "done",
  "reason": "",
  "statements": [
    {"type": "N", "id": "N1", "text": "The invoices can be taken out as CSV", "for_whom": "the users", "what_for": null, "sources": [{"resource": "human", "quote": "let users export their invoices"}]},
    {"type": "E", "id": "E1", "text": "No page exports anything today", "sources": [{"resource": "command:grep -ri export src", "in": ".", "exit": 1, "harmless": true}]}
  ],
  "fields": {"not_observed": [], "other_needs": []},
  "question": null
}
```

| Key | Values |
| --- | --- |
| `outcome` | author: `done`, `handed-back`; validator: `pass`, `rework`; diagnosis: `done` |
| `reason` | why it is handed back; empty otherwise |
| `statements` | the statements written, findings included |
| `fields` | what the activity returns beside them, below |
| every text asked for | holds a letter or a figure at least |
| `question` | an escalation, in the form of section 7 without what only the script knows (the `id` of the question and of its options, "give up", `run`, `who`, `waits`, `goes_on_meanwhile`); `null` otherwise. From a validator, it is the escalation missed |

**Statements.** All have `type`, `id`, `text` and `from`, a list of names, items (`item:<identifier>`) or tests (`test:<name>`). Beside this:

| Type | Keys |
| --- | --- |
| `N` | `sources`, with the words quoted; `for_whom` and `what_for`, `null` when neither the need nor the project says it |
| `E` | `sources` |
| `U` | `tried`: how it was tested; `ruled_out`: other causes, with the reason |
| `C` | `see`: how it is observed; `today`: its starting value |
| `X` | `why`; `need`: its `title` in `other_needs`, if it is put aside |
| `O` | `cost`, `risk`, `cannot_undo` |
| `D` | `principle` (1 to 5, CG-6D), `set_aside`, `confirmed` (`false` from an agent), `against`: decisions of knowledge it goes against |
| `r` | `after`: a list of `run` and `why`; `lane`, `repository`, `run_form`, `not_light`: why it is full; `sensitive`, `files`; `shared`: what is shared outside the files, each with `kind` (`port`, `database`, `environment`, `other`) and `name`; `cost` (`small`, `medium`, `large`). `from` holds the criteria promised |
| `FR`, `NFR` | — |
| `K` | `see` |
| `T` | `files`, `check`: the names of `K`, or a `see`; `after`, `work` (`mechanical`, `hard`, `sensitive`, `other`), `items`, `skills` |
| `I` | `command`, `target`, `in` (absent, the top of the project), `other_way`: why none can be undone; its `from` names the checks that only it makes true (RN-46); at the roadmap, the run that ends with it, alone (WV-44). `text`, `command`, `target` and `in` are each one line, without any hidden character: what the human reads is what is run (CG-65) |
| `F` | `criterion`, `place`, `severity` (`serious`, `noted`), `status` (`open`, `closed`); `on`: the statement concerned; for a serious finding of `review-analysis` it is compulsory, and may be the step where something is missing: the script finds there what to do again |

**`see`,** the way to observe a criterion or a check, is one object, of one of these three forms. `repository` is added if it is not that of the run, and `lasts: true` if it is too long to be tried now (RN-12):

```json
[
  {"test": "export.test.ts › seven columns"},
  {"command": "node bin/export --count", "in": ".", "expects": {"exit": 0, "output": "10000"}, "harmless": true, "lasts": true},
  {"read": "docs/export.md", "why": "no command can say that a page is clear"}
]
```

**`from`, `sources`, `ruled_out`, `set_aside`, `against`, `changed_on_purpose`** are lists; the last four hold plain texts. `files_added` holds objects, `file` and `reason`; not said, it is none.

**Fields, by activity.** Every author may also return `other_needs`, what it met on the way: a list, each with a title and a text. Only the pages read it: one written in another way is shown as it is, and never refused.

| Activity | `fields` |
| --- | --- |
| `test-command` | `suites`, one at least, each with `run`, `in`, `one` and `report`, as in the settings (section 3); `prepare`, with `run` and `in`, or `null`: what makes a copy ready; `from`, where they were found; `left_out`: each `suite`, and `why`; `tried`, a list of texts |
| `findings` | `not_observed`, `other_needs` |
| `cause` | none of its own |
| `tech-analysis` | `question`, `criteria`, `measured_by`: the command and the conditions; `table`: for each candidate, its answer to each criterion; `says`, `limits` |
| `design` | `approach`, one text; `architecture_document`, or `null` if none changes; `rejected`: each other `way`, and `why` not; `answers`: for each `check`, `how`; `items_false` |
| `objective` | `around` (CG-C9), one entry at least: `what`, a sentence, and `by`, the names that answer it, each a criterion, a fact or an exclusion; `other_needs`: the needs put aside, each with a title and a text |
| `solution` | `chosen`: the name of an `O` |
| `solution`, `design`, handed back for a technical analysis | `analysis_asked`: `question`, `why` (AG-27) |
| `roadmap` | `estimated_from`: how the costs of the runs were estimated |
| `needs` | `run_form`; `files`, for a light run; `changed_on_purpose`: today's behaviours that the run changes or removes; `around`, for a run alone, as in `objective`, a requirement in the place of the criterion; what makes it not light (RN-14), in `not_light`; `parts`, when it holds several results (RN-80): for each, in order, `text`, `checks`, `why` |
| `planning` | `partial`: tests; `effect`: `known`, `wide`, `unknown`; `protected_tests`, with the other files that judge (expected outputs, lists of exceptions); `subject`: that of the commit. An `effect` left out is `unknown` |
| `task`, `light-work` | `did`; `files_added`, with the reason; for `task`, `subject` only if the project refused that of the commit (RN-72), `partial` and `effect` only if a reader refused them (CG-A5); for `light-work`, also `design` in short, `subject`, `not_light` (RN-94), `partial` and `effect`, as in `planning` |
| `repair` | `sides`: for each one, `intention` and `kept_by` |
| `retrospective`, `knowledge` | `operations`, below; `reported`: what is false and may not be changed, or disagrees (KN-33, KN-37), with its sources; `still_true`: items named by the design and seen again (RN-60); `advice`, `other_needs`; `rules` and `decisions` proposed |
| `observation` | `answers`, for each criterion seen by reading, and no other: `check`, its name, `answer` (`yes`, `no`, `cannot-tell`), `place`, which for a `yes` starts with a file of the project; `to_try`, a list of texts |
| every review | `harmless`: the commands judged so: the name of the statement, or of the operation, followed by `#` and a number if it holds several (`E1#2`) |
| `verification` | also `answers`, for each check by reading: `check`, `answer` (`yes`, `no`, `cannot-tell`), `place`. `pass` against a serious finding or an answer that is not `yes` is refused as a wrong form, and so is `rework` without either |
| `review-knowledge` | also `loosens`: the operations that loosen a protection (KN-23) |
| `review-observation` | also `run_at_fault`, a list: `run`, a finished one or `null`; `breaks`, the criteria and the tests newly red that are false because of it, each in one entry at least; `defect`. With `pass`, nothing false is left out; an empty `breaks` says that nothing depends on the defect (WV-66) |
| `review-request` | also `runs_to_correct`, once the scope of a run can change (`docs/roadmap.md`, WP-29) |
| `diagnosis` | `direction`: `retry`, `replan`, `ask`; `shown_by`, `learnt`; by direction: `goes_on_at`, `different`, `settled`; for a `replan`, `check_wrong` or `run_at_fault` (a list: the finished run, the tests that it broke, the defect), and once the limits of a run may change (`docs/roadmap.md`, WP-29) `change` (`scope`, `check`, `repair`) with `scope`; `question` |

**An operation on knowledge** has a name, `P1`, `P2`…, by which a review refuses it alone:

```json
[
  {"id": "P1", "do": "add", "family": "operational", "type": "Fact", "title": "Integration tests need Redis", "description": "Read before running the integration tests.", "text": "Start Redis first; without it they hang.", "sources": [{"resource": "repo:tests/conftest.py", "quote": "redis.Redis(host='localhost')"}], "keep": false},
  {"id": "P2", "do": "correct", "item": "operational/build", "text": "The build needs Node 26.", "sources": [{"resource": "repo:package.json", "quote": "node: 26"}], "why": "the version changed"},
  {"id": "P3", "do": "shorten", "item": "domain/invoice", "text": "An invoice is never changed once sent.", "why": "said in ten lines"},
  {"id": "P4", "do": "merge", "items": ["operational/redis", "operational/integration-tests-need-redis"], "into": "operational/integration-tests-need-redis", "text": "Start Redis before the integration tests; without it they hang.", "why": "said twice"},
  {"id": "P5", "do": "move", "item": "domain/deploy-order", "to": "operational/deploy-order", "why": "it says how to work"},
  {"id": "P6", "do": "check", "item": "architecture/one-store", "sources": [{"resource": "repo:src/store.js", "quote": "export const store"}]},
  {"id": "P7", "do": "remove", "item": "architecture/old-export", "why": "the export was replaced"},
  {"id": "P8", "do": "correct-document", "document": "README.md", "passage": "Run `make tests`", "text": "Run `make test`", "sources": [{"resource": "command:make -n test", "in": ".", "exit": 0, "harmless": true}], "why": "the command has another name"}
]
```

| Id | Who | Requirement |
| --- | --- | --- |
| FM-40 | S | A result is read in two times: the outer form, then the form of its activity. An error of either is malformed, and names the key, what was found and what is allowed. The "once more" of CG-15 is a new launch, which receives the wrong result and the errors |
| FM-41 | S | An agent may not say `confirmed: true`, `replaces` nor an exception of CG-C5: refused by name. The script gives the whole names. A statement returned again under its name, with another content, is that statement corrected (CG-C7) |
| FM-42 | S | The accepted result is kept whole in its line `accepted` of the journal (S-173), once the script has cleaned it (FM-09). It is never changed; a correction is another result |

## 9. The journal

`journal.jsonl`, one object per line, only added (CG-01 to CG-04):

```jsonl
{"n":1,"at":"2026-12-22T10:00:00.000Z","kind":"created","form":22,"runizer":"0.6.0","what":"wave","id":"20261222-export-csv-91bd","title":"export csv","need":"let users export their invoices","settings":{"harness":null,"profile":"LOW","instruction":null,"test":[],"commit_trailer":null,"cost":null,"models":{}},"harness":"claude-code","harness_version":"2.1.357","models":{"small":"haiku","medium":"sonnet","large":"opus"},"repositories":{"main":{"path":".","origin":"main","branch":"runizer/20261222-export-csv-91bd","commit":"3f2a9c1","foreign":["notes.txt"],"foreign_count":1}},"files":"8c1d07e"}
{"n":2,"at":"2026-12-22T10:00:00.200Z","kind":"state","of":"wave","from":"not-started","to":"analysing","step":1,"why":"launch-accepted"}
{"n":3,"at":"2026-12-22T10:00:01.000Z","kind":"launch-started","launch":"L1","activity":"findings","attempt":1,"why":"first","size_wanted":"large","size":"medium","effort":"high","model_asked":"sonnet","inputs_bytes":2100,"may_change":false,"restore":"8c1d07e"}
{"n":4,"at":"2026-12-22T10:03:10.000Z","kind":"launch-ended","launch":"L1","ended":"answered","figures":{"duration_ms":129000,"tokens":{"claude-sonnet-5":{"input":120,"output":3400,"cache_read":81000,"cache_write":9200}},"cost_usd":0.21},"tools_refused":[]}
{"n":5,"at":"2026-12-22T10:03:10.100Z","kind":"changed","launch":"L1","count":0,"files":[],"yours":[],"ignored":[],"ignored_count":0,"after":"8c1d07e","undone":false,"saved":null,"moved":null}
{"n":6,"at":"2026-12-22T10:03:10.200Z","kind":"judged","launches":["L1"],"by":"script","passed":true,"errors":[]}
{"n":7,"at":"2026-12-22T10:03:10.300Z","kind":"accepted","launch":"L1","activity":"findings","result":{"outcome":"done","reason":"","statements":[],"fields":{},"question":null}}
{"n":8,"at":"2026-12-22T10:03:10.400Z","kind":"state","of":"wave","from":"analysing","to":"analysing","step":2,"why":"result-accepted"}
```

`n` follows `n`, without a hole. Every line may name `run`, `task`, `launch` and `repository`.

| Kind | Holds | Changes |
| --- | --- | --- |
| `created` | the form, the versions of Runizer and of the harness, the need, `need_filed` when the need was filed by a work and not written by the human, the settings read, the model of each size, the repositories: their departure, the files unknown to git (the first 50, and how many), with `exit: push` the hash of where a push would go (WV-81), the state of the files, and the state of their tests as read at the start (FM-55) | first line, once |
| `state` | wave, run or task: from (`not-started` before the first), to, why; the step or the phase. For a run that waits, or what stops before its end: the `subject`. For a run that goes back to its verification after its commit, as a hook changed its files (`why`: `reformatted-by-hook`, RN-72): `after`, the state of the files then; one such return, and one more after each direction. For a run that goes from there to its diagnosis, as the project refused the commit (`why`: `commit-refused`): `after` too, and the `subject`, that names where its words are. For a wave that closes after its runs: `commit`, where they left the project, and `untested` if its files are not those of the last complete pass (CG-A4). For a wave `closed`: its `result`. For a run of a wave that begins: its name in the roadmap, `run`, and `commit`, where it starts; until 0.7, when runs go side by side, the lines that follow are of this run, down to its end | the tables of states |
| `launch-started` | all that a line of measures needs and that is known before (section 4); files allowed, restore point | it moves |
| `launch-ended` | how, figures (duration, tokens by model, `cost_usd` as FM-21 says), tools refused: for each one, `to` (`write`, `run`, `other`) and `what` | it no longer moves |
| `changed` | what moved during a launch, whoever did it: the files, how many, the state of the files after it; `taken_out_saved`, the copies of those put back, if `saved` holds what the human had written; `yours`, those that held work of the human, not committed, when a launch that may write began (CG-88); `undone`, if it had no right to change them (CG-14); `taken_out`, what nobody named and was put back (RN-51); `saved`, where the copies are (CG-8A); `off_limits`, the files of `limits.off_limits` that it changed, put back with a copy, and the work counts as failed (CG-14); one that git ignores has no copy: it stays as written; one removed, written by the code of the tests, or by a try that was undone without being compared, is not seen; `knowledge`, what was written there and put back (KN-20), with `knowledge_saved` for its copies; `ignored` and `ignored_count`, the files that git ignores written meanwhile: they have no copy and are not in the commit, so the reader and the page are told; `moved`, if a commit, a branch, or another repository inside the project was made, or if a file came out of what git ignores (CG-85). Written after each launch, before its result is read | the files; what the commit will hold |
| `judged` | the launch judged, by the script: passed, errors of form; `instead`: the right form, but handed back or a question. What a reader says is its `accepted` line | the loop |
| `accepted` | the launch, its activity, its result | the chain of statements |
| `statement-written` | a statement made by the script, in the form of section 8, with `exception` when it stands for another one; in 0.6, a task (RN-55), or a run added, which takes the wave back to its runs, or goes before the one that waits for it (WV-66) | the chain, the tasks |
| `tests-started`, `tests-ended` | the restore point taken before (EN-39); repository, scope (all, `partial`, one test, `check` and `prepare` included, or the command of a check or of a fact), files state, before and after; how it ended, duration; numbers by result, `raw/` having the names; of a complete pass, its three slowest tests (CG-AH); of a partial one, `left`, the first ten that it left to the next complete pass, then how many more (CG-A6), and `unnamed`, the same of those whose name no command may be given (FM-12), `raw/` having those that it looked for, and the files that a command for one name showed as tests (RN-51); the first good pass gives `known`, the names already red and those unstable; a later one `newly`, the first ten newly red, then how many more, `fixed`, those that were red and pass (CG-A8), and `before`: of those newly red, which are `red` against nobody, which are of this run (`green` before it), which a finished run broke (`earlier`), and which no copy could tell (`unsure`) (CG-A9), and `missed`, how many a partial pass had missed, and the first ten (CG-AB) | the clock, the list to repair |
| `checked` | check or criterion, answer, proof: test, command or reading with its place; files state | the proofs (CG-C2) |
| `roadmap-changed` | what, before, after, reason | the runs |
| `question-opened`, `question-closed` | the question of section 7, with the cause of the stop, and the state of the files; `action`, for that of an action: its command, folder and target (RN-45); the option, the words added, `by`: `typed` or `passed-on` | what waits |
| `paused`, `resumed` | the reason (CG-91), what to put right, the state of the files; the words of the harness are in `local/` (FM-09). `limit`, a new limit of cost and how it came (CG-75). `resumed` is written when the work goes on, by a new program or by the one that slept, after a cut too, and says after what; `close`, that the human closes the work, and how that came, as for an answer (CG-B4); `saved` and `undone`, in both, where the copies are of what was undone (CG-90), all the folders since the last line, and its names; the state of the files is left out while the project is elsewhere; `taken`, the set-up files taken as they are (CG-24); `commits`, what somebody else committed on the branch (CG-91): the last one, and how they are said; `others`, what somebody else changed meanwhile (CG-89): the names `taken` in the work and those `left` alone, `restore`, the point of what is done again, and `changed`, the files of the work with them | the marks |
| `foreign-change` | the files, what they touch; `put_back`, for files that git follows and that the tests changed (EN-39); `saved`, where the copies are: what the tests wrote if it was put back, what was there before otherwise: the tests run with the rights of Runizer, and may write over a file of the human | CG-88, CG-89 |
| `origin-taken` | repository, from, to; `fits`, `repaired`, `undone` | the base |
| `copy-made`, `copy-removed` | the run, or the launch | the lanes |
| `join-started`, `joined` | the run, the restore point; `fits` or `put-back` | the lanes |
| `set-aside`, `taken-again` | the run; where its work is kept; `others`, its files that somebody else had changed since they were last compared; then the commit on which it goes on, the restore point taken before, its files changed there, or why it does not fit (`unfit`). For a run given up, a `noted` line (`put-back`) says where | WV-51, WV-52 |
| `action-started`, `action-ended` | command, folder and target exact, `in_advance` if the settings allowed it (CG-6G), the restore point taken before (EN-39); exit, none if it was killed or could not start, duration, the state of the files after it, or that before it if the project is then on another commit: once it is back, they are put back to that one. What it printed is in `raw/action-<n>/output.txt`, `n` being the line of its start | CG-65 |
| `knowledge-changed` | the operations applied, with `link` for an item of which only the links were corrected (KN-04), dropped, and why | knowledge |
| `need-filed` | its name | the page |
| `noted` | `what`: `submodules` (CG-85), `knowledge` (what is wrong in its files at the start, KN-02, KN-04, KN-55), `settings` (an `allow` that does not count, CG-6G), `commit-refused` and `commit-changed` (the commit of the closing: not made, or changed by a hook, WV-91), `put-back` (what a run given up left, WV-51, with `kept`, where it is, and the state of the files after it), `not-observed` and `set-up-changed` (why the closing stopped looking, WV-91), `knowledge-dropped` (why a closing learns nothing, WV-91, CG-75), `tests-gone` (tests that no pass shows any more, RN-51), `copy-not-ready` (why nobody knows if a test was red where the work began, CG-A9), `origin` (what of the origin the work lacks, WV-47); `text` | the page |

| Id | Who | Requirement |
| --- | --- | --- |
| FM-50 | S | The list of kinds is closed. A kind of line that this version does not know makes the journal unreadable for it: refused, as in CG-90 |
| FM-51 | S | A line is at most 512 KB, an accepted result being the longest: 21 KB seen; one that is longer is malformed (CG-15). What is longer (output, list of tests, brief) is a file of `raw/<launch>/`. A need goes in the first line and in every brief: 10 000 characters at most, the details being in a file that it names |
| FM-52 | S | **A line follows its effect** (CG-03), except four, written just before: `launch-started`, `tests-started`, `join-started`, `action-started`. **Every line that ends an action that may change the files of the project, or that stops the work, holds their state,** as `created` and `resumed` do. The last one is where a cut goes back to (CG-90): a launch ends at `changed`, and not at `launch-ended`. What misses its line of end was cut: it is done again under a new number (section 4 of `spec-07-engine.md`), but an action, which is asked about (CG-65). Its figures are not known, and the page says so |
| FM-53 | S | A journal that is not, byte for byte, what the working process wrote stops the work: it is put back as it was, `start` says so, and nothing goes on (CG-02, EN-38). The same holds for a file put beside it, which is taken out |
| FM-56 | S | The diagnosis has no line of its own: the `state` that launches it holds what stopped the work, and its direction is in its accepted result. CG-53 counts these |
| FM-54 | S | The measures (section 4) are computed from the journal, never kept apart |
| FM-55 | S | What lasts from one wave to the next in this folder is in `local/tests/<repository>.json`: the last complete pass and the state of its files, the durations, the list of tests to repair, the clock (CG-A1, CG-A4, CG-A8). It is written at the end of each complete pass that proved something, and when the work ends, as the clock goes on until its last launch, what a run given up had tested is not there any more, and a red test that a partial pass saw repaired must count again: always from the journal, never from what the file says: if the journal cannot say it, the file is removed. It is read only at the start of a wave or of a run alone: from there the journal holds it (`created`, then its lines), and the names are in `raw/`, as those of a pass `P0`. Lost, cut, of another test command (`related`, `fast` and `share` aside, as they change nothing of a complete pass), or at odds with itself (a sample that did not pass, or that no command may be given, FM-12, included), it is made again by a complete pass (CG-A3). While no test command is known, it is neither read nor written |

**What is of this machine alone is in `local/`, never in the journal.** `lock`, and the lock of a repository, hold `wave`, `pid`, its start `since`, `boot`, and the container `space`; its date is the sign of life of CG-06, given each minute; `set-up.json` the set-up files, each with the mark of its content, as the last `start` took them (CG-24).

**The other files of `local/`:** `raw/<launch>/` holds `brief.md` (AG-06), the events of the harness as they came, the output; `raw/action-<n>/` what an action printed, straight from it, as Runizer may end before it (EN-36); `raw/commit-<run>/` what the project said when it refused the commit (RN-72); `saved/<launch>/` the files of CG-8A, `saved/cut-<n>/` those that a cut after the line `n` left (CG-90), a second cut there having a folder of its own, `saved/<run>/` those that a run given up left (WV-51); `try/`, at the top, the tries of the launch under way (AG-14); `next.json` the line about to be written, with the mark of all that the journal holds before it (CG-04, EN-38); `words.txt` the end of what the last program said when it did not do well (FM-09); `push.txt` what became of the push (WV-81); `defect.txt` the message of a working process that failed.

## 10. Stories to test

| Story | Expected |
| --- | --- |
| The settings hold `profil: LOW`, `share: 1.10`, or `profile` twice | refused, with the key and what is allowed; nothing written |
| Measures written by a newer version, with one key more | read; the key is still there after a merge |
| A journal of form 2 with a version that knows 1 | refused, naming a version that reads it |
| A result with a key too many | malformed: once more, with the key |
| An agent writes `confirmed: true` | refused, by name |
| A name of test that holds quotes, accents, a line end | the same in the journal, on the page and in the command |
| A journal edited by hand | the work stops, and says so |
| **[later]** `--json` on each command | one object, nothing else on the standard output; for `start`, one per line |
| The program is killed during a join | the folder is put back, the join done again; nothing is taken for a foreign change |

## 11. Chosen here

Not settled before, open to correction:

- The exit codes 1 to 4.
- The names of branches; the line `Runizer:` and its kinds.
- The places on the machine: those that Linux recommends (XDG).
- The state of the tests stays on the machine (FM-55): a new worktree or another machine starts with a complete pass.
- One outer form for all the agents (section 8): the harness no longer checks the inside. Tried (`spikes/trials/result_form.py`), 24 launches of a middle and a small model, on `needs` and `retrospective`: 12 right out of 12 with the form in the brief, 12 out of 12 with the form imposed, and 10 to 17 % fewer tokens with the middle model. The other activities, and long results, were not tried.
- 512 KB for a line.
- The table of settings comes here from the analysis, which keeps the reasons and what goes together.
