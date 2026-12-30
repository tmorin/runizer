// The limits of cost (CG-75) and of silence (CG-16), played in memory: what is asked, when, and what each answer does.
import assert from "node:assert/strict";
import { test } from "node:test";
import { dollars } from "../../src/domain/index.ts";
import { messageOf } from "../../src/report/index.ts";
import { inAll } from "../../src/report/page.ts";
import { NOTHING_LEARNT } from "../tools/false-claude.ts";
import { played, type Told } from "../tools/player.ts";
import { NEED, needs, verdict, work } from "../tools/results.ts";
import { ONLY, observed, PASS, ROADMAP, SHORT } from "../tools/wave.ts";

const LIGHT: Told[] = [
  { result: needs(), cost: 2 },
  {
    result: work(),
    files: { "src/total.js": "", "test/total.test.js": 'test("total has two decimals")\n' },
    cost: 2,
  },
  { result: verdict() },
];
const questions = ({ lines }: ReturnType<typeof played>) =>
  lines.flatMap((one) => (one.kind === "question-opened" ? [one.why] : []));

test("CG-75 reached, a question before the next launch; a new total, and that launch is made @common", () => {
  const run = played({ limit: 2, raised: ["5 $"] }, ...LIGHT);
  assert.deepEqual(questions(run), ["2.00 $ spent, the limit is 2.00 $"]);
  assert.deepEqual(run.launched, ["needs 1", "light-work 1", "verification 1"]);
  // The last one has no price: it adds nothing, and is said.
  assert.match(
    run.pages.get("result.md") ?? "",
    /Cost: 4\.00 \$, unknown for 1 launches more\. Limit: 2\.00 \$; raised to 5\.00 \$ by q-1, typed/,
  );
});

test("CG-75 FM-21 a launch without a known cost adds nothing, and the question says that the limit is a floor", () => {
  const [first, ...others] = LIGHT as [Told, Told, Told];
  const run = played({ limit: 2 }, { result: needs() }, { ...first }, ...others);
  assert.deepEqual(questions(run), [
    "2.00 $ spent, the limit is 2.00 $; the cost of 1 launches is unknown: more may be spent",
  ]);
});

test("CG-75 given up, a run alone launches nothing more", () => {
  const run = played({ limit: 2 }, ...LIGHT);
  assert.deepEqual(run.launched, ["needs 1"]);
  assert.match(run.said, /closed by the human/);
});

test("CG-75 WV-13 given up in a run of a wave, the wave is closed, and its closing is not asked about", () => {
  const steps = ROADMAP.map((one, at) => (at === ROADMAP.length - 1 ? { ...one, cost: 5 } : one));
  const run = played({ what: "wave", need: NEED, limit: 5 }, ...steps);
  assert.equal(questions(run).length, 1);
  assert.match(run.said, /closed by the human/);
  assert.equal(run.launched.length, ROADMAP.length);
  assert.match(run.pages.get("wave.md") ?? "", /Limit: 5\.00 \$\./);
});

test("CG-75 the author of a retrospective is not paid when the limit cannot pay its reader too", () => {
  const [first, second, last] = LIGHT as [Told, Told, Told];
  const learning = { result: NOTHING_LEARNT, cost: 2 };
  const run = played({ limit: 9 }, first, second, { ...last, cost: 2 }, learning);
  assert.deepEqual(run.launched, ["needs 1", "light-work 1", "verification 1"]);
  assert.match(run.pages.get("result.md") ?? "", /cannot pay it and its reader/);
});

test("CG-75 a sum of floats that reaches the limit is seen as reached", () => {
  const [first, second, last] = LIGHT as [Told, Told, Told];
  const run = played({ limit: 0.8 }, { ...first, cost: 0.1 }, { ...second, cost: 0.7 }, last);
  assert.deepEqual(questions(run), ["0.80 $ spent, the limit is 0.80 $"]);
});

test("CG-75 an amount is shown with the decimals that it has", () => {
  assert.deepEqual([0.001, 2.004, 30].map(dollars), ["0.001 $", "2.004 $", "30.00 $"]);
});

test("CG-75 the question of a limit asks for the new total, not for words that agents read", () => {
  const { said } = played({ limit: 2 }, ...LIGHT);
  assert.match(said, /runizer answer q-1 <go-on\|give-up> "<new total, e\.g\. 30>"/);
  assert.doesNotMatch(said, /that the agents will read/);
});

test("CG-75 FM-21 a launch without an end has an unknown cost, but for the one that moves now", () => {
  const { lines } = played({ limit: 9 }, ...LIGHT);
  const dead = lines.slice(
    0,
    lines.findIndex((one) => one.kind === "launch-ended"),
  );
  assert.match(inAll(dead), /unknown for 1 launches/);
  assert.doesNotMatch(inAll(dead, true), /unknown for/);
});

test("CG-16 CG-91 silent once, launched again; twice at the same place, a pause; after `start`, once more", () => {
  const [needed, written, read] = LIGHT as [Told, Told, Told];
  const [quiet, silent] = [{ silent: true }, { ...written, silent: true }];
  const run = played({}, quiet, needed, silent, silent, silent, written, read);
  const reasons = run.lines.flatMap((one) => (one.kind === "paused" ? [one.reason] : []));
  assert.deepEqual(reasons, ["agent-silent"]);
  assert.equal(run.launched.length, 7);
  const last = run.launches[5]?.now;
  assert.equal(last?.what === "run" && last.changed, null);
});

test("CG-16 CG-92 a wait for the harness does not start the count of silences again", () => {
  const quiet = { silent: true };
  const run = played({}, quiet, { status: 529 }, quiet, ...LIGHT);
  const reasons = run.lines.flatMap((one) => (one.kind === "paused" ? [one.reason] : []));
  assert.deepEqual(reasons, ["harness-unavailable", "agent-silent"]);
});

test("CG-91 CG-75 a limit raised is not counted as an answer at the same place", () => {
  const [needed, written, read] = LIGHT as [Told, Told, Told];
  const quiet = { silent: true, cost: 2 };
  const run = played({ limit: 2, raised: ["3 $", "9 $"] }, needed, quiet, written, read);
  assert.equal(questions(run).length, 2);
  assert.doesNotMatch(run.said, /same place/);
});

test("CG-6B at the limit, the message says the sums and that a new total is typed", () => {
  const { lines } = played({ limit: 2 }, ...LIGHT);
  const asked = lines.slice(0, lines.findIndex((one) => one.kind === "question-opened") + 1);
  const said = messageOf(asked, "/work");
  assert.match(`${said?.text}`, /2\.00 \$ spent/);
  assert.match(`${said && "answer_with" in said && said.answer_with}`, /new total/);
});

test("CG-75 the closing does not ask for its knowledge when the limit cannot pay its reader too", () => {
  const seen = observed({ check: "C2", answer: "yes", place: "src/three.js:1" });
  const run = played({ what: "wave", need: NEED, limit: 5 }, ...SHORT, ...ONLY, seen, {
    result: PASS,
    cost: 4,
  });
  assert.equal(run.launched.filter((one) => one.startsWith("knowledge")).length, 0);
  assert.match(run.pages.get("wave.md") ?? "", /Nothing is learnt: .*cannot pay it and its reader/);
});
