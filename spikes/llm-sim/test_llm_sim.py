"""Tests of the simulated Messages API (spike 6)."""
import json
import os
import sys
import threading
import unittest
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import llm_sim  # noqa: E402

SCENARIO = {"marker": "SPIKE", "usage": {"input_tokens": 7, "output_tokens": 3},
            "turns": [{"tool_use": {"name": "report", "input": {"token": "{{re:token=([0-9a-f]+)}}"}}},
                      {"tool_use": {"name": "$structured", "input": {"echo": "{{result:value}}"}}},
                      {"text": "done"}]}
TOOLS = [{"name": "report"}, {"name": "StructuredOutput"}]


def user(text):
    return {"role": "user", "content": text}


class Sim(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.log = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".test-requests.jsonl")
        cls.server = llm_sim.serve(SCENARIO, 0, cls.log)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{cls.server.server_address[1]}/v1/messages"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        os.remove(cls.log)

    def post(self, body):
        req = urllib.request.Request(self.url, json.dumps(body).encode(), {"content-type": "application/json"})
        with urllib.request.urlopen(req) as resp:
            return resp.read().decode()

    def test_turn_follows_assistant_count_and_fills_from_prompt(self):
        out = json.loads(self.post({"model": "m", "tools": TOOLS, "messages": [user("SPIKE token=ab12")]}))
        self.assertEqual(out["content"][0]["input"], {"token": "ab12"})
        self.assertEqual(out["stop_reason"], "tool_use")
        self.assertEqual(out["usage"]["input_tokens"], 7)

    def test_structured_tool_and_result_templating(self):
        messages = [user("SPIKE"), {"role": "assistant", "content": [{"type": "text", "text": "x"}]},
                    {"role": "user", "content": [{"type": "tool_result", "tool_use_id": "t", "content": '{"value": 42}'}]}]
        out = json.loads(self.post({"model": "m", "tools": TOOLS, "messages": messages}))
        self.assertEqual(out["content"][0]["name"], "StructuredOutput")
        self.assertEqual(out["content"][0]["input"], {"echo": 42})

    def test_side_requests_do_not_consume_the_script(self):
        no_marker = json.loads(self.post({"model": "m", "tools": TOOLS, "messages": [user("title please")]}))
        no_tools = json.loads(self.post({"model": "m", "messages": [user("SPIKE")]}))
        self.assertEqual([no_marker["content"], no_tools["content"]], [[{"type": "text", "text": "ok"}]] * 2)

    def test_stream_emits_the_anthropic_event_sequence(self):
        raw = self.post({"model": "m", "stream": True, "tools": TOOLS, "messages": [user("SPIKE token=ff")]})
        names = [line[7:] for line in raw.splitlines() if line.startswith("event: ")]
        self.assertEqual(names, ["message_start", "content_block_start", "content_block_delta", "content_block_stop",
                                 "message_delta", "message_stop"])


if __name__ == "__main__":
    unittest.main()
