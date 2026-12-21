#!/usr/bin/env python3
"""Simulated Anthropic Messages API for token-free harness tests (spike 6).

Serves POST /v1/messages (streaming SSE or plain JSON) and POST /v1/messages/count_tokens.
Answers come from a scripted scenario, chosen without server state so that retries and
side requests do not shift the script:

- the turn index is the number of assistant messages already present in the request;
- a request whose last user message does not carry the scenario's ``marker`` (side requests
  such as title generation or quota probes) gets the scenario's ``side_reply`` text.

Scenario file (JSON)::

    {"marker": "RUNIZER-SPIKE",            # optional, substring of the conversation
     "side_reply": "ok",                    # optional
     "turns": [
        {"text": "Reading the file."},
        {"tool_use": {"name": "Bash", "input": {"command": "ls"}}},
        {"tool_use": {"name": "$structured", "input": {"verdict": "pass"}}},
        {"text": "{\\"verdict\\": \\"pass\\"}"}
     ]}

String values ``{{result:a.b}}`` in a tool input are replaced by key ``a.b`` of the newest JSON
tool result of the request that holds it; ``{{re:PATTERN}}`` by group 1 of
the first match of PATTERN in the conversation text (to echo a value given in the prompt), parsed as JSON (to echo a dispatch token, for instance).
Requests that offer no tools are side requests too.

Optional ``"usage"`` (Anthropic usage fields) is reported on every scripted turn, so that
adapters' usage accounting can be checked.

``$structured`` resolves to the single tool whose name contains "structured" or "output"
offered in the request (how a harness asks for schema-constrained output). Every request is
appended to the log file as one JSON line so that a test can inspect what the harness sent.

Standard library only. Usage: llm_sim.py SCENARIO.json [--port 0] [--log requests.jsonl]
Prints ``LISTENING <port>`` on stdout once ready.
"""
import argparse
import json
import re
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

USAGE = {"input_tokens": 0, "output_tokens": 0, "cache_creation_input_tokens": 0, "cache_read_input_tokens": 0}


def _text_of(content):
    if isinstance(content, str):
        return content
    parts = []
    for block in content or []:
        if block.get("type") == "text":
            parts.append(block.get("text", ""))
        elif block.get("type") == "tool_result":
            parts.append(_text_of(block.get("content")))
    return "\n".join(parts)


def conversation_text(body):
    texts = [_text_of(m.get("content")) for m in body.get("messages", [])]
    system = body.get("system")
    texts.append(system if isinstance(system, str) else _text_of(system))
    return "\n".join(texts)


def resolve_tool(name, body):
    if name != "$structured":
        return name
    tools = [t.get("name", "") for t in body.get("tools", []) or []]
    hits = [t for t in tools if "structured" in t.lower() or "output" in t.lower()]
    if len(hits) != 1:
        raise LookupError(f"$structured matches {hits!r} among {tools!r}")
    return hits[0]


def tool_results(body):
    """JSON tool results of the request, newest first (non-JSON results are skipped)."""
    found = []
    for message in reversed(body.get("messages", [])):
        content = message.get("content")
        if isinstance(content, list):
            for block in reversed(content):
                if block.get("type") == "tool_result":
                    try:
                        found.append(json.loads(_text_of(block.get("content"))))
                    except json.JSONDecodeError:
                        pass
    return found


def lookup(results, path):
    for node in results:
        try:
            for key in path.split("."):
                node = node[key] if isinstance(node, dict) else node[int(key)]
            return node
        except (KeyError, IndexError, ValueError, TypeError):
            continue
    raise LookupError(f"no tool result holds {path}")


def fill(value, results, text=""):
    if isinstance(value, dict):
        return {k: fill(v, results, text) for k, v in value.items()}
    if isinstance(value, list):
        return [fill(v, results, text) for v in value]
    if isinstance(value, str) and value.startswith("{{result:") and value.endswith("}}"):
        return lookup(results, value[9:-2])
    if isinstance(value, str) and value.startswith("{{re:") and value.endswith("}}"):
        match = re.search(value[5:-2], text)
        if not match:
            raise LookupError(f"no match for {value[5:-2]}")
        return match.group(1)
    return value


def pick_turn(scenario, body):
    marker = scenario.get("marker")
    if not body.get("tools") or (marker and marker not in conversation_text(body)):
        return {"text": scenario.get("side_reply", "ok")}, "side"
    index = sum(1 for m in body.get("messages", []) if m.get("role") == "assistant")
    turns = scenario["turns"]
    if index >= len(turns):
        return {"text": scenario.get("exhausted_reply", "Done.")}, f"exhausted:{index}"
    return turns[index], f"turn:{index}"


def content_blocks(turn, body):
    blocks = []
    if "text" in turn:
        blocks.append({"type": "text", "text": turn["text"]})
    if "tool_use" in turn:
        call = turn["tool_use"]
        blocks.append({"type": "tool_use", "id": f"toolu_sim_{len(body.get('messages', []))}",
                       "name": resolve_tool(call["name"], body), "input": fill(call.get("input", {}), tool_results(body), conversation_text(body))})
    return blocks


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "llm-sim/0.1"

    def log_message(self, fmt, *args):  # keep stderr quiet
        pass

    def _read_body(self):
        length = int(self.headers.get("content-length") or 0)
        raw = self.rfile.read(length) if length else b""
        try:
            return json.loads(raw or b"{}")
        except json.JSONDecodeError:
            return {"_unparsed": raw.decode("utf-8", "replace")}

    def _log(self, entry):
        with self.server.log_lock, open(self.server.log_path, "a", encoding="utf-8") as fh:
            fh.write(json.dumps(entry) + "\n")

    def _json(self, status, payload):
        data = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        self._log({"method": "GET", "path": self.path})
        self._json(404, {"type": "error", "error": {"type": "not_found_error", "message": self.path}})

    def do_HEAD(self):
        self.send_response(200)
        self.send_header("content-length", "0")
        self.end_headers()

    def do_POST(self):
        body = self._read_body()
        path = self.path.split("?")[0].rstrip("/")
        headers = {k.lower(): v for k, v in self.headers.items() if k.lower() in ("anthropic-version", "anthropic-beta", "user-agent", "x-app")}
        if path.endswith("/messages/count_tokens"):
            self._log({"method": "POST", "path": path, "kind": "count_tokens"})
            return self._json(200, {"input_tokens": 1})
        if not path.endswith("/messages"):
            self._log({"method": "POST", "path": path, "kind": "unknown"})
            return self._json(404, {"type": "error", "error": {"type": "not_found_error", "message": path}})
        try:
            turn, how = pick_turn(self.server.scenario, body)
            blocks = content_blocks(turn, body)
        except (LookupError, ValueError, IndexError) as exc:
            self._log({"method": "POST", "path": path, "kind": "error", "error": str(exc)})
            return self._json(400, {"type": "error", "error": {"type": "invalid_request_error", "message": str(exc)}})
        stop = "tool_use" if any(b["type"] == "tool_use" for b in blocks) else "end_turn"
        self._log({"method": "POST", "path": path, "kind": "messages", "picked": how, "headers": headers,
                   "model": body.get("model"), "stream": bool(body.get("stream")),
                   "tools": [t.get("name") for t in body.get("tools", []) or []],
                   "n_messages": len(body.get("messages", [])), "answer": blocks, "request": body})
        message = {"id": f"msg_sim_{how}", "type": "message", "role": "assistant", "model": body.get("model", "sim"),
                   "content": blocks, "stop_reason": stop, "stop_sequence": None,
                   "usage": dict(USAGE, **(self.server.scenario.get("usage", {}) if how != "side" else {}))}
        if not body.get("stream"):
            return self._json(200, message)
        self._stream(message)

    def _stream(self, message):
        self.send_response(200)
        self.send_header("content-type", "text/event-stream")
        self.send_header("cache-control", "no-cache")
        self.send_header("connection", "close")
        self.end_headers()

        def event(name, data):
            self.wfile.write(f"event: {name}\ndata: {json.dumps(data)}\n\n".encode())

        start = dict(message, content=[], stop_reason=None)
        start["usage"] = dict(start["usage"], output_tokens=0)
        event("message_start", {"type": "message_start", "message": start})
        for i, block in enumerate(message["content"]):
            if block["type"] == "text":
                event("content_block_start", {"type": "content_block_start", "index": i, "content_block": {"type": "text", "text": ""}})
                event("content_block_delta", {"type": "content_block_delta", "index": i, "delta": {"type": "text_delta", "text": block["text"]}})
            else:
                head = {k: block[k] for k in ("type", "id", "name")}
                event("content_block_start", {"type": "content_block_start", "index": i, "content_block": dict(head, input={})})
                event("content_block_delta", {"type": "content_block_delta", "index": i,
                                              "delta": {"type": "input_json_delta", "partial_json": json.dumps(block["input"])}})
            event("content_block_stop", {"type": "content_block_stop", "index": i})
        event("message_delta", {"type": "message_delta", "delta": {"stop_reason": message["stop_reason"], "stop_sequence": None},
                                "usage": {"output_tokens": message["usage"]["output_tokens"]}})
        event("message_stop", {"type": "message_stop"})
        self.wfile.flush()
        self.close_connection = True


def serve(scenario, port=0, log_path="requests.jsonl"):
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.scenario = scenario
    server.log_path = log_path
    server.log_lock = threading.Lock()
    return server


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("scenario")
    ap.add_argument("--port", type=int, default=0)
    ap.add_argument("--log", default="requests.jsonl")
    args = ap.parse_args(argv)
    with open(args.scenario, encoding="utf-8") as fh:
        scenario = json.load(fh)
    server = serve(scenario, args.port, args.log)
    print(f"LISTENING {server.server_address[1]}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
