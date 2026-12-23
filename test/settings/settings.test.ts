import assert from "node:assert/strict";
import { test } from "node:test";
import { settle } from "../../src/settings/index.ts";

const TEST = 'test: {run: npm test, one: "npm test -- {test}", report: j.xml}';
const project = (more = "") => `repos:\n  main:\n    path: .\n    ${TEST}\n${more}`;
function problems(text: string | undefined): string {
  const settled = settle(text);
  return "problems" in settled
    ? settled.problems.map((one) => `${one.found} | ${one.type_this}`).join("\n")
    : "";
}

test("CG-20 what is absent has its default", () => {
  assert.deepEqual(settle(project()), {
    settings: {
      harness: null,
      profile: "LOW",
      instruction: null,
      test: { run: "npm test", in: ".", one: "npm test -- {test}", report: "j.xml" },
      commit_trailer: null,
    },
  });
});

const REFUSED: [string, string | undefined, RegExp][] = [
  [
    "CG-21 an unknown key",
    project("profil: LOW\n"),
    /profil is unknown \| Allowed here: form, harness, profile/,
  ],
  [
    "CG-21 an unknown key further down",
    project().replace("path: .", "path: .\n    brunch: wave"),
    /repos\.main\.brunch.*branch/,
  ],
  ["CG-21 an unknown value", project("profile: low\n"), /profile: .*LOW/],
  ["FM-11 a number where a text is expected", project("instruction: 1.10\n"), /instruction/],
  ["FM-11 `yes` is not true", project("index_line: yes\n"), /index_line/],
  ["FM-11 a key given twice", project("profile: LOW\nprofile: LOW\n"), /profile|unique/i],
  ["FM-12 a command without its mark", project().replace("{test}", ""), /\{test\}/],
  ["FM-12 a mark inside quotes", project().replace("-- {test}", "-- '-t {test}'"), /out of any quote/],
  [
    "FM-12 a mark in a command inside the command",
    project().replace('one: "', 'one: "x \\"$(y \\"'),
    /out of any quote/,
  ],
  ["a folder outside the repository", project().replace("report: j.xml", "report: ../j.xml"), /report/],
  ["a file that is not YAML", "repos: [", /settings\.yaml/],
  ["spec-06 no repository at `.`", project().replace("path: .", "path: ../api"), /has the path/],
  ["CG-27 no test command", undefined, /not delivered yet \| .*repos/],
  ["CG-27 another profile", project("profile: HIGH\n"), /profile: "HIGH" is not delivered yet/],
  ["CG-27 runs in parallel", project("parallel: {runs: 3}\n"), /parallel\.runs: 3/],
  ["CG-27 a limit", project("limits: {cost: 20}\n"), /limits/],
  [
    "CG-27 pull requests",
    project().replace("path: .", "path: .\n    exit: pull-request"),
    /repos\.main\.exit/,
  ],
  ["CG-27 a second repository", `${project()}  api: {path: ../api}\n`, /repos\.api/],
];
for (const [what, text, expected] of REFUSED)
  test(`${what} is refused`, () => assert.match(problems(text), expected));

test("CG-27 a default written in full is not refused", () => {
  const full = project("profile: LOW\nparallel: {runs: false}\nindex_line: false\n");
  assert.equal(
    problems(full.replace("path: .", "path: .\n    branch: wave\n    commit: per-run\n    exit: none")),
    "",
  );
});

test("CG-27 each key that this version does not follow is refused, never ignored", () => {
  const more = {
    include_run_files: "true",
    actions: "{never: [{target: x}]}",
    tools: "[a]",
    index_line: "true",
    models: "{claude-code: {small: a}}",
  };
  for (const [key, value] of Object.entries(more))
    assert.match(problems(project(`${key}: ${value}\n`)), new RegExp(`${key}: .*not delivered yet`));
  const inside = { branch: "current", commit: "never", exit: "push", prepare: "{run: x}" };
  for (const [key, value] of Object.entries(inside))
    assert.match(
      problems(project().replace("path: .", `path: .\n    ${key}: ${value}`)),
      new RegExp(`main\\.${key}`),
    );
  for (const one of ["related: 'x {files}'", "fast: x", "share: 5"])
    assert.match(
      problems(project().replace("{run: npm test", `{${one}, run: npm test`)),
      /main\.test\./,
      one,
    );
});

test("FM-10 a refusal names the value; FM-12 each mark is looked at", () => {
  assert.match(problems(project("profile: low\n")), /found "low"/);
  assert.match(problems(project().replace("-- {test}", "-- {test} '{test}'")), /out of any quote/);
});
