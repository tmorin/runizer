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
    /repos\.main\.brunch is unknown \| Allowed here: path, exit, prepare, test/,
  ],
  ["CG-18 a tool with what it may do", project('tools: ["Bash(git *)"]\n'), /tools.*name of a tool, alone/],
  ["CG-21 FM-10 an unknown value", project("profile: low\n"), /profile: .*LOW.*, found "low"/],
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
    "FM-12 a second mark inside quotes",
    project().replace("-- {test}", "-- {test} '{test}'"),
    /out of any quote/,
  ],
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
  [
    "CG-27 a key that is not used, in a suite given alone,",
    project().replace("{run:", "{shared: 5, run:"),
    /repos\.main\.test\.shared is unknown \| Allowed here: run, in, one, report, related, fast, share$/,
  ],
  [
    "CG-A3 a share that is not a whole number,",
    project().replace("{run:", "{share: 1.10, run:"),
    /repos\.main\.test\.share: .*found 1\.1/,
  ],
  [
    "FM-12 the files joined to another word",
    project().replace("{run:", "{related: 'make F={files}', run:"),
    /related.*a word of its own/,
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

test("CG-6G what may not be undone is allowed by all that names it, and forbidden by one of its names", () => {
  const read = (said: string) => settle(project(`actions: {${said}}\n`));
  const given = read(
    "allow: [{run: make b, target: b}, {run: make c, in: db, target: c}], never: [{run: d}, {target: e}]",
  );
  assert.deepEqual("settings" in given && given.settings.actions, {
    allow: [
      { command: "make b", in: ".", target: "b" },
      { command: "make c", in: "db", target: "c" },
    ],
    never: [{ command: "d" }, { target: "e" }],
  });
  const wrong = (said: string) => problems(project(`actions: {${said}}\n`));
  // Alone, a command would be allowed on any target; together, nobody knows if one of them is enough.
  assert.match(wrong("allow: [{run: make b}]"), /actions\.allow\.0\.target/);
  // No plan that writes its folder otherwise would be the same.
  for (const folder of ["./", "db/", "./db"])
    assert.match(wrong(`allow: [{run: make b, in: ${folder}, target: b}]`), /actions\.allow\.0\.in/, folder);
  assert.match(wrong("never: [{run: d, target: e}]"), /actions\.never\.0: `run` or `target`/);
  assert.match(wrong("never: [{}]"), /actions\.never\.0: `run` or `target`/);
});

test("CG-14 a path that no agent may touch is from the top of the project", () => {
  const read = settle(project("limits: {off_limits: [infra/, .env]}\n"));
  assert.deepEqual("settings" in read && read.settings.off_limits, ["infra/", ".env"]);
  for (const path of ["/etc/hosts", "../beside", "a/../b", "./a", "a/./b", "a//b", "a/*"])
    assert.match(problems(project(`limits: {off_limits: [${path}]}\n`)), /from the top of the project/);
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
  assert.deepEqual(
    settle(top + project().replace("{run:", "{in: sub, related: 'r {files}', fast: f, run:")),
    {
      settings: {
        harness: "claude-code",
        profile: "HIGH",
        instruction: "be brief",
        test: [
          {
            run: "npm test",
            in: "sub",
            one: "npm test -- {test}",
            report: "j.xml",
            related: "r {files}",
            fast: "f",
          },
        ],
        commit_trailer: "Run: x",
        cost: null,
        models: { "claude-code": { medium: "sonnet" } },
      },
    },
  );
});

test("CG-27 a second repository is still not delivered", () => {
  const found = problems(`${project()}  api: {path: ../api}\n`);
  assert.match(found, /repos\.api: "a second repository" is not delivered yet/);
  assert.doesNotMatch(found, /is unknown/);
});

test("WV-81 CG-27 `exit: push` is read; `pull-request` is not delivered yet", () => {
  const asked = (exit: string) => project().replace("path: .", `path: .\n    exit: ${exit}`);
  assert.match(JSON.stringify(settle(asked("push"))), /"exit":"push"/);
  assert.match(problems(asked("pull-request")), /repos\.main\.exit: "pull-request" is not delivered yet/);
});
