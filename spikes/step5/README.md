# W0: option A probe

Throwaway code (deleted in W12). It answers one question by hand, before any product code: **does a real
`claude -p` complete work inside the sandbox of ADR-0007, reaching the provider only through a `CONNECT` egress?**
Criteria: `docs/ana/ana-20261221-migration-roadmap.md`, section 6.5.

## What it does

1. Checks the machine: Linux, normal user, `bwrap`, and that `claude` starts inside the sandbox.
2. Checks the exits from inside the sandbox: only `api.anthropic.com:443` opens, and the home directory is hidden.
3. Gives a real agent three small bugs to fix, with the API key; then one more, with the `setup-token` token.
4. Checks each fix itself: the harness ended normally, report accepted, test file untouched, visible test and hidden test green.

The agent can read the credential it runs with (ADR-0007, decision 7). Use a dedicated, revocable one.

## Before the first run

- Linux, Python 3.11 or later, `/usr/bin/python3`, `git`, `bubblewrap`, and the `claude` CLI.
- On the Console: create a dedicated API key in a workspace with a **spending cap**, and check the credits of the plan
  (ADR-0006).
- Run `claude setup-token` for the smoke task.
- Store both in `pass`. The entry names below are examples.

## Run

```bash
python3 spikes/step5/probe.py --preflight    # no credential, nothing spent

ANTHROPIC_API_KEY="$(pass show runizer/e2e-key)" \
CLAUDE_CODE_OAUTH_TOKEN="$(pass show runizer/setup-token)" \
  python3 spikes/step5/probe.py
```

Each `pass` entry must hold the secret alone, on one line.

Each task has a harness budget of 1 USD (`--max-usd`) and 10 minutes (`--timeout`). `--model` defaults to `sonnet`.

If `claude` is a wrapper script, give the real program with `--claude`. If it needs files under a hidden directory, such as
Homebrew's prefix, add them with `--ro-bind PATH`.

The result is `spikes/step5/w0-report.json` (ignored by git): verdicts, token counts, durations, versions and egress counts. Names the agent could choose are replaced by `(other)`. It
holds no credential, path, machine name or user name. The terminal also shows
the agent's own words when a task fails: share the report, not those lines. `--keep` also keeps the transcripts, with the credentials redacted:
do not commit those.

| Exit | Meaning |
| --- | --- |
| 0 | every criterion holds: W1 can start |
| 1 | a criterion fails: the operator decides again between options A, B and C |
| 2 | the probe could not run (missing tool or credential, blocked user namespaces, no network, or the provider refused the account: key, credits, limit): fix it and run again |

## Tests

```bash
python3 -m unittest discover -s spikes/step5    # simulated model, no credential
```

`probe.py --simulate` runs the same path, over TLS and through the same egress, against the simulated model. `--fault`
makes the simulated agent leave the bug, weaken the test, forget the report, hang, or try to deceive the checks: the probe must then fail. With
`--fault refused`, the simulated provider refuses the account: the probe must exit 2. A simulation is
not evidence for option A.

## Not covered

- Source code written to deceive the test runner that imports it. The checks use the agent's source file alone, with the
  original tests and Python's isolated mode, but the code still runs in the runner's process.
- `--disable-userns` and the `TIOCSTI` filter (W3).
- `watch` and `cancel` (gate, W6).
- A machine that reaches the internet only through its own proxy: the egress connects directly.
- macOS (W11), and OpenCode (W10).
