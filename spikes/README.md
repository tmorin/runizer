# Step 2 feasibility spikes

Throwaway prototypes that test the design hypotheses H1 to H5 (design plan, appendix). **Not product code**: they are kept as
evidence for the step 2 analysis (`docs/ana/ana-20261221-feasibility-spikes.md`) and will not be maintained. Python standard
library only. No test consumes a token: the harness binaries run in an empty environment (temporary `HOME`, dummy key)
against a simulated model on 127.0.0.1.

| Folder | Spike | What it holds |
|---|---|---|
| `llm-sim/` | 6 | `llm_sim.py`: simulated Anthropic Messages API (JSON and SSE), scripted turns, request log |
| `core/` | 1, 4 | `reconciler.py` (idempotent reconciler, progress log), `mcp_server.py` (`next` / `report` over MCP), `adapters.py` (agent-execution port: Claude Code, OpenCode), `drive.py` (headless driver) |
| `session/` | 1 | `check_session.py`: a harness session drives a run through MCP |
| `headless/` | 2, 3 | `check_headless.py`: the core drives a harness through the port |

## Running

```bash
python3 -m unittest discover -s spikes/core          # reconciler, resume, driver (no harness needed)
python3 -m unittest discover -s spikes/llm-sim       # simulator
python3 spikes/session/check_session.py claude       # needs the claude CLI
python3 spikes/session/check_session.py opencode --opencode-bin PATH
python3 spikes/headless/check_headless.py claude
python3 spikes/headless/check_headless.py opencode --opencode-bin PATH
python3 spikes/headless/check_headless.py claude --negative     # shell denied, next withheld: both refused
```

Versions exercised on 2026-12-21: Claude Code 2.1.353, OpenCode 1.19.6 (`npm install opencode-ai`).
