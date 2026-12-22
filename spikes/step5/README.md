# W0: probe

Throwaway code (deleted in W12). One question, by hand: **do real `claude -p` processes, started by a
program with the set-up of the human, complete checked work?** See ADR-0011 and the migration roadmap, section 6.5.

Three agents each fix a small seeded bug in a temporary directory. For each, the probe checks that the process ended
normally, that its report was accepted, that the test file is untouched and that the bug is fixed.

## Run

Needs Python 3.11 or later, `git` and `claude`. Create the token once with `claude setup-token` and store it, for example in
`pass` (the entry name is an example).

```bash
CLAUDE_CODE_OAUTH_TOKEN="$(pass show runizer/setup-token)" python3 spikes/step5/probe.py
```

- The three tasks use your quota. Each stops after 10 minutes (`--timeout`). `--model` defaults to `sonnet`.
- The agents have your rights on the machine, and your Claude Code settings and deny rules apply.
- The result is `spikes/step5/w0-report.json` (ignored by git): verdicts, token counts and durations.

| Exit | Meaning |
| --- | --- |
| 0 | 3 fixes out of 3: W1 can start |
| 1 | a fix is missing: read the report, then decide |
| 2 | the probe could not run, or the provider refused the account (token, limit): fix it and run again |

## Tests

```bash
python3 -m unittest discover -s spikes/step5    # simulated model, no token
```
