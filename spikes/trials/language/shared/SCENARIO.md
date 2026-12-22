# Reference scenario: the same for every candidate

A candidate is an executable, called **the engine**. It is driven only through the commands below, and launches only the
fake harness (`fake_harness.py`, given; never a model). `check.py` decides whether it passes; `bench.py` measures it.
`reference/engine.py` proves that the scenario can be passed. It is not a model: write your engine from this page.

## 1. Commands and exit codes

| Command | Does |
| --- | --- |
| `engine start --dir D --workflow W.json` | starts the run of folder D, or goes on with it; works until an end, a question or a stop |
| `engine start --dir D` | goes on after any stop; refused if there is no run |
| `engine answer --dir D VALUE` | writes the answer of the human to the waiting question; starts nothing |
| `engine status --dir D` | prints one JSON line: `{"state": "active"/"waiting"/"done"/"blocked"/"given-up", "step": id or null, "reason": text or null, "lines": number of journal lines}`, from the journal alone |
| `engine stop --dir D` | from another terminal: asks the working engine to stop, returns 0 when nothing of the run is alive |

Exit codes: **0** done (or command obeyed), **10** waiting for an answer, **20** blocked or given up, **30** refused
(reason on stderr, nothing written), **40** stopped on request (`stop`, TERM or INT).

## 2. Inputs

**Workflow** (JSON; `workflows/v1.json`): `{"version": 1, "steps": [...]}`, steps done in order. Kinds:

| Kind | Fields | Meaning |
| --- | --- | --- |
| `launch` | `role` | one launch (round 0, slot 0); done when its result is accepted |
| `loop` | `author`, `checker`, `max_rounds` | round r from 1: a launch of role `author`, then one of role `checker`. Verdict `pass`: step done. `fail`: next round. After `max_rounds` fails: the run ends `blocked`, reason `rounds` |
| `question` | `question`, `options` | writes the question, then the engine **exits 10**: no process stays. `answer yes`: step done at the next `start`. `answer no`: the run ends `given-up`, reason `answer`. Another value: refused |
| `parallel` | `role`, `count`, `limit` | `count` launches (round 0, slots 0..count-1), exactly `limit` at a time while enough remain |
| `script` | | writes `D/result.json` (`{"steps": [ids done], "answers": {step: value}}`) at once (temporary file, rename) |
| `noop` | | only its line `step-done` (used by the benchmarks) |

After the last step the run ends `done`.

**A launch** is the process `$RZ_HARNESS --launch ID --step STEP --role ROLE --round R --slot K --out FILE` (`RZ_HARNESS` is
a command line, split on spaces). The engine passes its environment on, and may add a mark of its own to find the processes
of a launch. ID is chosen by the engine and never used twice, even after a kill. The result is **accepted** when the
process exits 0 and FILE holds JSON whose `launch` is ID; its `verdict` is `pass` or `fail`. Otherwise the launch is done
again with a new ID (after three failures the run ends `blocked`, reason `launch`).

## 3. The journal: `D/journal.jsonl`

One JSON object per line, keys in this order: `v` (1), `n` (1, 2, 3... without a gap), `t` (UTC, `2026-12-22T10:00:00.123Z`),
`kind`, `wave` (`"w1"`), `run` (`"r1"`), `task` (null), `launch` (ID or null), `repo` (`"main"`), `data` (object).

- **It is the only source of the state** (CG-01): `status` and `start` use nothing else that could say otherwise. One
  process writes it at a time; a lock in D names it, and the lock of a dead process is taken over (CG-06).
- A line is written **after** its effect, and is safe on disk (fsync or equal) before the next action (CG-03).
- A last line cut by a crash is ignored (CG-04).
- A framework may keep its own store **beside** the journal; the report then says which one wins when they disagree.

| `kind` | `data` | Counted by the checker |
| --- | --- | --- |
| `run-started` | free (the reference keeps the workflow there) | yes, first |
| `launch-done` | `step`, `role`, `round`, `slot`, `verdict`; `launch` holds the ID | yes, one per accepted launch |
| `step-done` | `step` | yes |
| `question-asked` | `step` (and the question) | yes |
| `answer-received` | `step`, `value` | yes |
| `run-ended` | `state`, `reason` | yes, last |
| `workflow-changed` | free | counted apart |
| any other kind | free | ignored: add what your engine needs |

The lines counted must be exactly those of a run nobody disturbed, in the same order (the launches of one `parallel`
step in any order), **whatever the kills**: nothing lost, nothing twice.

## 4. What the checker does (`check.py --engine "/abs/engine"`)

| Test | Proves |
| --- | --- |
| `straight` | v1 to the question (10), status, wrong answer refused, answer, to the end (0); fan really 2 at a time; a start after the end writes nothing |
| `rounds` | the loop stops after 3 rounds: 20, `blocked`, `rounds` |
| `answer` | the answer comes later, nothing runs meanwhile; `no` ends the run |
| `change` | at the question, `v3.json` (changes a step **already done**) is refused, nothing written; `v2.json` (changes only steps not started: 4 workers, a new step `lint`) goes on, steps done are not done again, one line `workflow-changed` |
| `stop` | launches whose grandchild left the session and ignores TERM: `stop`, then TERM, then INT, each ends the engine with 40 in under 5 s with **no process left**; a second `start` meanwhile is refused; then the run goes on to the end |
| `kill` | KILL of the engine alone after each line of the journal (0 to the last), every second time with a cut line added; `start` again until the end |
| `random` | 30 runs of v2, three KILLs each at random moments |

After a KILL the launches of the dead engine are still alive: a new `start` must stop them before doing their work again
(the checker fails a launch that finishes after its replacement started).

The checker finds the processes of a run by the variable `FAKE_LOG` they inherit: never remove it from the environment.
Rule for a changed workflow: a step with at least one line in the journal must be the same, at the same place.

## 5. Use

```
python3 shared/check.py --engine "/abs/path/engine" --only straight        # while writing
python3 shared/check.py --engine "/abs/path/engine" --json check.json      # all: about 2 minutes for the reference
python3 shared/bench.py --engine "/abs/path/engine" --name NAME --json bench.json [--quick]
```

Not in the scenario, on purpose: git and restore points, settings in YAML, the real harness. Every language calls git as
a process and the trials already cover them; they would add time to each package and separate no candidate.
