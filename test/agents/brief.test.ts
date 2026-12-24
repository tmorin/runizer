import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLE_OF_NEEDS, EXAMPLE_OF_VERIFICATION, EXAMPLE_OF_WORK } from "../../src/agents/forms.ts";
import { briefOf, type Job, needsText } from "../../src/agents/index.ts";
import { type Activity, judge, type Returned } from "../../src/domain/index.ts";
import { part, plain } from "../tools/guides.ts";

const job = (activity: Activity): Job => ({
  activity,
  need: "The total is wrong\nsince Monday",
  settings: {
    harness: null,
    profile: "LOW",
    instruction: "Write in French",
    test: { run: "npm test", in: ".", one: "npm test -- {test}", report: "j.xml" },
    commit_trailer: null,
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
    "### An input\n\nits text",
    "Usual defects",
  ])
    assert.ok(brief.includes(said), said);
});

test("GD-01 a validator receives neither the template nor the way to produce, but guide 11 whole", () => {
  const brief = briefOf(job("verification"));
  assert.ok(!brief.includes("Usual size") && !brief.includes("Test first"));
  assert.match(brief, /Your role: validator/);
  assert.match(brief, /Checks by reading/);
  assert.match(brief, /Would each check say no to a bad work\?/);
});

test("GD-02 PR-16 no id of a requirement, no harness, no link in a brief", () => {
  for (const activity of ["needs", "light-work", "verification"] as const) {
    const brief = briefOf(job(activity));
    assert.doesNotMatch(brief, /\b[A-Z]{2}-[0-9][0-9A-Z]\b|spec-0|\]\(/, activity);
    assert.doesNotMatch(brief, /claude|anthropic|opencode|sonnet|opus/i, activity);
  }
});

test("RN-90 AG-20 the brief of the light work: its guide, its form, and the files that it may change", () => {
  const brief = briefOf(job("light-work"));
  for (const said of ["Your role: author", "Test first", '"tests_written"', "those named by the needs"])
    assert.ok(brief.includes(said), said);
  for (const other of ["needs", "verification"] as const)
    assert.match(briefOf(job(other)), /Files that you may change:\*\* none/);
});

test("GD-01 the first call of a run alone also receives how to find the facts and the cause", () => {
  for (const title of ["Findings", "Cause", "Needs of a run"])
    assert.match(briefOf(job("needs")), new RegExp(`^## ${title}`, "m"));
});

test("FM-40 each type of statement that an agent may return is shown in the example of its form", () => {
  const types = (example: { statements: { type: string }[] }) =>
    new Set(example.statements.map((one) => one.type));
  assert.deepEqual([...types(EXAMPLE_OF_NEEDS)].sort(), ["D", "E", "FR", "K", "N", "U", "X"]);
  assert.deepEqual([...types(EXAMPLE_OF_WORK)].sort(), ["D", "E"]);
  assert.deepEqual([...types(EXAMPLE_OF_VERIFICATION)], ["F"]);
});

test("FM-40 what a guide asks to return in a field, the form names it too", () => {
  for (const activity of ["needs", "light-work", "verification"] as const) {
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
    ["light-work", EXAMPLE_OF_WORK],
    ["verification", EXAMPLE_OF_VERIFICATION],
  ] as const) {
    assert.ok(briefOf(job(activity)).includes(JSON.stringify(example, null, 1)), activity);
    const judged = judge(activity, example, before);
    assert.ok("returned" in judged, JSON.stringify(judged));
    before = { ...before, ...judged.returned };
  }
  const { needs, work } = before;
  assert.ok(needs && work);
  const text = needsText(needs, { K1: "not-yet" });
  for (const said of ['"id":"N1"', '"id":"FR1"', '"id":"X1"', "Today: not yet", "`docs/help.md`"])
    assert.ok(text.includes(said), said);
});

test("the guides: ids and links go, the words stay", () => {
  assert.equal(
    plain("See the [task](10-task.md) once (CG-52), or more (a bit)."),
    "See the task once, or more (a bit).",
  );
  assert.equal(part("# A\n\n## One\n\nx\n\n## Two\n\ny\n", "Two"), "y");
  assert.throws(() => part("# A", "One"), /One is missing/);
});
