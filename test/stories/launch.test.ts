import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { Project } from "../tools/project.ts";
import { ALL_WELL, E, K, N, needs, work } from "../tools/results.ts";

const NEEDS = needs();
const lines = (project: Project, kind: string) => project.journal().filter((line) => line.kind === kind);

test("CG-10 HA-10 HA-12 HA-14 CG-70 FM-42 a launch receives its brief apart from the command line, six tools, a mark; its result and its figures are kept", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: NEEDS });
  project.env["CLAUDECODE"] = "1";
  const run = project.runizer("start", "--run", "The total is wrong");
  const [launch] = project.launches();
  assert.match(launch?.brief ?? "", /The total is wrong/);
  assert.ok(!launch?.args.join(" ").includes("The total"));
  const { args = [] } = launch ?? {};
  assert.deepEqual(args.slice(0, 6), [
    ...["-p", "--output-format", "stream-json", "--verbose", "--disable-slash-commands", "--json-schema"],
  ]);
  assert.match(args[6] ?? "", /^\{"type":"object"/);
  assert.deepEqual(args.slice(7), [
    ...["--tools", "Read,Edit,Write,Bash,Glob,Grep", "--strict-mcp-config"],
    ...["--model", "sonnet", "--effort", "high"],
  ]);
  assert.ok(!launch?.args.some((one) => /allow|permission|fallback|dangerously/i.test(one)));
  assert.match(launch?.mark ?? "", /^\d+-\d+\/\d{8}-the-total-is-wrong-\w{4}\/L1$/);
  assert.equal(launch?.inside, undefined);
  assert.equal(launch?.cache, "5m");

  assert.match(run.stdout, /L1: answered in \d\.\d s, 340 tokens written/);
  const figures = JSON.stringify(lines(project, "launch-ended")[0]?.["figures"]);
  assert.match(figures, /"duration_ms":\d+/);
  const tokens = '{"claude-sonnet-5":{"input":120,"output":340,"cache_read":800,"cache_write":90}}';
  assert.ok(figures.includes(`"tokens":${tokens}`), figures);
  assert.deepEqual(lines(project, "accepted")[0]?.["result"], NEEDS);
  assert.equal(project.read(`${project.local()}/raw/L1/brief.md`), launch?.brief);
  assert.match(project.read(`${project.local()}/raw/L1/output.jsonl`), /"subtype":"init"/);
});

test("CG-18 HA-12 the settings add tools and one server: no other server may start", (t) => {
  const project = new Project(t);
  const settings = ".runizer/settings.yaml";
  project.write(settings, `${project.read(settings)}tools: [WebFetch, mcp__jira]\n`);
  project.commit();
  project.agentsAnswer({ result: NEEDS });
  const { stdout } = project.runizer("start", "--run", "The total is wrong");
  assert.match(stdout, /^ {2}tools {7}WebFetch, mcp__jira, added for every agent$/m);
  const { args = [] } = project.launches()[0] ?? {};
  assert.deepEqual(args.slice(args.indexOf("--tools"), -4), [
    ...["--tools", "Read,Edit,Write,Bash,Glob,Grep,WebFetch"],
    ...["--settings", '{"allowedMcpServers":[{"serverName":"jira"}]}'],
  ]);
});

test("HA-14 how long the cache lives, once chosen by the human, stays", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: NEEDS });
  project.env["CLAUDE_CODE_PROMPT_CACHE_TTL"] = "1h";
  project.runizer("start", "--run", "The total is wrong");
  assert.equal(project.launches()[0]?.cache, "1h");
});

test("AG-21 handed back: the run ends, and says why", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: { ...NEEDS, outcome: "handed-back", reason: "it is already so" } });
  assert.match(project.runizer("start", "--run", "x").stdout, /needs: handed back: it is already so/);
});

const soon = `--import ${resolve("test/tools/soon.ts")}`;

for (const goes of ["start", "close"])
  test(`CG-16 one that switched branch, then said nothing: once back, \`${goes}\` puts back what it wrote`, (t) => {
    const project = new Project(t);
    const runs = ["sh", "-c", "git checkout -qb other; sleep 60"];
    project.agentsAnswer({ result: needs() }, { files: { "half.js": "" }, runs });
    project.env["NODE_OPTIONS"] = soon;
    project.runizer("start", "--run", "x");
    project.git("checkout", "-q", "@{-1}");
    project.runizer(goes);
    assert.ok(!project.has("half.js"));
  });

test("CG-16 HA-20 a result given by one that does not end is an answer", (t) => {
  const project = new Project(t);
  project.agentsAnswer({ result: NEEDS, stays: true });
  project.env["NODE_OPTIONS"] = soon;
  project.runizer("start", "--run", "x");
  assert.equal(lines(project, "launch-ended")[0]?.["ended"], "answered");
});

const ENDS: [string, Parameters<Project["agentsAnswer"]>[0], RegExp][] = [
  [
    "HA-20 no result",
    { words: "All is done!" },
    /needs, asked twice, gave no result \(whole in raw\/L\d+\/output\.jsonl\); and no direction.*\n[\s\S]*program said:\n {2}All is done!/,
  ],
  [
    "CG-B9 a right missing",
    {
      words: "I may not",
      refused: [{ tool_name: "Bash", tool_input: { command: "KEY='a b' npm test" } }],
      errors: "not trusted",
    },
    /does not let an agent run \(Bash npm\) \(whole in raw\/L1\/output\.jsonl\): allow it in its settings \(a command that cannot be undone: do not; `runizer close`, and start again saying that the work needs it: .*your yes\)\n[\s\S]*said:\n {2}I may not\n {2}not trusted/,
  ],
];
test("CG-B9 HA-41 an agent hands back because the harness stopped it: its words say what to type", (t) => {
  const project = new Project(t);
  const errors = "This workspace has not been trusted. Run Claude Code here once";
  const refused = [{ tool_name: "Edit", tool_input: { file_path: "a.js" } }];
  const result = { ...work(), outcome: "handed-back", reason: "I may not write" };
  project.agentsAnswer({ result: needs(), errors }, { result, errors, refused });
  const { stdout } = project.runizer("start", "--run", "x");
  assert.match(
    stdout,
    /agent write \(Edit a\.js\): allow it in its settings; light-work: handed back: I may not write\n[\s\S]*said:\n {2}This workspace has not been trusted/,
  );
});

for (const [what, answer, said] of ENDS)
  test(`${what} stops the run, which says why`, (t) => {
    const project = new Project(t);
    project.agentsAnswer(answer, answer, answer, answer);
    const run = project.toTheEnd("--run", "x");
    assert.match(run.stdout, said);
    assert.equal(lines(project, "accepted").length, 0);
  });

test("FM-09 a true quote that names a folder of the machine is found, and the journal does not hold it", (t) => {
  const project = new Project(t);
  const { top } = project;
  const quote = `installed in ${top}/bin`;
  const settings = project.read(".runizer/settings.yaml");
  project.write(
    ".runizer/settings.yaml",
    settings.replace("node --test", `node --import ${top}/none.js --test`),
  );
  project.write("none.js", "");
  project.write("notes.txt", quote);
  project.commit();
  const own = needs({ statements: [{ ...N, sources: [{ resource: "repo:notes.txt", quote }] }, E, K] });
  project.agentsAnswer({ result: own }, ...ALL_WELL.slice(1));
  assert.match(project.runizer("start", "--run", `as in ${top}`).stdout, /Done\./);
  const [created, ...others] = project.journal();
  assert.ok(created?.["need"] === "as in .");
  assert.ok(!JSON.stringify(others).includes(top));
  assert.match(JSON.stringify(others), /installed in \.\/bin/);
});

test("FM-51 CG-15 a result too long for the journal is asked once more", (t) => {
  const project = new Project(t);
  const long = needs({
    fields: { ...NEEDS.fields, files: ["src/total.js"], advice_kept: ["x".repeat(600_000)] },
  });
  project.agentsAnswer({ result: long }, ...ALL_WELL);
  assert.match(project.runizer("start", "--run", "x").stdout, /Done\./);
  assert.match(project.launches()[1]?.brief ?? "", /too long: \d+ bytes, 523264 at most/);
});
