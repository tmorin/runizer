import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { page } from "../tools/ends.ts";
import type { Answer } from "../tools/false-claude.ts";
import { Project, SETTINGS } from "../tools/project.ts";
import { K, needs, verdict, work } from "../tools/results.ts";
import { atFault, blames, END, observed, PASS, ROADMAP, repairs, roadmap, run } from "../tools/wave.ts";

/** Two red tests, one unstable, a slow one, and one that shows what r01 breaks. */
const OLD = `import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { test } from "node:test";
const holds = (path, word) => existsSync(path) && readFileSync(path, "utf8").includes(word);
test("the slow one", () => {
  appendFileSync(process.env.HOME + "/clock", "500\\n");
  return new Promise((done) => setTimeout(done, 500));
});
test("the gift", () => { throw new Error("nobody repairs it"); });
test("the invoice of nobody", () => { if (!existsSync("src/one.js")) throw new Error("no file"); });
test("by luck", () => {
  const seen = process.env.HOME + "/seen";
  if (existsSync(seen)) return rmSync(seen);
  writeFileSync(seen, "");
  throw new Error("bad luck");
});
test("the page", () => {
  if (existsSync("src/one.js") && !holds("src/one.js", "repaired")) throw new Error("page");
});
`;
/** What r02 made does not hold once r04 is there. */
const TWO = `import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
test("the file of two", () => {
  if (!existsSync("src/two.js")) throw new Error("no file");
  if (existsSync("src/four.js") && !readFileSync("src/two.js", "utf8").includes("repaired")) throw new Error("two");
});
`;
/** Works, by the clock of `played-clock.ts`, for so many times what the last good pass of all the tests took. */
const works = (times: number): readonly string[] => [
  process.execPath,
  "-e",
  `const { appendFileSync, globSync, readFileSync } = require("node:fs");
const lines = readFileSync(globSync(".runizer/waves/*/journal.jsonl")[0], "utf8").split("\\n").filter(Boolean).map((one) => JSON.parse(one));
const pass = lines.findLast((one) => one.kind === "tests-ended" && one.samples);
appendFileSync(process.env.HOME + "/clock", ${times} * pass.duration_ms + "\\n");`,
];
const cut = {
  ...roadmap,
  statements: [
    ...roadmap.statements,
    {
      ...roadmap.statements[2],
      id: "r04",
      text: "The file is named",
      after: [{ run: "r03", why: "its file" }],
    },
  ],
};

test("SC-08 CG-A3 CG-A8 CG-A9 WV-66 an old project, red tests, a slow suite: partial passes, what they miss is traced and repaired, twice", (t) => {
  const project = new Project(t);
  project.env["NODE_OPTIONS"] = `--import ${resolve("test/tools/played-clock.ts")}`;
  project.write(".runizer/settings.yaml", SETTINGS.replace(", share: 100", ""));
  project.write("test/old.test.js", OLD);
  project.commit();
  const [one, two, three] = [run("one"), run("two"), run("three")];
  const old = { ...K, id: "K2", from: ["C4"], see: { test: "test/old.test.js › the invoice of nobody" } };
  const [K1] = one[0].result ? (one[0].result as ReturnType<typeof needs>).statements : [];
  const mine = [K1 ?? {}, old];
  const last = [
    { ...K, from: ["C2"], see: { test: "test/three.test.js › the file of three" } },
    { ...K, id: "K2", from: ["C2"], see: { test: "test/four.test.js › the file of four" } },
  ];
  const four: Answer[] = [
    {
      result: needs({
        statements: last,
        fields: { run_form: "light", files: ["src/four.js", "test/four.test.js"] },
      }),
    },
    {
      result: work({ subject: "feat: four" }),
      files: {
        "src/four.js": 'export const name = "four";\n',
        "test/four.test.js":
          'import { test } from "node:test";\nimport "../src/four.js";\ntest("the file of four", () => {});\n',
      },
    },
    // After its own tests: the closing runs them all.
    { result: verdict(), runs: works(1) },
  ];
  project.agentsAnswer(
    ...ROADMAP.map(({ result }) => ({ result: result === roadmap ? cut : result })),
    ...[
      { result: needs({ statements: mine, fields: { run_form: "light", files: ["src/one.js"] } }) },
      one[1],
      one[2],
    ],
    ...[two[0], { ...two[1], files: { ...two[1].files, "test/two.test.js": TWO } }, two[2]],
    ...[three[0], { ...three[1], runs: works(4) }, blames("r01", "the page"), { result: PASS }],
    ...repairs({ "src/one.js": 'export const name = "one"; // repaired\n' }, "test/old.test.js › the page"),
    ...[three[2], ...four],
    ...[observed(), atFault("r02", "C1", "the file of two"), { result: PASS }],
    ...repairs(
      { "src/two.js": 'export const name = "two"; // repaired\n' },
      "test/two.test.js › the file of two",
      "C1",
    ),
    ...END,
  );
  const { stdout } = project.wave();
  assert.match(stdout, /^Closed, objective reached\.$/m, stdout);
  const scopes = project.journal().flatMap((line) => {
    const scope = `${line["scope"]}`;
    return ["complete", "partial"].includes(scope) ? [scope] : [];
  });
  // The start; r01, r02; r03, by the clock; fix1; r03 again; r04; the closing; fix2; the closing again.
  assert.deepEqual(scopes, [
    ...["complete", "partial", "partial", "complete", "complete", "partial", "partial"],
    ...["complete", "partial", "complete"],
  ]);
  const [id = ""] = project.runs();
  const then = project.git("log", "--format=%H", "--grep=^feat: two");
  assert.match(project.git("show", `${then}:${id}/wave.md`), /\*\*A complete pass of the tests is owed:\*\*/);
  const said = page(project, "wave");
  assert.doesNotMatch(said, /is owed/);
  assert.match(
    said,
    /\*\*fix1 added,\*\*.*r01: .*the page[\s\S]*\*\*fix2 added,\*\*.*r02: .*the file of two/,
  );
  assert.match(said, /found by a complete one \(2\)\n\n- `the page`\n- `the file of two`/);
  assert.match(said, /no run answers for\n\n- `the gift`\n\n[^\n]*\n\n- `by luck`/);
  for (const name of said.match(/runs\/fix\d\/result\.md/g) ?? assert.fail("no link to an added run"))
    assert.match(project.git("show", `HEAD:${id}/${name}`), /^# /);
  assert.match(said, /`the invoice of nobody`, by \[r01\]/);
  assert.match(said, /All the tests: [\d.]+ s now[\s\S]*Slowest tests: `the slow one`/);
  assert.equal(project.git("log", "--format=%s", "--", "test/old.test.js"), "First commit");
});
