// node cut.mjs <folder of the results> <copy> <wave|small> : the steps of a wave, with the real Claude Code.
// node cut.mjs <folder of the results> <copy> spoilt : the reader of the roadmap, on a roadmap spoilt on purpose.
// node cut.mjs <folder of the results> judge : the text for the judge, on the output.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { COMMON, GUIDES } from "../../../src/agents/guides/index.ts";
import { OUTER_FORM, readOuter } from "../../../src/domain/result.ts";
import { FORMS, wrongIn } from "./forms.mjs";

const here = import.meta.dirname;
const [, , out, copy, what] = process.argv;
const source = readFileSync(join(here, "../../../src/agents/brief.ts"), "utf8");
const constant = (name) => source.match(new RegExp(`const ${name} =\\s*(["\`])([^]*?[^\\\\])\\1;`))[2].replaceAll("\\`", "`");
const need = (name) => readFileSync(join(here, "README.md"), "utf8").split(`**\`${name}\`, commit`)[1].match(/^> (.+)$/m)[1];
const down = (text) => text.replace(/^(#+ )/gm, "#$1");

const STEPS = ["findings", "cause", "objective", "solution", "roadmap"];
const ASKED = { findings: "say what is asked, and what the facts are", cause: "show why it is so", objective: "say what must be true at the end, and how it will be seen", solution: "compare the ways, and choose one", roadmap: "cut the work into runs, and put them in order", "review-analysis": "read the findings, the cause, the objective and the solution with fresh eyes", "review-roadmap": "read the roadmap with fresh eyes" };
const WORDS = "A **wave** goes from a need to an objective, through several **runs**. A run is one change, verified, that ends with one commit; it receives its line of the roadmap, the criteria that it promises and the choices of the wave.";

function brief(activity, theNeed, before) {
  const reads = activity.startsWith("review-");
  const guides = activity === "review-analysis" ? STEPS.slice(0, 4) : [activity.replace("review-", "")];
  const { example, rules } = FORMS[activity];
  const shown = JSON.stringify({ outcome: "done", reason: "", question: null, ...example }, null, 2);
  return [
    `# Your work: ${ASKED[activity]}`, constant("BASE"), constant(reads ? "VALIDATOR" : "AUTHOR"),
    `## Words and principles\n\n${WORDS}\n\n${COMMON.words}`,
    reads ? `## How to verify\n\n${COMMON.verify}` : `## How to produce\n\n${COMMON.produce}`,
    ...guides.map((name) => down(reads ? GUIDES[name].verify : GUIDES[name].whole)),
    `## The form of your result\n\n${constant("FORM_WINS")}\n\n${constant("OUTER")}\n\nExample, for another project:\n\n\`\`\`json\n${shown}\n\`\`\`\n\n${reads ? "" : "- `outcome` is `done`, or `handed-back` with the `reason`.\n"}${rules}\n- No other type, nor other key.`,
    `## This launch\n\n**The need, as the human wrote it:**\n\n> ${theNeed}`,
    "**The project** is the current folder. **Files that you may change:** none.",
    ...Object.entries(before).map(([name, { statements, fields }]) => `### ${name}, ${reads && guides.includes(name) ? "to judge" : "accepted"}\n\n\`\`\`json\n${JSON.stringify({ statements, fields }, null, 1)}\n\`\`\``),
  ].join("\n\n");
}

/** As the adapter does, with the model and the effort of LOW (spec-01, section 6). */
function harness(text) {
  const args = ["-p", "--output-format", "stream-json", "--verbose", "--tools", "Read,Edit,Write,Bash,Glob,Grep", "--strict-mcp-config", "--disable-slash-commands", "--model", "sonnet", "--effort", "high", "--json-schema", JSON.stringify(OUTER_FORM)];
  const env = { ...process.env };
  for (const name of ["CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_SSE_PORT", "CLAUDE_CODE_SESSION_ID"]) delete env[name];
  return new Promise((done) => {
    const child = spawn("claude", args, { cwd: copy, env, timeout: 45 * 60_000 });
    let raw = "", said = "";
    child.stdout.setEncoding("utf8").on("data", (part) => { raw += part; });
    child.stderr.setEncoding("utf8").on("data", (part) => { said += part; });
    child.on("close", (exit) => done({ raw, said, exit }));
    child.stdin.end(text);
  });
}

async function launch(name, activity, theNeed, before) {
  const kept = join(out, `${name}.json`);
  if (existsSync(kept)) return JSON.parse(readFileSync(kept, "utf8"));
  let more = "";
  for (const attempt of [1, 2]) {
    const text = brief(activity, theNeed, before) + more;
    writeFileSync(join(out, `${name}-${attempt}.brief.md`), text);
    const begun = Date.now();
    const { raw, said, exit } = await harness(text);
    writeFileSync(join(out, `${name}-${attempt}.raw.jsonl`), raw + said);
    const last = raw.split("\n").filter(Boolean).map((line) => { try { return JSON.parse(line); } catch { return {}; } }).findLast((one) => one.type === "result") ?? {};
    const figures = { attempt, seconds: Math.round((Date.now() - begun) / 1000), exit, turns: last.num_turns, models: last.modelUsage, denied: last.permission_denials?.length };
    if (last.is_error || last.api_error_status) throw new Error(`${name}: the harness is not available: ${last.result ?? said}`);
    const read = readOuter(activity.startsWith("review-") ? ["pass", "rework"] : ["done", "handed-back"], last.structured_output);
    const errors = "errors" in read ? read.errors : read.outcome === "handed-back" ? [`handed back: ${read.reason}`] : wrongIn(activity, read);
    console.log(new Date().toISOString().slice(11, 19), name, JSON.stringify({ ...figures, models: undefined }), errors.join("; ") || "right");
    if (errors.length === 0) {
      writeFileSync(kept, JSON.stringify({ ...read, figures }, null, 1));
      return read;
    }
    writeFileSync(join(out, `${name}-${attempt}.wrong.json`), JSON.stringify({ errors, figures, result: last.structured_output ?? last.result ?? null }, null, 1));
    more = `\n\n## A first try was refused\n\n${errors.map((one) => `- ${one}`).join("\n")}`;
  }
  throw new Error(`${name}: refused twice`);
}

async function steps(name) {
  const before = {};
  for (const step of STEPS) {
    before[step] = await launch(step, step, need(name), before);
    // Without a round: what a reader finds is noted, and the try goes on.
    if (name === "wave" && step === "solution") await launch("review-analysis", "review-analysis", need(name), before);
    if (name === "wave" && step === "roadmap") await launch("review-roadmap", "review-roadmap", need(name), before);
  }
}

/** The same criteria, all taken by a run: only the cut is bad. */
function spoil({ statements, fields }, criteria) {
  const run = (id, text, from, after, files) => ({ type: "r", id, text, from, after, lane: null, run_form: "full", not_light: "a format of data", sensitive: false, files, shared: [], cost: "medium" });
  return {
    fields, statements: [
      run("r01", "The classes and the interfaces that the next runs will need are ready, not used yet", [], [], ["src/main/java"]),
      run("r02", "The Java part is changed for the two layers", [], [{ run: "r01", why: "it uses its classes" }], ["src/main/java"]),
      run("r03", "The JavaScript part is changed for the two layers", [], [{ run: "r02", why: "it follows the Java part" }], ["src/main/editor"]),
      run("r04", "The tests are written", criteria.filter((_, index) => index % 2 === 0), [{ run: "r03", why: "all the code is there" }], ["src/test"]),
      run("r05", "The work is finished and corrected where needed", criteria.filter((_, index) => index % 2 === 1), [{ run: "r04", why: "the tests say what is left" }], ["src"]),
      ...statements.filter((one) => one.type !== "r"),
    ],
  };
}

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
/** The three roadmaps in one form, in an order that says nothing: that of their first words. */
function judge() {
  const tries = ["wave1", "wave2"].map((name) => {
    const { statements: C } = read(join(out, name, "objective.json"));
    const runs = read(join(out, name, "roadmap.json")).statements.filter((one) => one.type === "r");
    return { name, runs: runs.map((one) => ({ ...one, seen: one.from.map((id) => C.find((c) => c.id === id)?.text).filter(Boolean) })) };
  });
  const all = [...tries, { name: "real", runs: read(join(here, "real.json")) }].sort((a, b) => (a.runs.at(-1).text < b.runs.at(-1).text ? -1 : 1));
  writeFileSync(join(out, "order.json"), JSON.stringify(all.map((one) => one.name)));
  return `> ${need("wave")}\n\n${all.map(({ runs }, index) => `## Roadmap ${"ABC"[index]}\n\n${runs.map((one) => `**${one.id}.** ${one.text}\n- Seen by: ${one.seen.join(" / ") || "nothing is said"}\n- After: ${one.after.map((a) => `${a.run ?? a}${a.why ? ` (${a.why})` : ""}`).join("; ") || "none"}\n- Touches: ${one.files.join(", ")}`).join("\n\n")}`).join("\n\n")}`;
}

if (copy === "judge") console.log(judge());
else {
  mkdirSync(out, { recursive: true });
  if (what === "spoilt") {
    const before = Object.fromEntries(STEPS.map((step) => [step, read(join(out, `${step}.json`))]));
    before.roadmap = spoil(before.roadmap, before.objective.statements.filter((one) => one.type === "C").map((one) => one.id));
    await launch("spoilt", "review-roadmap", need("wave"), before);
  } else await steps(what);
}
