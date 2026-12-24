// What each step of a wave returns, and each reader, shown by an example that the script itself accepts (a test
// checks it).
import type { WaveActivity } from "../domain/index.ts";

const result = (statements: object[], fields: object, outcome = "done") => ({
  ...{ outcome, reason: "", statements, fields, question: null },
});
const other_needs = [{ title: "Wrong total", text: "The total is wrong when a line has no price" }];
const choice = {
  ...{ type: "D", id: "D1", text: "The button follows the rules of access for all", from: ["N1"] },
  ...{ principle: 2, set_aside: ["a link in the menu"], confirmed: false },
};

const REVIEW = result(
  [
    {
      type: "F",
      id: "F1",
      text: "Nothing says what a customer without invoices gets: an empty file would be sent. Right when a criterion says it",
      from: [],
      place: "objective, C1",
      severity: "serious",
      status: "open",
      on: "C1",
    },
  ],
  {},
  "rework",
);

export const EXAMPLES: Record<WaveActivity, ReturnType<typeof result>> = {
  findings: result(
    [
      {
        type: "N",
        id: "N1",
        text: "The invoices can be taken out of the application",
        from: [],
        sources: [{ resource: "human", quote: "let users export their invoices" }],
        for_whom: "the users",
        what_for: null,
      },
      {
        type: "E",
        id: "E1",
        text: "No page exports anything today",
        from: [],
        sources: [
          { resource: "repo:src/menu.js", quote: 'const pages = ["list", "detail"]' },
          { resource: "command:grep -ri export src", in: ".", exit: 1 },
        ],
      },
    ],
    { not_observed: ["the time in production: no access"], other_needs },
  ),
  cause: result(
    [
      {
        type: "U",
        id: "U1",
        text: "The service reads every invoice, with its lines, before it answers",
        from: ["E2"],
        tried: "with 100 invoices 40 ms, with 12 000 9 s: the time follows the number of lines",
        ruled_out: ["the network: same time on the machine itself"],
      },
    ],
    {},
  ),
  objective: result(
    [
      {
        type: "C",
        id: "C1",
        text: "A user gets a file with their invoices, one line each",
        from: ["N1"],
        see: { test: "test/export.test.js › one line per invoice" },
        today: "no such test",
      },
      {
        type: "C",
        id: "C2",
        text: "The button can be reached with the keyboard",
        from: ["D1"],
        see: { read: "src/pages/invoices.html", why: "no test here opens a page" },
        today: "no button",
      },
      { type: "X", id: "X1", text: "The PDF", from: ["N3"], why: "another need, put aside" },
      choice,
    ],
    {
      subjects: [
        { subject: "speed", answer: "not-concerned", by: "ten invoices at most" },
        { subject: "security and private data", answer: "covered", by: "src/access.js: each sees their own" },
        { subject: "reliability", answer: "not-concerned", by: "the export can be done again" },
        { subject: "access for all", answer: "concerned", by: "C2" },
        { subject: "maintenance", answer: "not-concerned", by: "no new dependency" },
        { subject: "compatibility", answer: "not-concerned", by: "nothing reads this file today" },
      ],
      other_needs: [{ title: "PDF", text: "A PDF would be welcome" }],
    },
  ),
  solution: result(
    [
      {
        ...{ type: "O", id: "O1", text: "Do nothing. Leaves C1 false", from: ["U1"] },
        ...{ cost: "none", risk: "none", cannot_undo: "nothing" },
      },
      {
        ...{ type: "O", id: "O2", text: "Read by pages, and write the file as it comes", from: ["U1"] },
        ...{ cost: "2 runs: src/api, src/pages", risk: "the order of the pages", cannot_undo: "nothing" },
      },
      {
        ...choice,
        id: "D2",
        text: "O2: it removes the cause, and the page of customers already reads this way",
        from: ["O2", "C1"],
        set_aside: [],
      },
    ],
    { chosen: "O2" },
  ),
  roadmap: result(
    [
      {
        ...{
          type: "r",
          id: "r01",
          text: "The page of invoices loads page by page, still sorted",
          from: ["C4"],
        },
        ...{ after: [], run_form: "light", not_light: "", sensitive: false },
        ...{ files: ["src/api/list.js", "src/pages/invoices.js"], cost: "small" },
      },
      {
        ...{ type: "r", id: "r02", text: "A user gets the file from the page", from: ["C1", "C2"] },
        ...{ after: [{ run: "r01", why: "it reads the pages" }], run_form: "full" },
        ...{ not_light: "a format of data", sensitive: false },
        ...{ files: ["src/pages/invoices.*", "src/export.js"], cost: "medium" },
      },
    ],
    { estimated_from: "the change that added the page of customers" },
  ),
  "review-analysis": REVIEW,
  "review-roadmap": REVIEW,
};

const NEW_FACTS = "A new fact is an `E`, with its `sources`, numbered after the last one";
const OTHER =
  "`other_needs`, what you met on the way and that is not this need: a list of `title` and `text`; it may be left out";
const reviewRules = (
  on: string,
) => `- **Statements allowed:** \`F\`, your findings, \`serious\` or \`noted\`; none if you found nothing. The text says when it would be right.
- **\`on\`** names the statement concerned${on}.
- **\`status\`:** \`open\` for a finding that stands, \`closed\` for one of the reading before that is corrected. A serious one is closed, or stays serious: what is left of it and is minor is a new finding.
- **\`harmless\`:** the commands of the work that you judged so; it may be left out.
- **\`pass\`** allows no serious finding open, and \`rework\` needs one.`;

const RULES: Record<WaveActivity, string> = {
  findings: `- **Statements allowed:** \`N\` and \`E\`.
- **\`sources\`:** \`resource\` is \`human\`, \`repo:\` and a path, or \`command:\` and the command; \`quote\` holds the exact words, in one piece and without "...": the script looks for them, and refuses those that it does not find. An \`N\` has one source at least that is \`human\` or a file.
- **\`for_whom\`, \`what_for\`:** \`null\` when neither the need nor the project says it.
- **\`fields\`:** \`not_observed\`, a list of texts, empty if there is none; ${OTHER}. The test command is known: do not return it.
- **Hand back** only if the need is already met, contradicts the facts, or asks only for what no agent may change.`,
  cause: `- **Statements allowed:** \`U\` and \`E\`. ${NEW_FACTS}.
- **\`tried\`:** how you tried to prove it wrong. For a gain, the cause is what prevents it today.
- **\`fields\`:** ${OTHER}.
- **Hand back** only if no cause can be shown.`,
  objective: `- **Statements allowed:** \`C\`, \`X\` and \`D\`.
- **\`see\`** is a named test, \`{"test": "<file> › <name>"}\`, that exists or that the work will write, or a reading, \`{"read": "<file>", "why": "<why no test can say it>"}\`. A command is not possible. The name is made of letters, figures, spaces and \`_ . , : / + = @ % -\` only, without apostrophe nor quote: the script gives it to the test command, and looks for it whole in the report.
- **\`subjects\`:** the six of the example, each once. \`by\`: the criterion, the place that covers it, or the reason.
- **One objective.** If there are several, keep the first: the others are exclusions, and go in \`other_needs\` too.
- **\`fields\`:** also ${OTHER}.
- **Hand back** only if nothing can observe the result, if everything is already true, or if two sentences of the need cannot both be true.`,
  solution: `- **Statements allowed:** \`O\`, two at least, "do nothing" included, and \`D\`, numbered after the last one.
- **\`chosen\`:** the name of the option. One \`D\` says why.
- **\`fields\`:** also ${OTHER}.
- **A technical analysis** cannot be asked yet: choose by the principles, and say in the \`D\` what was not measured.
- **Hand back** only if the choice belongs to the human, and a wrong guess would be costly.`,
  roadmap: `- **Statements allowed:** \`r\`.
- **One \`r\` for each run,** \`r01\`, \`r02\`…, in the order of the work: they are done one after the other. \`text\` is the result expected, seen from outside: with its criteria and the choices, it is all that the run will know of this roadmap. \`from\` holds the criteria that it makes true, and nothing else; \`after\` names only runs listed before. Every criterion is in one run at least. A run without a criterion says in \`text\` what it is for.
- **\`run_form\`:** \`light\` only if every condition said above holds; otherwise \`full\`, and \`not_light\` says which one fails; it is empty for a light run. \`cost\`: \`small\`, \`medium\` or \`large\`.
- **\`files\`:** the files or parts probably touched.
- **\`fields\`:** \`estimated_from\`, how the costs were estimated; ${OTHER}.
- **Hand back** only if the objective cannot be reached by runs, or needs an action that cannot be undone. Never leave such an action out: say which one, on what, and why there is no other way.`,
  "review-analysis": reviewRules(
    ", or its step (`findings`, `cause`, `objective`, `solution`) when something is missing there: that step is done again, and those after it. A serious finding always has it",
  ),
  "review-roadmap": reviewRules(""),
};

export const formOf = (activity: WaveActivity): string => {
  const outcomes = activity.startsWith("review-") ? "`pass` or `rework`" : "`done` or `handed-back`";
  const example = JSON.stringify(EXAMPLES[activity], null, 1);
  return `\`outcome\` is ${outcomes}. Example, for another project:\n\n\`\`\`json\n${example}\n\`\`\`\n\n${RULES[activity]}`;
};
