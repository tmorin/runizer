// The other door (WP-14): a harness drives a work by tools, and is told when it stops.
import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { client } from "../tools/mcp.ts";
import { Project } from "../tools/project.ts";
import { ALL_WELL, ASK, needs } from "../tools/results.ts";
import { STOP } from "../tools/wave.ts";

/** The first agent of the work waits until the test lets it go. */
async function held(t: TestContext) {
  const project = new Project(t);
  const runs = ["sh", "-c", "while [ -d .git ] && [ ! -e .git/go ]; do sleep 0.05; done"];
  project.agentsAnswer({ result: needs(), runs }, ...ALL_WELL.slice(1));
  const mcp = await client(project);
  await mcp.call("start", { need: "x", run: true });
  return { project, mcp, release: () => project.write(".git/go", "") };
}
const ended = async (project: Project) => {
  while (project.held() !== null) await wait(20);
};

test("WP-14 CG-94 CG-B7 by MCP: start replies at once, follow tells the question, then the end @common", async (t) => {
  const project = new Project(t);
  project.agentsAnswer(STOP, { result: ASK }, ...ALL_WELL);
  const mcp = await client(project);
  assert.ok(mcp.instructions.length <= 4096);
  assert.match(mcp.instructions, /`follow`[\s\S]*Never answer for them/);
  const { tools = [] } = await mcp.ask("tools/list", {}).reply;
  assert.equal(tools.map((one) => one.name).join(), "start,follow,answer,pause,close,status,confirm,remove");
  assert.match(
    await mcp.call("remove", { item: "domain/x" }),
    /Only the human.*\n.*runizer remove domain\/x/,
  );

  const started = await mcp.call("start", { need: "x", run: true });
  assert.match(started, /^Run \S+\n {2}harness[\s\S]*cost {8}no limit[\s\S]*call `follow`/);
  assert.match(await mcp.call("follow"), /waits for an answer[\s\S]*q-1: How many decimals\?/);
  assert.match(await mcp.call("answer", { question: "q-1", option: "a" }), /q-1 is answered: a/);
  // Nobody read the lines on the way: what changed and what the tests gave are said before the end.
  assert.match(
    await mcp.call("follow"),
    /files changed: src\/total\.js[\s\S]*P\d+: 3 passed, 0 failed[\s\S]*Done\.\nOne commit/,
  );
  // Over, it has freed the folder: its end is still told.
  assert.equal(project.held(), null);
  assert.match(await mcp.call("follow"), /Done\.\nOne commit/);
  assert.ok(project.journal().some((one) => one.kind === "question-closed" && one["by"] === "passed-on"));
  // Another work since, in a terminal: the end of the first one is not told for it.
  project.agentsAnswer({ result: ASK });
  project.runizer("start", "--run", "y");
  project.runizer("close");
  assert.equal(project.held(), null);
  assert.match(await mcp.call("follow"), /^No work in this folder/);
});

test("S-92 the work ends all the same when the server is killed", async (t) => {
  const { project, mcp, release } = await held(t);
  mcp.begin("follow");
  mcp.server.kill("SIGKILL");
  release();
  await ended(project);
  assert.equal(project.git("rev-list", "--count", "main..HEAD"), "1");
});

test("follow reads from the first line: a work already paused is said paused", async (t) => {
  const { mcp } = await held(t);
  assert.match(await mcp.call("pause"), /is paused/);
  assert.match(await mcp.call("follow"), /is paused in needs/);
  // A name written wrong does not make a `start` without a need, which would go on.
  assert.match(await mcp.call("start", { neeed: "y" }), /neeed/);
  assert.match(await mcp.call("close"), /is being closed/);
});

test("CG-92 by MCP: a follow that waits for the harness gives its words in a sign", async (t) => {
  const project = new Project(t);
  project.agentsAnswer({ status: 429, words: "Limit reached" });
  const mcp = await client(project);
  await mcp.call("start", { need: "x", run: true });
  mcp.begin("follow");
  while (!mcp.signs.some((one) => one.message?.includes("Limit reached"))) await wait(20);
  await mcp.call("pause");
});

test("follow ends when its call is cancelled, and a call that waits gives a sign at each line", async (t) => {
  const { mcp, release } = await held(t);
  const cancelled = mcp.begin("follow");
  mcp.cancel(cancelled.id);
  const waits = mcp.begin("follow");
  // Both are under way once this is replied to.
  await mcp.call("status");
  // A sign sent before the cancellation arrived is not wrong: only what comes now tells.
  const before = mcp.signs.length;
  release();
  await waits.reply;
  assert.deepEqual(
    [...new Set(mcp.signs.slice(before).map((one) => one.progressToken))],
    [`follow-${waits.id}`],
  );
});
