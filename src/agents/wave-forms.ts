// What each step of a wave returns, and each reader, shown by an example that the script itself accepts (a test
// checks it).
import type { WaveActivity } from "../domain/index.ts";
import { AROUND, asForm, OTHER, result, SOURCES } from "./example.ts";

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
      { type: "X", id: "X1", text: "The PDF", from: ["N3"], why: "another need, put aside", need: "PDF" },
      choice,
      {
        type: "E",
        id: "E3",
        text: "The program of the accountant reads the pages, not a file",
        from: [],
        sources: [{ resource: "repo:docs/accounts.md", quote: "it opens each page" }],
      },
    ],
    {
      around: [
        { what: "a file with the invoices leaves the application, and each sees their own only", by: ["C1"] },
        { what: "those who use the keyboard only", by: ["C2"] },
        { what: "the accountant, who reads the invoices by a program", by: ["E3"] },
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
  observation: result([], {
    answers: [
      { check: "C2", answer: "yes", place: "src/pages/invoices.html:41: a real button, with its name" },
    ],
    to_try: ["Open the page of invoices, choose Export with the keyboard: the file has one line for each"],
  }),
  "review-observation": result(
    [
      {
        type: "F",
        id: "F1",
        text: "The button is hidden when the list is empty: C2 is not true there. Right when the answer is no",
        from: [],
        place: "src/pages/invoices.html:38",
        severity: "serious",
        status: "open",
        on: "C2",
      },
    ],
    { run_at_fault: [] },
    "rework",
  ),
  "review-request": result(
    [
      {
        type: "F",
        id: "F1",
        text: "The export never held the lines without a price: r02 did not break it. Right when a commit of r02 shows the change",
        from: [],
        place: "src/export.js:12",
        severity: "serious",
        status: "open",
      },
    ],
    {},
    "rework",
  ),
};

const NEW_FACTS = "A new fact is an `E`, with its `sources`, numbered after the last one";
export const reviewRules = (
  on: string,
) => `- **Statements allowed:** \`F\`, your findings, \`serious\` or \`noted\`; none if you found nothing. The text says when it would be right.
- **\`on\`** names the statement concerned${on}.
- **\`status\`:** \`open\` for a finding that stands, \`closed\` for one of the reading before that is corrected. A serious one is closed, or stays serious: what is left of it and is minor is a new finding.
- **\`harmless\`:** the commands that you judged so, by the name of the statement that holds it, with \`#\` and its number if it holds several (\`E1#2\`). The script runs no other, and refuses a \`pass\` that leaves a command of a check unnamed.
- **\`pass\`** allows no serious finding open, and \`rework\` needs one.`;

const RULES: Record<WaveActivity, string> = {
  findings: `- **Statements allowed:** \`N\` and \`E\`.
${SOURCES} An \`N\` has one source at least that is \`human\` or a file.
- **\`for_whom\`, \`what_for\`:** \`null\` when neither the need nor the project says it.
- **\`fields\`:** \`not_observed\`, a list of texts, empty if there is none; ${OTHER}.
- **Hand back** only if the need is already met, contradicts the facts, or asks only for what no agent may change.`,
  cause: `- **Statements allowed:** \`U\` and \`E\`. ${NEW_FACTS}.
${SOURCES}
- **\`tried\`:** how you tried to prove it wrong. For a gain, the cause is what prevents it today.
- **\`fields\`:** ${OTHER}.
- **Hand back** only if no cause can be shown.`,
  objective: `- **Statements allowed:** \`C\`, \`X\`, \`D\` and \`E\`.
- **\`see\`** is a named test, \`{"test": "<file> › <name>"}\`, that exists or that the work will write, or a reading, \`{"read": "<file>", "why": "<why no test can say it>"}\`. Or a command, \`{"command", "in", "expects": {"exit", "output"}, "harmless": true}\`, if it can be repeated and writes nothing outside the project; \`"lasts": true\` if it is too long to be run before the work. The name is made of letters, figures, spaces and \`_ . , : / = @ % -\` only, without apostrophe nor quote: the script gives it to the test command, and looks for it whole in the report.
${AROUND("the criterion")} ${NEW_FACTS}.
${SOURCES}
- **One objective.** If there are several, keep the first: the others are exclusions, and go in \`other_needs\` too: \`need\` of the exclusion is the \`title\` there.
- **\`fields\`:** also ${OTHER}.
- **Hand back** only if nothing can observe the result, if everything is already true, or if two sentences of the need cannot both be true.`,
  solution: `- **Statements allowed:** \`O\`, two at least, "do nothing" included, and \`D\`, numbered after the last one.
- **\`chosen\`:** the name of the option. One \`D\` says why.
- **\`fields\`:** also ${OTHER}.
- **A choice that needs a measure:** its \`D\` gives the command and its figures, and says what could not be measured.
- **Hand back** only if the choice belongs to the human, and a wrong guess would be costly.`,
  roadmap: `- **Statements allowed:** \`r\` and \`I\`.
- **One \`r\` for each run,** \`r01\`, \`r02\`…, in the order of the work: they are done one after the other. \`text\` is the result expected, seen from outside: with its criteria and the choices, it is all that the run will know of this roadmap. \`from\` holds the criteria that it makes true, and nothing else; \`after\` names only runs listed before. Every criterion is in one run at least. A run without a criterion says in \`text\` what it is for.
- **\`run_form\`:** \`light\` only if every condition said above holds; otherwise \`full\`, and \`not_light\` says which one fails; it is empty for a light run. \`cost\`: \`small\`, \`medium\` or \`large\`.
- **\`files\`:** the files or parts probably touched.
- **\`fields\`:** \`estimated_from\`, how the costs were estimated; ${OTHER}.
- **\`I\`,** what cannot be undone and that the objective needs, never left out: \`type\`, \`id\` (I1), \`text\` (what it does), \`from\` (its run, alone), \`command\` (the exact line), \`in\` (its folder), \`target\` (on what), \`other_way\` (why no way that can be undone would do; the question offers yes or to give up, so nothing else to ask for). \`text\`, \`command\`, \`in\` and \`target\` are one line each. The human is asked at once about this exact line, and the script runs it, never an agent: a secret is named by its variable, never written. Its run is full, and ends with it: what follows is another run.
- **Hand back** only if the objective cannot be reached by runs.`,
  "review-analysis": reviewRules(
    ", or its step (`findings`, `cause`, `objective`, `solution`) when something is missing there: that step is done again, and those after it. A serious finding always has it",
  ),
  "review-roadmap": reviewRules(""),
  observation: `- **Statements allowed:** none.
- **\`answers\`:** one for each criterion to be answered, and no other; an empty list if there is none. \`check\` is its name; \`answer\` is \`yes\`, \`no\` or \`cannot-tell\`; \`place\` says where, and what is seen there. For a \`yes\`, it starts with the path of a file of the project, its line after \`:\`.
- **\`to_try\`:** a list of texts, each one thing to try; empty only if nothing can be tried by hand.
- **Hand back** only if the project cannot be read.`,
  "review-observation": `${reviewRules(
    ": the name of a criterion, or `to_try`. A serious finding always has it. A criterion answered by the script is not yours",
  )}
- **\`run_at_fault\`:** with \`pass\`, one entry for each defect behind what is false now, \`{"run": "r02", "breaks": ["C1"], "defect": "<what is wrong, and where>"}\`; an empty list if nothing is false. \`breaks\` holds the criteria and the tests that are false because of it, named as you received them: each one is in an entry. \`run\` is the finished run that caused it, or \`null\` if none did. A defect of a finished run on which nothing false depends has an empty \`breaks\`.`,
  "review-request": reviewRules(""),
};

export const formOf = (activity: WaveActivity): string =>
  asForm(activity, EXAMPLES[activity], RULES[activity]);
