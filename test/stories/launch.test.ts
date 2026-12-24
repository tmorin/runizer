import assert from "node:assert/strict";
import { test } from "node:test";
import { Project } from "../tools/project.ts";
import { needs, work } from "../tools/results.ts";

const NEEDS = needs();
const lines = (project: Project, kind: string) => project.journal().filter((line) => line.kind === kind);

test("CG-10 HA-10 HA-12 HA-14 a launch receives its brief apart from the command line, six tools, a mark", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: NEEDS });
  project.env["CLAUDECODE"] = "1";
  project.runizer("start", "--run", "The total is wrong");
  const [launch] = project.launches();
  assert.match(launch?.brief ?? "", /The total is wrong/);
  assert.ok(!launch?.args.join(" ").includes("The total"));
  const { args = [] } = launch ?? {};
  assert.deepEqual(args.slice(0, -5), [
    ...["-p", "--output-format", "stream-json", "--verbose", "--tools", "Read,Edit,Write,Bash,Glob,Grep"],
    ...["--strict-mcp-config", "--disable-slash-commands", "--json-schema"],
  ]);
  assert.match(args.at(-5) ?? "", /^\{"type":"object"/);
  assert.deepEqual(args.slice(-4), ["--model", "sonnet", "--effort", "high"]);
  assert.ok(!launch?.args.some((one) => /allow|permission|fallback|dangerously/i.test(one)));
  assert.match(launch?.mark ?? "", /^\d{8}-the-total-is-wrong-\w{4}\/L1$/);
  assert.equal(launch?.inside, undefined);
  assert.equal(launch?.cache, "5m");
});

test("HA-14 how long the cache lives, once chosen by the human, stays", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: NEEDS });
  project.env["CLAUDE_CODE_PROMPT_CACHE_TTL"] = "1h";
  project.runizer("start", "--run", "The total is wrong");
  assert.equal(project.launches()[0]?.cache, "1h");
});

test("CG-70 FM-42 a launch gives back its result, its time and its tokens, and all is kept", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: NEEDS });
  const run = project.runizer("start", "--run", "x");
  assert.match(run.stdout, /L1: answered in \d\.\d s, 340 tokens written/);
  const figures = JSON.stringify(lines(project, "launch-ended")[0]?.["figures"]);
  assert.match(figures, /"duration_ms":\d+/);
  const tokens = '{"claude-sonnet-5":{"input":120,"output":340,"cache_read":800,"cache_write":90}}';
  assert.ok(figures.includes(`"tokens":${tokens}`), figures);
  const [folder] = project.runs();
  assert.deepEqual(JSON.parse(project.read(`${folder}/results/L1.json`)), {
    ...{ form: 1, launch: "L1", activity: "needs" },
    ...NEEDS,
  });
  assert.equal(project.read(`${folder}/raw/L1/brief.md`), project.launches()[0]?.brief);
  assert.match(project.read(`${folder}/raw/L1/output.jsonl`), /"subtype":"init"/);
});

test("AG-21 RN-14 handed back, or not light: the run ends, and says why", (t) => {
  for (const [answer, said] of [
    [
      { ...NEEDS, outcome: "handed-back", reason: "it is already so" },
      /needs: handed back: it is already so/,
    ],
    [
      needs({ fields: { run_form: "full", not_light: "a contract changes", files: [] } }),
      /full form.*a contract/,
    ],
  ] as const) {
    const project = new Project(t);
    project.agentsAnswer({ result: answer });
    assert.match(project.runizer("start", "--run", "x").stdout, said);
  }
});

const ENDS: [string, Parameters<Project["agentsAnswer"]>[0], RegExp][] = [
  [
    "CG-13 a wrong form",
    { result: { ...NEEDS, outcome: "ok" } },
    /needs, asked twice, gave a wrong result: outcome/,
  ],
  ["HA-20 no result", { words: "All is done!" }, /needs, asked twice, gave no result: All is done!/],
  ["CG-92 a harness unavailable", { status: 429, words: "Limit reached" }, /unavailable: Limit reached/],
  [
    "CG-B9 a right missing",
    {
      words: "I may not",
      refused: [{ tool_name: "Bash", tool_input: { command: "npm test" } }],
      errors: "not trusted",
    },
    /does not let an agent run \(Bash npm test\): I may not not trusted/,
  ],
];
test("CG-B9 HA-41 an agent hands back because the harness stopped it: its words say what to type", (t) => {
  const project = new Project(t);
  const errors = "This workspace has not been trusted. Run Claude Code here once";
  const refused = [{ tool_name: "Edit", tool_input: { file_path: "a.js" } }];
  const result = { ...work(), outcome: "handed-back", reason: "I may not write" };
  project.agentsAnswer({ result: needs(), errors }, { result, errors, refused });
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(stdout, /L1: answered .*\n {2}the harness warns: This workspace has not been trusted/);
  assert.match(
    stdout,
    /agent write \(Edit a\.js\): This workspace .* here once; light-work: handed back: I may not write/,
  );
});

for (const [what, answer, said] of ENDS)
  test(`${what} ends the run, which says why`, (t) => {
    const project = new Project(t);
    project.agentsAnswer(answer, answer);
    const run = project.runizer("start", "--run", "x");
    assert.equal(run.status, 0);
    assert.match(run.stdout, said);
    assert.equal(lines(project, "accepted").length, 0);
  });
