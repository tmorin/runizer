#!/usr/bin/env python3
"""MCP stdio server exposing the reconciler's step protocol (spike 1; hypothesis H2).

Tools: ``next`` and ``report``. ``approve`` is deliberately NOT exposed: a tool the session
can call is a tool the model can call, so consent would no longer come from the operator
(PR-07). The operator approves out of band (``reconciler.py approve RUN_DIR DIGEST``). Any MCP-capable
harness session can drive a run through them; nothing here knows which harness is calling.
Transport: newline-delimited JSON-RPC 2.0 on stdin/stdout (MCP stdio).

Usage: mcp_server.py [--report-only] RUN_DIR [WORKDIR]

``--report-only`` (step 4): the endpoint handed to a sandboxed agent offers ``report`` alone; ``next`` is
refused, so an agent that reaches the socket cannot open, or run, the next step.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import reconciler  # noqa: E402

PROTOCOL = "2025-06-18"
TOOLS = [
    {"name": "next", "description": "Return the next action of the run: approve, agent (a dispatch to carry out), stop or done. "
                                    "Script steps are executed by Runizer itself before it answers. Call it again after each report.",
     "inputSchema": {"type": "object", "properties": {}}},
    {"name": "report", "description": "Report the result of a dispatched agent step. `output` must match the step's schema.",
     "inputSchema": {"type": "object", "properties": {"step": {"type": "string"}, "token": {"type": "string"},
                                                       "output": {"type": "object"}},
                     "required": ["step", "token", "output"]}},
]


REPORT_ONLY = False


def call(name, args, run_dir, workdir):
    if name == "next" and REPORT_ONLY:
        raise KeyError(name)
    if name == "next":
        out = reconciler.next_action(run_dir, workdir)
        if out["action"] == "approve":
            out["instruction"] = ("Show the plan to the operator. Only the operator approves, outside this session: "
                                  f"reconciler.py approve {run_dir} {out['digest']}. Then call next again.")
        return out
    if name == "report":
        return reconciler.report(run_dir, args.get("step", ""), args.get("token", ""), args.get("output"))
    raise KeyError(name)


def handle(msg, run_dir, workdir):
    method, mid = msg.get("method"), msg.get("id")
    if method == "initialize":
        result = {"protocolVersion": msg.get("params", {}).get("protocolVersion", PROTOCOL),
                  "capabilities": {"tools": {}}, "serverInfo": {"name": "runizer", "version": "0.0.0-spike"}}
    elif method == "tools/list":
        result = {"tools": [t for t in TOOLS if not REPORT_ONLY or t["name"] == "report"]}
    elif method == "tools/call":
        params = msg.get("params", {})
        try:
            out = call(params.get("name"), params.get("arguments") or {}, run_dir, workdir)
            is_error = out.get("ok") is False
        except KeyError:
            return {"jsonrpc": "2.0", "id": mid, "error": {"code": -32602, "message": f"unknown tool {params.get('name')}"}}
        except Exception as exc:  # report, do not crash the session
            out, is_error = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}, True
        result = {"content": [{"type": "text", "text": json.dumps(out)}], "isError": is_error}
    elif method == "ping":
        result = {}
    elif mid is None:  # notification (e.g. notifications/initialized)
        return None
    else:
        return {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"method not found: {method}"}}
    return {"jsonrpc": "2.0", "id": mid, "result": result}


def main(argv):
    global REPORT_ONLY
    if argv and argv[0] == "--report-only":
        REPORT_ONLY, argv = True, argv[1:]
    run_dir = os.path.abspath(argv[0])
    workdir = os.path.abspath(argv[1]) if len(argv) > 1 else run_dir
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            continue
        reply = handle(msg, run_dir, workdir)
        if reply is not None:
            sys.stdout.write(json.dumps(reply) + "\n")
            sys.stdout.flush()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
