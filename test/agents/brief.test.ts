import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EXAMPLE_OF_NEEDS,
  EXAMPLE_OF_VERIFICATION,
  EXAMPLE_OF_WORK,
  EXAMPLE_WITHIN,
} from "../../src/agents/forms.ts";
import { GUIDES } from "../../src/agents/guides/index.ts";
import { briefOf, type Job, needsText, retrospectText } from "../../src/agents/index.ts";
import { PLAN_EXAMPLES } from "../../src/agents/plan-forms.ts";
import { EXAMPLES } from "../../src/agents/wave-forms.ts";
import { judge, type Returned, type WaveActivity } from "../../src/domain/index.ts";
import { part, plain } from "../tools/guides.ts";
import { NOWHERE, needsWithin } from "../tools/results.ts";

const STEPS = ["findings", "cause", "objective", "solution", "roadmap"] as const;
const REVIEWS = ["review-analysis", "review-roadmap", "review-request"] as const;
const PLAN = ["design", "planning", "review-plan", "task", "read-task"] as const;
const ALL = ["needs", "light-work", "verification", ...PLAN, ...STEPS, ...REVIEWS] as const;

/** What the examples quote. */
const ANYWHERE = {
  ...NOWHERE,
  need: "let users export their invoices",
  textOf: () => 'const pages = ["list", "detail"]; titles[user.language]',
};

const ALLOWED = { command: 'make "b"', in: "db", target: "the store b" };
const job = (activity: Job["activity"], within = false): Job => ({
  ...{ activity, within, known: null },
  need: "The total is wrong\nsince Monday",
  settings: {
    harness: null,
    profile: "LOW",
    instruction: "Write in French",
    actions: { allow: [ALLOWED], never: [{ target: "the live store" }] },
    test: [{ run: "npm test", in: ".", one: "npm test -- {test}", report: "j.xml" }],
    commit_trailer: null,
    cost: null,
    models: {},
  },
  from: "`main`",
  inputs: [{ title: "An input", text: "its text" }],
});

test("AG-01 AG-04 GD-01 the brief of an author: four layers in order, and all that it receives", () => {
  const brief = briefOf(job("needs"));
  const places = [
    "The rules of every launch",
    "Your role: author",
    "How to produce",
    "Needs of a run",
    "The form of your result",
    "This launch",
  ].map((title) => brief.indexOf(title));
  assert.ok(
    places.every((place, index) => place > (places[index - 1] ?? -1)),
    `${places}`,
  );
  for (const said of [
    "> The total is wrong\n> since Monday",
    "npm test -- {test}",
    "> Write in French",
    'The human forbids this, and the same thing under any other name:** all that cannot be undone on "the live store"',
    "### An input\n\nits text",
    "Usual defects",
  ])
    assert.ok(brief.includes(said), said);
});

test("AG-04 CG-6G what the human allows is given word for word to those who plan what cannot be undone or read it, and to no other", () => {
  const those = ["roadmap", "review-roadmap", "design", "planning", "review-plan"];
  for (const activity of ALL)
    assert.equal(
      briefOf(job(activity)).includes(`- ${JSON.stringify(ALLOWED)}`),
      those.includes(activity),
      activity,
    );
});

test("GD-01 a validator receives neither the template nor the way to produce, but guide 11 whole", () => {
  const brief = briefOf(job("verification"));
  assert.ok(!brief.includes("Usual size") && !brief.includes("Test first"));
  assert.match(brief, /Your role: validator/);
  assert.match(brief, /Checks by reading/);
  assert.match(brief, /Would each check say no to a bad work\?/);
});

test("CG-19 GD-02 PR-16 a brief forbids going around a refusal; no id of a requirement, no harness, no link", () => {
  for (const activity of ALL) {
    const brief = briefOf(job(activity));
    assert.match(
      brief,
      /never reach its effect in another way\. Say in your result what is missing/,
      activity,
    );
    assert.doesNotMatch(brief, /\b[A-Z]{2}-[0-9][0-9A-Z]\b|spec-0|\]\(/, activity);
    assert.doesNotMatch(brief, /claude|anthropic|opencode|sonnet|opus/i, activity);
  }
});

test("RN-90 AG-20 the brief of the light work: its guide, its form, and the files that it may change", () => {
  const brief = briefOf(job("light-work"));
  const own = "Do not run them all: the script does";
  for (const said of ["Your role: author", "Test first", '"files_added"', "those named by the needs", own])
    assert.ok(brief.includes(said), said);
  assert.match(briefOf(job("task")), /Test first[\s\S]*those named by your task/);
  assert.ok(briefOf(job("task")).includes(own));
  for (const other of ALL.filter((one) => one !== "light-work" && one !== "task")) {
    assert.match(briefOf(job(other)), /Files that you may change:\*\* none/);
    assert.ok(!briefOf(job(other)).includes(own), other);
  }
});

test("WV-42 GD-01 a run of a wave: neither the facts, nor the cause, nor what is around are looked for again", () => {
  for (const activity of ["needs", "review-plan", "verification"] as const) {
    const [alone, within] = [briefOf(job(activity)), briefOf(job(activity, true))];
    for (const title of ["## Findings", "## Cause", "## Around the change"]) {
      assert.ok(alone.includes(title), `${activity}: ${title}`);
      assert.ok(!within.includes(title), `${activity}: ${title}`);
    }
    assert.match(within, /A \*\*wave\*\* goes from a need/);
  }
  const brief = briefOf(job("needs", true));
  assert.ok(brief.includes(JSON.stringify(EXAMPLE_WITHIN, null, 1)));
  assert.doesNotMatch(brief.split("## The form of your result")[1] ?? "", /around/);
  const asked = needsWithin(EXAMPLE_WITHIN, "r02", EXAMPLES);
  assert.ok("returned" in asked, JSON.stringify(asked));
});

test("FM-40 each type of statement that an agent may return is shown in the example of its form", () => {
  const types = (example: { statements: { type: string }[] }) =>
    new Set(example.statements.map((one) => one.type));
  assert.deepEqual([...types(EXAMPLE_OF_NEEDS)].sort(), ["D", "E", "FR", "K", "N", "NFR", "U", "X"]);
  assert.deepEqual([...types(EXAMPLE_OF_WORK)].sort(), ["D", "E"]);
  assert.deepEqual([...types(EXAMPLE_OF_VERIFICATION)], ["F"]);
});

test("FM-40 what a guide asks to return in a field, the form names it too", () => {
  for (const activity of ALL) {
    const [guide = "", form = ""] = briefOf(job(activity)).split("## The form of your result");
    assert.notEqual(form, "", activity);
    assert.match(form, /The form wins over the guide/);
    for (const [, name = ""] of guide.matchAll(/\bin `([a-z_]+)`/g))
      assert.ok(form.includes(name), `${activity}: ${name}`);
  }
});

test("FM-40 the example of each form is in its brief, and the script accepts it", () => {
  let before: Returned = {};
  for (const [activity, example] of [
    ["needs", EXAMPLE_OF_NEEDS],
    ...PLAN.map((one) => [one, PLAN_EXAMPLES[one]] as const),
    ["light-work", EXAMPLE_OF_WORK],
    ["verification", EXAMPLE_OF_VERIFICATION],
  ] as const) {
    assert.ok(briefOf(job(activity)).includes(JSON.stringify(example, null, 1)), activity);
    // A light run has neither design nor tasks.
    const { needs: asked } = before;
    const known = activity === "light-work" && asked ? { needs: asked } : before;
    const judged = judge(activity, example, known, ANYWHERE);
    assert.ok("returned" in judged, JSON.stringify(judged));
    before = { ...before, ...judged.returned };
  }
  const { needs, work } = before;
  assert.ok(needs && work);
  const text = needsText(needs, { K1: "not-yet" }, { full: false, frozen: true });
  for (const said of [
    '"id":"N1"',
    '"id":"FR1"',
    '"id":"X1"',
    "Today: not yet",
    "`docs/help.md`",
    '"by":["NFR1"]',
  ])
    assert.ok(text.includes(said), said);
});

test("CG-12 the brief of a step of a wave holds its guide whole, its form and its example, and nothing of a run", () => {
  for (const activity of STEPS) {
    const brief = briefOf(job(activity));
    for (const said of ["Your role: author", "Usual size", "A **wave** goes from a need", "known to work"])
      assert.ok(brief.includes(said), `${activity}: ${said}`);
    assert.ok(brief.includes(JSON.stringify(EXAMPLES[activity], null, 1)), activity);
  }
  assert.doesNotMatch(briefOf(job("needs")), /A \*\*wave\*\* goes/);
});

test("GD-01 RN-A2 the reader of a plan: needs, design, planning, and the facts and the cause of a run alone", () => {
  const brief = briefOf(job("review-plan"));
  for (const title of ["Needs of a run", "Design", "Planning", "Findings", "Cause"])
    assert.match(brief, new RegExp(`^## ${title}$`, "m"));
  assert.doesNotMatch(brief + briefOf(job("read-task")), /Usual size|^#+ Produce/m);
  assert.match(briefOf(job("read-task")), /^## Task, light work$/m);
});

test("GD-01 the readers of a wave: what to verify in each step that they read, and no more", () => {
  const titles = (activity: WaveActivity) =>
    STEPS.filter((step) => briefOf(job(activity)).includes(`## ${step[0]?.toUpperCase()}${step.slice(1)}\n`));
  assert.deepEqual(titles("review-analysis"), ["findings", "cause", "objective", "solution"]);
  assert.deepEqual(titles("review-roadmap"), ["roadmap"]);
  for (const activity of REVIEWS) {
    assert.match(briefOf(job(activity)), /Your role: validator/);
    assert.doesNotMatch(briefOf(job(activity)), /Usual size|^#+ Produce/m);
  }
});

test("FM-40 each type of statement that the template of a guide shows, the form names it", () => {
  for (const step of [...STEPS, "planning"] as const) {
    const shown = part(GUIDES[step].whole, "Template").matchAll(
      /^> (?:- |\| |\*\*[^*]+\*\* )([A-Zr]+)\d+ /gm,
    );
    const types = new Set([...shown].map(([, type = ""]) => type));
    assert.ok(types.size > 0, step);
    const [, form = ""] = briefOf(job(step)).split("**Statements allowed:**");
    const [allowed = ""] = form.split("\n");
    for (const type of types) assert.ok(allowed.includes(`\`${type}\``), `${step}: ${type}`);
  }
});

test("CG-C9 who writes and who reads the needs or the objective look around the change, and no other", () => {
  const looks = ALL.filter((activity) => briefOf(job(activity)).includes("## Around the change"));
  assert.deepEqual(looks.toSorted(), [
    "needs",
    "objective",
    "review-analysis",
    "review-plan",
    "verification",
  ]);
});

test("the guides: ids and links go, the words stay", () => {
  assert.equal(
    plain("See the [task](10-task.md) once (CG-52), or more (a bit)."),
    "See the task once, or more (a bit).",
  );
  assert.equal(part("# A\n\n## One\n\nx\n\n## Two\n\ny\n", "Two"), "y");
  assert.throws(() => part("# A", "One"), /One is missing/);
});

test("CG-13 who may write a fact is told that it has its sources: without them the result is refused", () => {
  for (const activity of ALL) {
    const brief = briefOf(job(activity));
    if (/Statements allowed.*`E`/.test(brief)) assert.match(brief, /`sources`/, activity);
  }
});

test("AG-05 a text and a list that are cut say so, and where the rest is", () => {
  const said = retrospectText({
    rounds: ["x".repeat(20_100)],
    outside: Array.from({ length: 60 }, (_, at) => `file-${at}`),
    ...{ named: [], items: [], headless: [] },
    limits: { lines: 1, rules: 1, entries: 1, operations: 1 },
  });
  assert.match(said, /\[cut: 100 characters more, in the journal of the work\]/);
  assert.match(said, /and 10 more, which `git status` shows/);
});
