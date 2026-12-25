// What a run in the full form asks between its needs and its verification.
import type { PlanActivity } from "../domain/index.ts";
import { OTHER, result, SOURCES } from "./example.ts";
import { DID, EXAMPLE_OF_WORK } from "./forms.ts";
import { reviewRules } from "./wave-forms.ts";

const separator = {
  ...{ type: "D", id: "D2", text: "`toLine(invoice)` returns a line without its end", from: ["K1"] },
  ...{ principle: 5, set_aside: ["to write the end in it"], confirmed: false },
};
const did = {
  did: "`toLine` writes the columns; a value that holds a comma is put between quotes",
  tests_written: ["no invoice", "a comma in a name"],
  files_added: [{ file: "src/columns.js", reason: "the list was inside the page, and is now used twice" }],
};

const finding = (on: string, place: string, text: string) =>
  result(
    [{ type: "F", id: "F1", text, from: [], place, severity: "serious", status: "open", on }],
    {},
    "rework",
  );

export const PLAN_EXAMPLES: Record<PlanActivity, ReturnType<typeof result>> = {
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
};

export const PLAN_RULES: Record<PlanActivity, string> = {
  design: `- **Statements allowed:** \`D\`, the choices, contracts included, and \`E\`, the facts they rest on, each numbered after the last one of the needs.
${SOURCES}
- **\`approach\`:** one text, with only the parts that the change touches.
- **\`answers\`:** each check of the needs, once, and \`how\` this approach makes it true.
- **\`rejected\`:** each other \`way\`, and \`why\` not; an empty list if there was none.
- **\`architecture_document\`:** the document of the project that says how it is built, by its path alone, if this change makes it false or incomplete; \`null\` otherwise.
- **\`fields\`:** also ${OTHER}. No technical analysis can be asked yet: choose by the principles, and say in the choice what was not measured.
- **Hand back** if no way answers the checks, if a requirement or a check is wrong, or if the work needs an action that cannot be undone.`,
  planning: `- **Statements allowed:** \`T\`. They are done in this order, one after the other, each by an agent that sees the needs, the design and its own task.
- **\`text\`:** what the task changes, whole. **\`from\`:** the checks, requirements and choices that ask for it.
- **\`check\`:** the names of the checks that are true when this task ends: the script looks for their tests at once, so a check goes with the last task that it needs. A task that makes none true, as a preparation does, has its own way to be seen: \`{"test": "<file> › <name>"}\` or \`{"read": "<file>", "why": "<why no test can say it>"}\`.
- **\`after\`:** the tasks listed before that it needs. **\`files\`:** all that it may touch, tests and documents included; never \`docs/knowledge/\` nor a file that sets up an agent. The architecture document that the design names is in one of them.
- **\`work\`:** \`mechanical\`, \`hard\`, \`sensitive\` or \`other\`. Another agent reads a hard or a sensitive one as soon as it is done; the others are read together at the end.
- **\`subject\`:** the first line of the commit, in the form and the language of the last commits of the project (\`git log\`).
- **\`protected_tests\`:** what must not be weakened; an empty list if nothing is at risk. **\`fields\`:** also ${OTHER}.
- **Hand back** if the work needs an action that cannot be undone, or if the design cannot be cut into tasks that are each seen true.`,
  "review-plan": reviewRules(
    ", or its phase (`needs`, `design`, `planning`) when something is missing there: that phase is done again, and those after it. A serious finding always has it",
  ),
  task: `- **Statements allowed:** \`D\`, the choices that you made and that the design does not hold, and \`E\`, the facts they rest on, each numbered after the last one that you received. The change itself is in the files.
${DID}
- **Hand back** if the task cannot be done as planned. Say what you saw.`,
  "read-task": reviewRules(""),
};
