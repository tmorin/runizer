import assert from "node:assert/strict";
import { test } from "node:test";
import { readEvents, steps, wrongTools } from "../../src/adapter/claude-code/index.ts";

const RESULT = { outcome: "done" };
const events = (end: object, ...others: object[]) =>
  [...others, { type: "result", subtype: "success", is_error: false, api_error_status: null, ...end }]
    .map((one) => JSON.stringify(one))
    .join("\n");

test("HA-20 only a result is an answer, whatever is said of it", () => {
  assert.equal(readEvents(events({ structured_output: RESULT }), "").ended, "answered");
  assert.equal(readEvents(events({ result: "All done!" }), "").ended, "no-result");
  assert.equal(readEvents("", "").ended, "no-result");
  assert.equal(readEvents('{"type":"result","structured_out', "").ended, "no-result");
});

test("CG-70 FM-21 the cost is the figure of the harness, and unknown is not zero", () => {
  const cost = (total_cost_usd?: unknown) =>
    readEvents(events({ structured_output: RESULT, total_cost_usd }), "").cost_usd;
  assert.deepEqual([cost(0.25), cost(), cost("?")], [0.25, undefined, undefined]);
});

test("CG-92 a server that refuses or is busy: unavailable, with the words of the harness", () => {
  for (const status of [401, 403, 404, 429, 500, 529]) {
    const read = readEvents(events({ is_error: true, api_error_status: status, result: "Please wait" }), "");
    assert.deepEqual([read.ended, read.words], ["unavailable", "Please wait"], `${status}`);
  }
  const login = events(
    { is_error: true, result: "Please log in" },
    { type: "assistant", error: "authentication_failed" },
  );
  assert.equal(readEvents(login, "").ended, "unavailable");
  assert.equal(readEvents(events({ is_error: true, api_error_status: 400 }), "").ended, "no-result");
  assert.equal(readEvents(events({ is_error: true, result: "Too many turns" }), "").ended, "no-result");
});

test("HA-20 an odd side of the answer does not hide the answer", () => {
  const odd = {
    modelUsage: { m: { inputTokens: 1.5 } },
    permission_denials: [{ tool_name: "Bash", tool_input: "x" }],
  };
  const read = readEvents(events({ structured_output: RESULT, ...odd }), "");
  assert.deepEqual([read.ended, read.tokens, read.refused], ["answered", {}, [{ to: "run", what: "Bash" }]]);
});

test("CG-92 an error that was got over says nothing of the end", () => {
  const over = [
    { type: "assistant", error: "rate_limit" },
    { type: "assistant", message: {} },
  ];
  assert.equal(
    readEvents(events({ is_error: true, result: "Too many turns" }, ...over), "").ended,
    "no-result",
  );
  const asked = { type: "assistant", error: "invalid_request" };
  assert.equal(readEvents(events({ is_error: true, api_error_status: 404 }, asked), "").ended, "no-result");
});

test("CG-72 tokens by model; what is not said is unknown, not zero", () => {
  const read = readEvents(events({ modelUsage: { m: { inputTokens: 3, outputTokens: 0 }, n: {} } }), "");
  const unknown = { input: null, output: null, cache_read: null, cache_write: null };
  assert.deepEqual(read.tokens, { m: { ...unknown, input: 3, output: 0 }, n: unknown });
  assert.deepEqual(readEvents(events({}), "").tokens, {});
});

test("CG-B9 HA-41 what was refused, and why, is given back", () => {
  const read = readEvents(
    events({
      permission_denials: [
        { tool_name: "Bash", tool_use_id: "x", tool_input: { command: "npm test" } },
        { tool_name: "Edit", tool_input: { file_path: "/p/a.js" } },
        { tool_name: "Read" },
      ],
    }),
    "this workspace has not been trusted",
  );
  assert.deepEqual(read.refused, [
    { to: "run", what: "Bash npm test" },
    { to: "write", what: "Edit /p/a.js" },
    { to: "other", what: "Read" },
  ]);
  assert.match(read.words, /not been trusted/);
});

test("CG-16 a step is an answer or a tool that ends; while a tool runs, its own limit", () => {
  const step = steps({ silent_ms: 1, tool_ms: 2 });
  const said = (type: string, ...content: object[]) => step(JSON.stringify({ type, message: { content } }));
  const tool = (id: string) => ({ type: "tool_use", id });
  const ended = (tool_use_id: string) => ({ type: "tool_result", tool_use_id });
  assert.equal(step('{"type":"system","subtype":"api_retry"}'), undefined);
  assert.equal(said("assistant", { type: "text" }), 1);
  assert.equal(said("assistant", tool("a"), tool("b")), 2);
  assert.equal(said("user", ended("a")), 2);
  assert.equal(said("user", ended("b")), 1);
});

test("AG-07 HA-12 a tool that launches agents, or one tool of a server, is not added", () => {
  const wrong = (...tools: string[]) => wrongTools(tools).map((one) => one.found);
  assert.deepEqual(wrong("mcp__jira", "WebFetch"), []);
  assert.match(
    wrong("mcp__jira__read", "Agent", "Skill").join(),
    /jira__read: a server is added whole.*Agent launches.*Skill launches/,
  );
});
