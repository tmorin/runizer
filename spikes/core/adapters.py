#!/usr/bin/env python3
"""Agent-execution port and two adapters: Claude Code headless and OpenCode (spikes 2 and 3, H3).

The port promises the lowest common denominator found in the spikes:

    run(dispatch, workdir, run_dir, permissions, timeout) -> AgentResult

- the harness runs the dispatch brief non-interactively in ``workdir``;
- the Runizer MCP server is attached, and the agent reports its structured output through
  the ``report`` tool: the core validates it and records it (``report`` is the only channel
  the core trusts; the harness's own exit code and text are diagnostics);
- ``permissions`` is a harness-neutral profile (``shell``, ``edit``: allow | deny), mapped by
  each adapter to its own configuration;
- usage is normalized to input / output / cache_read / cache_write tokens and cost in USD.

Schema-constrained output of the harness itself (``claude --json-schema``) is NOT part of the
port: OpenCode has none, and the core validates anyway.
The adapters are the only harness-specific code; they run the harness in a clean environment
(only the variables listed in ``env``) so that no credential leaks in (PR-17).
"""
import json
import os
import subprocess
import sys
import time
from dataclasses import dataclass, field

CORE = os.path.dirname(os.path.abspath(__file__))
MCP = [sys.executable, os.path.join(CORE, "mcp_server.py")]


@dataclass
class AgentResult:
    exit: int
    usage: dict = field(default_factory=dict)
    session_id: str = ""
    seconds: float = 0.0
    tail: str = ""


def brief_for(dispatch):
    """The prompt sent to the harness; harness-neutral, owned by the core."""
    return (f"{dispatch['brief']}\n\n"
            f"Runizer dispatch: run={dispatch['run']} step={dispatch['step']} token={dispatch['token']}\n"
            "When you are finished, call the Runizer `report` tool once with this step, this token and an `output` "
            f"object matching this JSON schema: {json.dumps(dispatch['schema'])}. Do not call the Runizer `next` tool.")


def _base_env(env):
    base = {"PATH": os.environ.get("PATH", "/usr/bin:/bin")}
    base.update(env)
    return base


class ClaudeCode:
    name = "claude-code"

    def __init__(self, binary="claude", env=None, model=None):
        self.binary, self.env, self.model = binary, env or {}, model

    def run(self, dispatch, workdir, run_dir, permissions, timeout=600):
        mcp = {"mcpServers": {"runizer": {"command": MCP[0], "args": MCP[1:] + [run_dir, workdir]}}}
        allowed = ["mcp__runizer__report"]
        if permissions.get("shell") == "allow":
            allowed.append("Bash")
        if permissions.get("edit") == "allow":
            allowed += ["Edit", "Write"]
        cmd = [self.binary, "-p", brief_for(dispatch), "--output-format", "json", "--mcp-config", json.dumps(mcp),
               "--strict-mcp-config", "--allowedTools", " ".join(allowed), "--disallowedTools", "mcp__runizer__next"]
        if self.model:
            cmd += ["--model", self.model]
        t0 = time.time()
        proc = subprocess.run(cmd, cwd=workdir, env=_base_env(self.env), stdin=subprocess.DEVNULL,
                              capture_output=True, text=True, timeout=timeout)
        usage, session = {}, ""
        try:
            out = json.loads(proc.stdout)
            u = out.get("usage", {})
            usage = {"input": u.get("input_tokens", 0), "output": u.get("output_tokens", 0),
                     "cache_read": u.get("cache_read_input_tokens", 0), "cache_write": u.get("cache_creation_input_tokens", 0),
                     "cost_usd": out.get("total_cost_usd", 0.0), "turns": out.get("num_turns", 0)}
            session = out.get("session_id", "")
        except json.JSONDecodeError:
            pass
        return AgentResult(proc.returncode, usage, session, round(time.time() - t0, 2), (proc.stdout + proc.stderr)[-2000:])


class OpenCode:
    name = "opencode"

    permission_extra = {}  # step 4 spike: e.g. {"external_directory": "allow"} to test the OS boundary itself

    def __init__(self, binary="opencode", env=None, model="anthropic/claude-sonnet-4-5", provider=None):
        self.binary, self.env, self.model, self.provider = binary, env or {}, model, provider or {}

    def run(self, dispatch, workdir, run_dir, permissions, timeout=600):
        config = {"$schema": "https://opencode.ai/config.json", "model": self.model,
                  "permission": {"bash": permissions.get("shell", "deny"), "edit": permissions.get("edit", "deny"),
                                 **self.permission_extra},
                  "tools": {"runizer_next": False},
                  "mcp": {"runizer": {"type": "local", "enabled": True, "command": MCP + [run_dir, workdir]}}}
        if self.provider:
            config["provider"] = self.provider
        env = dict(self.env, OPENCODE_CONFIG_CONTENT=json.dumps(config))  # nothing is written into the repository
        cmd = [self.binary, "run", "--format", "json", "--model", self.model, brief_for(dispatch)]
        t0 = time.time()
        proc = subprocess.run(cmd, cwd=workdir, env=_base_env(env), stdin=subprocess.DEVNULL,
                              capture_output=True, text=True, timeout=timeout)
        usage = {"input": 0, "output": 0, "cache_read": 0, "cache_write": 0, "cost_usd": 0.0, "turns": 0}
        session = ""
        for line in proc.stdout.splitlines():
            try:
                event = json.loads(line)
            except json.JSONDecodeError:
                continue
            session = event.get("sessionID", session)
            if event.get("type") == "step_finish":
                part = event.get("part", {})
                tokens = part.get("tokens", {})
                usage["input"] += tokens.get("input", 0)
                usage["output"] += tokens.get("output", 0)
                usage["cache_read"] += tokens.get("cache", {}).get("read", 0)
                usage["cache_write"] += tokens.get("cache", {}).get("write", 0)
                usage["cost_usd"] += part.get("cost", 0.0)
                usage["turns"] += 1
        return AgentResult(proc.returncode, usage, session, round(time.time() - t0, 2), (proc.stdout + proc.stderr)[-2000:])
