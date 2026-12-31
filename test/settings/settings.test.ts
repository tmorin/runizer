import assert from "node:assert/strict";
import { test } from "node:test";
import { settle } from "../../src/settings/index.ts";

const TEST = 'test: {run: npm test, one: "npm test -- {test}", report: j.xml}';
const TOP = "form, harness, profile, instruction, limits, models, repos, commit_trailer";
const IN_REPOSITORY = "path, exit, test";
const IN_TEST = "run, in, one, report";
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
      test: [{ run: "npm test", in: ".", one: "npm test -- {test}", report: "j.xml" }],
      commit_trailer: null,
      cost: null,
      models: {},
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
    /repos\.main\.brunch is unknown \| Allowed here: path, exit, test/,
  ],
  ["CG-21 an unknown value", project("profile: low\n"), /profile: .*LOW/],
  ["FM-11 a number where a text is expected", project("instruction: 1.10\n"), /instruction/],
  ["FM-11 a key given twice", project("profile: LOW\nprofile: LOW\n"), /profile|unique/i],
  [
    "CG-33 a model that would be an option",
    project("models: {claude-code: {small: --x}}\n"),
    /models.*name of a model/,
  ],
  [
    "CG-33 a size nobody knows",
    project("models: {claude-code: {huge: a}}\n"),
    /huge is unknown \| Allowed here: small, medium, large/,
  ],
  ["FM-12 a command without its mark", project().replace("{test}", ""), /\{test\}/],
  ["FM-12 a mark inside quotes", project().replace("-- {test}", "-- '-t {test}'"), /out of any quote/],
  [
    "FM-12 a mark in a command inside the command",
    project().replace('one: "', 'one: "x \\"$(y \\"'),
    /out of any quote/,
  ],
  ["a folder outside the repository", project().replace("report: j.xml", "report: ../j.xml"), /report/],
  [
    "a suite of a list without its way to run one test",
    "repos: {main: {path: ., test: [{run: a, one: 'b {test}', report: r.xml}, {run: c, report: s.xml}]}}",
    /go together/,
  ],
  [
    "CG-21 a wrong value in a list, with its place",
    "repos: {main: {path: ., test: [{run: a, one: 'b {test}', report: r.xml}, {runs: c}]}}",
    /main\.test\.1\.runs is unknown \| Allowed here: run, in, one, report/,
  ],
  ["a file that is not YAML", "repos: [", /settings\.yaml/],
  ["spec-06 no repository at `.`", project().replace("path: .", "path: ../api"), /has the path/],
  ["CG-A0 a test command without its result file", project().replace(", report: j.xml", ""), /go together/],
  [
    "a command with a hidden character",
    project().replace("report: j.xml", 'report: "j\\u202e.xml"'),
    /hidden character/,
  ],
  ...["3164", "034f", "fe0f", "00a0", "2800"].map((code): [string, string, RegExp] => [
    `a command that holds U+${code}`,
    project().replace("report: j.xml", `report: "j\\u${code}.xml"`),
    /hidden character/,
  ]),
  ["a result file that is not XML", project().replace("j.xml", "j.txt"), /ends with \.xml/],
];
for (const [what, text, expected] of REFUSED)
  test(`${what} is refused`, () => assert.match(problems(text), expected));

test("CG-75 a limit of cost is a number of dollars above 0", () => {
  const read = settle(project("limits: {cost: 2.5}\n"));
  assert.equal("settings" in read && read.settings.cost, 2.5);
  assert.match(problems(project("limits: {cost: 0}\n")), /limits\.cost/);
});

test("CG-14 a path that no agent may touch is from the top of the project", () => {
  const read = settle(project("limits: {off_limits: [infra/, .env]}\n"));
  assert.deepEqual("settings" in read && read.settings.off_limits, ["infra/", ".env"]);
  for (const path of ["/etc/hosts", "../beside", "a/../b", "./a", "a/./b", "a//b", "a/*"])
    assert.match(problems(project(`limits: {off_limits: [${path}]}\n`)), /from the top of the project/);
});

test("CG-27 a key that is not used is unknown, at its usual value too", () => {
  const unknown = (text: string, key: string, allowed: string) =>
    assert.equal(problems(text), `.runizer/settings.yaml: ${key} is unknown | Allowed here: ${allowed}`);
  const top = {
    parallel: "{runs: false}",
    actions: "{never: [{target: x}]}",
    tools: "[a]",
    index_line: "false",
  };
  for (const [key, value] of Object.entries(top)) unknown(project(`${key}: ${value}\n`), key, TOP);
  const inRepository = { branch: "wave", commit: "per-run", prepare: "{run: x}" };
  for (const [key, value] of Object.entries(inRepository))
    unknown(
      project().replace("path: .", `path: .\n    ${key}: ${value}`),
      `repos.main.${key}`,
      IN_REPOSITORY,
    );
  const inTest = { related: "'x {files}'", fast: "x", share: "5" };
  for (const [key, value] of Object.entries(inTest))
    unknown(
      project().replace("{run: npm test", `{${key}: ${value}, run: npm test`),
      `repos.main.test.${key}`,
      IN_TEST,
    );
});

test("spec-06 each key that is used is read", () => {
  const top = [
    "form: 1",
    "harness: claude-code",
    "profile: HIGH",
    "models: {claude-code: {medium: sonnet}}",
    "instruction: be brief",
    'commit_trailer: "Run: x"',
    "",
  ].join("\n");
  assert.deepEqual(settle(top + project().replace("{run:", "{in: sub, run:")), {
    settings: {
      harness: "claude-code",
      profile: "HIGH",
      instruction: "be brief",
      test: [{ run: "npm test", in: "sub", one: "npm test -- {test}", report: "j.xml" }],
      commit_trailer: "Run: x",
      cost: null,
      models: { "claude-code": { medium: "sonnet" } },
    },
  });
});

test("CG-27 a second repository is still not delivered", () => {
  const found = problems(`${project()}  api: {path: ../api}\n`);
  assert.match(found, /repos\.api: "a second repository" is not delivered yet/);
  assert.doesNotMatch(found, /is unknown/);
});

test("FM-10 a refusal names the value; FM-12 each mark is looked at", () => {
  assert.match(problems(project("profile: low\n")), /found "low"/);
  assert.match(problems(project().replace("-- {test}", "-- {test} '{test}'")), /out of any quote/);
});

test("WV-81 CG-27 `exit: push` is read; `pull-request` is not delivered yet", () => {
  const asked = (exit: string) => project().replace("path: .", `path: .\n    exit: ${exit}`);
  assert.match(JSON.stringify(settle(asked("push"))), /"exit":"push"/);
  assert.match(problems(asked("pull-request")), /repos\.main\.exit: "pull-request" is not delivered yet/);
});
