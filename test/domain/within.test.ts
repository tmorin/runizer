// What a run of a wave owes to it, each fault put in on purpose.
import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLE_OF_NEEDS, EXAMPLE_WITHIN } from "../../src/agents/forms.ts";
import { runText } from "../../src/agents/index.ts";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { givenTo, type Question } from "../../src/domain/index.ts";
import { otherNeeds } from "../../src/domain/run/needs.ts";
import { E, N, needsWithin, readSteps, STEPS_OF_WAVE } from "../tools/results.ts";

const [, , U] = EXAMPLE_OF_NEEDS.statements;
const said = (change: { statements?: object[]; fields?: object }, run = "r02", steps = EXAMPLES): string => {
  const judged = needsWithin({ ...EXAMPLE_WITHIN, ...change }, run, steps);
  return "errors" in judged ? judged.errors.join("; ") : "";
};
const all: { id: string }[] = EXAMPLE_WITHIN.statements;
const without = (...ids: string[]) => all.filter(({ id }) => !ids.includes(id));
const withOne = (id: string, by: object) => all.map((one) => (one.id === id ? { ...one, ...by } : one));

test("WV-42 RN-10 what the wave asks of a run, and nothing else", () => {
  assert.equal(said({}), "");
  const REFUSED: [string, object[], RegExp][] = [
    ["a criterion promised without its check", without("K3"), /^C2: this run promises this criterion/],
    [
      "another test than that of the criterion",
      withOne("K1", { see: { test: "x.js › lines" } }),
      /^C1: it is seen by the test "test\/export\.test\.js › one line per invoice"/,
    ],
    ["a reading for a test", withOne("K1", { see: { read: "a", why: "b" } }), /^C1: it is seen by the test/],
    ["a criterion of another run", withOne("K3", { from: ["C4"] }), /K3: nobody asked for it/],
    ["a demand of its own", [...all, { ...N, id: "N9" }], /^N9: the demands and the causes are those/],
    ["a cause of its own", [...all, { ...U, id: "U9" }], /^U9: the demands and the causes are those/],
    ["a name of the wave", [...all, { ...E, id: "E1" }], /^E1: this name is given twice/],
  ];
  for (const [what, statements, expected] of REFUSED) assert.match(said({ statements }), expected, what);
  // What it adds goes on after the names of the wave, and may come from its choices.
  assert.equal(said({ statements: [...withOne("FR1", { from: ["D1", "E3"] }), { ...E, id: "E9" }] }), "");
});

test("WV-32 RN-14 a run that the roadmap says full is not light", () => {
  const fields = { run_form: "light", files: ["a.js"] };
  assert.match(said({ fields }), /^fields\.run_form: the roadmap says full: a format of data/);
});

test("CG-C9 what is around was looked for by the wave", () => {
  const fields = { ...EXAMPLE_WITHIN.fields, around: [{ what: "x", by: ["C1"] }] };
  assert.match(said({ fields }), /^fields\.around: the wave has already answered it/);
});

test("CG-08 WV-42 what a run receives names what the wave took out, and the test that it does not owe", () => {
  const [line] = EXAMPLES.roadmap.statements;
  const statements = [
    { ...line, from: ["C1", "C2"] },
    { ...line, id: "r02", from: ["C1"] },
  ];
  const roadmap = { ...EXAMPLES.roadmap, statements };
  const steps = readSteps({ ...STEPS_OF_WAVE, roadmap });
  const text = runText(givenTo("r01", { ...steps, used: ["D7", "C1"] }, [], []));
  assert.match(text, /Highest names taken by the wave:\*\* E3, X1, D7\./);
  assert.match(text, /Left to a later run,\*\* that promises it too: the test of C1\./);
  // All that is cited is there, but the criteria of the others.
  const shown = [...text.matchAll(/"id":"(\w+)"/g)].map(([, id]) => id);
  const cited = [...text.matchAll(/"(?:from|by)":\[([^\]]*)\]/g)].flatMap(
    ([, all = ""]) => all.match(/[A-Z]+\d+/g) ?? [],
  );
  assert.deepEqual(
    cited.filter((id) => !shown.includes(id) && !id.startsWith("C")),
    [],
  );
  assert.doesNotMatch(runText(givenTo("r02", steps, [], [])), /Left to a later run/);
});

test("RN-10 a criterion that a later run promises too: its test is owed by the last one", () => {
  const line = EXAMPLES.roadmap.statements[1];
  const roadmap = {
    ...EXAMPLES.roadmap,
    statements: [...EXAMPLES.roadmap.statements, { ...line, id: "r03" }],
  };
  const statements = withOne("K1", { see: { test: "x.js › half" } });
  const steps = { ...EXAMPLES, roadmap } as typeof EXAMPLES;
  assert.equal(said({ statements }, "r02", steps), "");
  assert.match(said({ statements }, "r03", steps), /^C1: it is seen by the test/);
});

test("CG-C1 a run that promises no criterion works for its own line", () => {
  const [, second] = EXAMPLES.roadmap.statements;
  const roadmap = { ...EXAMPLES.roadmap, statements: [{ ...second, from: [] }] };
  const steps = { ...EXAMPLES, roadmap } as typeof EXAMPLES;
  assert.match(said({}, "r02", steps), /K1: nobody asked/);
  const statements = [{ ...all[1], from: ["r02"] }];
  assert.equal(said({ statements }, "r02", steps), "");
});

test("WV-25 words of the human in an answer to a run ask for something; those of the option they took do not", () => {
  const option = { id: "a", option: "go on", follows: "with the tax number", goes_on_at: "needs" };
  const answered = (run: string | undefined, words: string) =>
    ({ opened: { question: "q-1", run, options: [option] }, closed: { option: "a", words } }) as Question;
  const wrong = (answer: Question) => {
    const E9 = { ...E, id: "E9", sources: [{ resource: "human:q-1", quote: "the tax number" }] };
    const statements = [...withOne("FR1", { from: ["E9"] }), E9];
    const judged = needsWithin({ ...EXAMPLE_WITHIN, statements }, "r02", EXAMPLES, [answer]);
    return "errors" in judged ? judged.errors.join("; ") : "";
  };
  assert.equal(wrong(answered("r02", "add the tax number")), "");
  assert.match(wrong(answered("r02", "yes")), /FR1: nobody asked/);
  // Before the runs, the criteria could still hold it.
  assert.match(wrong(answered(undefined, "add the tax number")), /FR1: nobody asked/);
});

test("what was met on the way never loses the work beside it, whatever its form", () => {
  const fields = { ...EXAMPLE_WITHIN.fields, other_needs: ["a wrong total", { what: "no price" }] };
  assert.equal(said({ fields }), "");
  assert.deepEqual(
    otherNeeds.parse(fields.other_needs)?.map((one) => one.text),
    ["a wrong total", '{"what":"no price"}'],
  );
  for (const other_needs of ["none", null, { title: "a", text: "b" }, undefined])
    assert.equal(said({ fields: { ...EXAMPLE_WITHIN.fields, other_needs } }), "");
});

test("CG-A2 a criterion seen by a command is due once all that promise it are done, one declared long never", () => {
  const see = (more: object) => ({ command: "node check.js", expects: { exit: 0 }, harmless: true, ...more });
  const [C] = STEPS_OF_WAVE.objective.statements.filter(
    (one) => "id" in one && String(one.id).startsWith("C"),
  );
  const [line] = EXAMPLES.roadmap.statements;
  const statements = [
    { ...C, id: "C8", see: see({}) },
    { ...C, id: "C9", see: see({ lasts: true }) },
  ];
  const objective = { ...STEPS_OF_WAVE.objective, statements };
  const roadmap = { ...EXAMPLES.roadmap, statements: [{ ...line, from: ["C8", "C9"] }] };
  const steps = readSteps({ ...STEPS_OF_WAVE, objective, roadmap });
  const analysis = { ...EXAMPLES["review-analysis"], fields: { harmless: ["C8", "C9"] } };
  const given = givenTo("r01", { ...steps, "review-analysis": analysis } as unknown as typeof steps, [], []);
  assert.deepEqual(
    given.due.map((one) => one.id),
    ["C8"],
  );
});
