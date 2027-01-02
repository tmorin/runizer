// What a run in the full form asks between its needs and its verification.
import type { PlanActivity } from "../domain/index.ts";
import { OTHER, result, SOURCES } from "./example.ts";
import { DID, EXAMPLE_OF_WORK, REACH } from "./forms.ts";
import { reviewRules } from "./wave-forms.ts";

const separator = {
  ...{ type: "D", id: "D2", text: "`toLine(invoice)` returns a line without its end", from: ["K1"] },
  ...{ principle: 5, set_aside: ["to write the end in it"], confirmed: false },
};
const did = {
  did: "`toLine` writes the columns; a value that holds a comma is put between quotes",
  files_added: [{ file: "src/columns.js", reason: "the list was inside the page, and is now used twice" }],
};

const finding = (on: string, place: string, text: string) =>
  result(
    [{ type: "F", id: "F1", text, from: [], place, severity: "serious", status: "open", on }],
    {},
    "rework",
  );

export const PLAN_EXAMPLES: Record<PlanActivity, ReturnType<typeof result>> = {
  "test-command": result([], {
    suites: [
      {
        run: "npx vitest run --reporter=junit --outputFile=out/junit.xml",
        in: "web",
        one: "npx vitest run -t {test} --reporter=junit --outputFile=out/junit.xml",
        report: "out/junit.xml",
      },
    ],
    from: "the job `page` of the automatic build runs `npm test` in `web`",
    prepare: { run: "npm ci --offline", in: "web" },
    left_out: [{ suite: "the tests in a browser, `npm run e2e`", why: "no browser here" }],
    tried: ["all: 214 passed in 12 s", "one, `keeps the order`: 1 passed"],
  }),
  "review-test-command": finding(
    "test-command",
    "suites, 1",
    "The suite of `api` is run by the automatic build, and is neither here nor left out: a red test there would not be seen. Right when it is one of the suites, or left out with a true reason",
  ),
  design: result([separator], {
    approach:
      "`src/export.js` (new) turns an invoice into a line; the page calls it for each one. When a page does not come, the file stops, and the user sees the message of `showError`",
    answers: [
      { check: "K1", how: "the titles are written before the first invoice is asked" },
      { check: "K2", how: "a section of the help, beside the one on the list" },
    ],
    rejected: [{ way: "a library for CSV", why: "seven columns, one rule for the quotes" }],
    architecture_document: null,
  }),
  planning: result(
    [
      {
        ...{ type: "T", id: "T1", from: ["K1", "D2"], check: ["K1"], after: [], work: "other" },
        text: "Write `toLine`, that turns an invoice into a line, and the titles of the file, with their tests",
        files: ["src/export.js", "test/export.test.js"],
      },
      {
        ...{ type: "T", id: "T2", from: ["K2"], check: ["K2"], after: ["T1"], work: "mechanical" },
        text: "Say in the help how to export, and what the file holds",
        files: ["docs/help.md"],
      },
    ],
    {
      subject: "feat(export): give the invoices as CSV",
      protected_tests: ["test/list.test.js › stays sorted"],
      partial: ["test/list.test.js › stays sorted"],
      effect: "known",
    },
  ),
  "review-plan": finding(
    "design",
    "design, K1",
    "Nothing says what the user gets when a page does not come: half a file would pass for whole. Right when the design says it, and a check sees it",
  ),
  task: result(
    [
      { ...EXAMPLE_OF_WORK.statements[0], id: "E3" },
      { ...separator, id: "D3", from: ["E3", "K1"] },
    ],
    did,
  ),
  "read-task": finding(
    "K1",
    "src/export.js:12",
    "A quote inside a name is not doubled: the columns shift. Right when this name comes out whole",
  ),
  diagnosis: result([], {
    direction: "retry",
    shown_by:
      "both tries of T2 stay above 20 s for one reason, in `src/export.js:31`: 200 requests, one after the other. The design asks for them so: no correction of the code can change it",
    learnt: "pages of 50 lines are too small; the writing of the file is right, and may be kept",
    goes_on_at: "design",
    different: "ask for pages of 1 000 lines, which the service allows (`src/api/list.js:12`). Not confirmed",
    settled: [{ finding: "F2", how: "upheld", why: "the time is the one that the finding says" }],
    check_wrong: null,
    run_at_fault: null,
    question: null,
  }),
};

export const PLAN_RULES: Record<PlanActivity, string> = {
  "test-command": `- **Statements allowed:** none.
- **\`suites\`:** each with \`run\`, all its tests; \`in\`, the folder where both commands are run, \`.\` for the top; \`one\`, one test, with \`{test}\` out of any quote; \`report\`, its result file from \`in\`: it ends with \`.xml\`, \`*\` stands for any part of a name, and git ignores it.
- **\`prepare\`:** the command that makes a new copy of the project ready for its tests, \`run\`, and its folder, \`in\`; \`null\` if they run at once in what git gives.
- **\`from\`:** where they were found. **\`left_out\`:** each \`suite\` that is not run, and \`why\`; an empty list if there is none. **\`tried\`:** what you ran, and what the result files said.
- **Hand back** if the project has no test, or if none can be named without adding something to it: say in \`reason\` what a human would add.`,
  "review-test-command": reviewRules(", or `test-command`"),
  design: `- **Statements allowed:** \`D\`, the choices, contracts included, and \`E\`, the facts they rest on.
${SOURCES}
- **\`approach\`:** one text, with only the parts that the change touches.
- **\`answers\`:** each check of the needs, once, and \`how\` this approach makes it true.
- **\`rejected\`:** each other \`way\`, and \`why\` not; an empty list if there was none.
- **\`architecture_document\`:** the document of the project that says how it is built, by its path alone, if this change makes it false or incomplete; \`null\` otherwise.
- **\`items_false\`:** the items of knowledge that this change makes false, by their names in the index; may be left out.
- **\`fields\`:** also ${OTHER}.
- **A choice that needs a measure** rests on an \`E\`, that holds the command and its figures. What could not be measured, the choice says.
- **What cannot be undone** and that the checks need is said in \`approach\`: what, on which target, and why no way that can be undone does the same. The script does it, after all the code, if the human says yes.
- **Hand back** if no way answers the checks, or if a requirement or a check is wrong.`,
  planning: `- **Statements allowed:** \`T\` and \`I\`. The tasks are done in this order, one after the other, each by an agent that sees the needs, the design and its own task.
- **\`text\`:** what the task changes, whole. **\`from\`:** the checks, requirements and choices that ask for it.
- **\`check\`:** the names of the checks that are true when this task ends: the script looks for their tests at once, so a check goes with the last task that it needs. A task that makes none true, as a preparation does, has its own way to be seen: \`{"test": "<file> › <name>"}\` or \`{"read": "<file>", "why": "<why no test can say it>"}\`.
- **\`after\`:** the tasks listed before that it needs. **\`files\`:** all that it may touch, tests and documents included; never \`docs/knowledge/\` nor a file that sets up an agent: settings, agents, skills. The file of instructions that the project keeps for its agents, at its top or in a folder, is a document: a task corrects what the change makes false or missing there. The architecture document that the design names is in one of them.
- **\`items\`:** the items of knowledge that the task needs, by their names in the index; may be left out.
- **\`work\`:** \`mechanical\`, \`hard\`, \`sensitive\` or \`other\`. Another agent reads a sensitive one as soon as it is done; the others are read together at the end.
- **\`I\`,** what cannot be undone, if the work needs it: \`type\`, \`id\` (I1), \`text\` (what it does), \`from\` (the checks that only it makes true), \`command\` (the exact line), \`in\` (its folder), \`target\` (on what), \`other_way\` (why no way that can be undone would do; the question offers yes or to give up, so nothing else to ask for). \`text\`, \`command\`, \`in\` and \`target\` are one line each. No agent runs it: the script does, once, if the human says yes to this exact line, when all the tasks are verified. It has no terminal, so it asks nothing, and it ends with 0 only if all is done. Each check in its \`from\` is a command that only looks, and no task has it in \`check\`. A secret is named by its variable, never written. Nothing of this run comes after it; a run that is only this has no task.
- **\`subject\`:** the first line of the commit, in the form and the language of the last commits of the project (\`git log\`).
${REACH}
- **\`protected_tests\`:** what must not be weakened; an empty list if nothing is at risk. **\`fields\`:** also ${OTHER}.
- **Hand back** if the design cannot be cut into tasks that are each seen true, or if code can only be written after what cannot be undone.`,
  "review-plan": reviewRules(
    ", or its phase (`needs`, `design`, `planning`) when something is missing there: that phase is done again, and those after it. A serious finding always has it",
  ),
  task: `- **Statements allowed:** \`D\`, the choices that you made and that the design does not hold, and \`E\`, the facts they rest on. The change itself is in the files.
- **\`subject\`:** only when the direction says that the project refused the first line of the commit: the one that it takes. Left out otherwise.
- **\`partial\`, \`effect\`:** only when a reader refused what was said of the tests that the change can break: the whole list, \`<file> › <name>\`, and \`known\`, \`wide\` or \`unknown\`. Left out otherwise.
${DID}
- **Hand back** if the task cannot be done as planned. Say what you saw.`,
  "read-task": reviewRules(""),
  diagnosis: `- **Statements allowed:** none. A key that your direction does not use is \`null\`.
- **\`direction\`:** \`retry\`, \`replan\` or \`ask\`. **\`shown_by\`:** what shows that it is the right one, with the places that you read.
- **\`learnt\`:** for someone who will not read the rounds: what must not be tried again, what can be kept.
- **\`goes_on_at\`:** for \`retry\`, one of the places given below. Before \`code\`, the files are put back as at the start, and the work is kept aside as advice; at \`code\`, they stay as they are; at \`verification\`, the same work is read again: only when you close every finding.
- **\`different\`:** for \`retry\`, what will be different this time.
- **\`settled\`:** each serious finding still open, once: \`finding\`, its name; \`how\`, \`upheld\` or \`closed\`; \`why\`. An empty list if there is none.
- **\`check_wrong\`:** for \`replan\`: \`check\`, its name; \`what\` is wrong in it; \`right\`, what it must say. The needs are written again with it, and another agent compares both: one made weaker is refused. Once for a run. The test of a criterion of the wave is not yours to change: if it is the test that is wrong, \`ask\`.
- **\`run_at_fault\`:** for \`replan\` too, instead of \`check_wrong\`, and only where the finished runs are given to you: one entry for each defect, \`{"run": "r01", "breaks": ["<test>"], "defect": "<what is wrong, and where>"}\`. \`breaks\`: the tests that are red because of it, named as you received them; each one that a copy showed red before this run is in an entry. Another agent judges it, then a run is added that repairs it.
- **\`question\`:** for \`ask\`: \`ask\`, one sentence; \`options\`, one to three, each with \`option\`, what \`follows\`, and \`goes_on_at\`, one of the places given below; \`advice\`, the one that you would take, and why. "Give up" is always offered by the script: do not write it. What no agent may do, the human can do: then one option is "done".`,
};
