// What each activity returns, shown by an example that the script itself accepts (a test checks it).
import type { PlanActivity, RunActivity } from "../domain/index.ts";
import { AROUND, asForm, OTHER, SOURCES } from "./example.ts";

export const EXAMPLE_OF_NEEDS = {
  outcome: "done",
  reason: "",
  statements: [
    {
      type: "N",
      id: "N1",
      text: "The invoices can be taken out as CSV",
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
    {
      type: "U",
      id: "U1",
      text: "Nothing turns an invoice into a line of text",
      from: ["E1"],
      tried: "looked for every writer of files in `src`: none",
      ruled_out: ["a page that exists but is hidden: the menu lists them all"],
    },
    { type: "FR", id: "FR1", text: "With no invoice, the file holds the titles only", from: ["N1"] },
    { type: "NFR", id: "NFR1", text: "The help describes every page, as it does today", from: ["D1"] },
    {
      type: "K",
      id: "K1",
      text: "With no invoice, does the file hold the titles only?",
      from: ["FR1"],
      see: { test: "export.test.js › no invoice" },
    },
    {
      type: "K",
      id: "K2",
      text: "Does the help say how to export?",
      from: ["NFR1"],
      see: { read: "docs/help.md", why: "no test can say that a page is clear" },
    },
    {
      type: "D",
      id: "D1",
      text: "The help says how to export: it is the habit of the project",
      from: ["N1"],
      principle: 2,
      set_aside: ["to leave the help as it is"],
      confirmed: false,
    },
    { type: "X", id: "X1", text: "To choose the columns", from: ["N1"], why: "nobody asked for it" },
  ],
  fields: {
    run_form: "light",
    not_light: "",
    files: ["src/export.js", "test/export.test.js", "docs/help.md"],
    around: [
      { what: "those who read the help: it describes every page today", by: ["NFR1"] },
      { what: "programs that read the pages: nothing is exported today", by: ["E1"] },
    ],
    changed_on_purpose: [],
    other_needs: [{ title: "Wrong total", text: "The total is wrong when a line has no price" }],
  },
  question: null,
};

/** Of a run of a wave: the demands and the causes are known, the names go on after those of the wave. */
export const EXAMPLE_WITHIN = {
  ...EXAMPLE_OF_NEEDS,
  statements: [
    { type: "FR", id: "FR1", text: "With no invoice, the file holds the titles only", from: ["C1"] },
    {
      type: "K",
      id: "K1",
      text: "Does the file have one line for each invoice?",
      from: ["C1"],
      see: { test: "test/export.test.js › one line per invoice" },
    },
    {
      type: "K",
      id: "K2",
      text: "With no invoice, does the file hold the titles only?",
      from: ["FR1"],
      see: { test: "test/export.test.js › no invoice" },
    },
    {
      type: "K",
      id: "K3",
      text: "Is the button a real button, in the order of the page?",
      from: ["C2"],
      see: { read: "src/pages/invoices.html", why: "no test here opens a page" },
    },
    {
      ...{ type: "D", id: "D3", text: "The titles are those of the page", from: ["C1"], principle: 2 },
      ...{ set_aside: ["other words for the file"], confirmed: false },
    },
    { type: "X", id: "X2", text: "To choose the columns", from: ["C1"], why: "nobody asked for it" },
  ],
  fields: {
    run_form: "full",
    not_light: "a format of data",
    files: [],
    changed_on_purpose: ["The page of invoices has one more button"],
    other_needs: EXAMPLE_OF_NEEDS.fields.other_needs,
  },
};

const ALONE = {
  allowed: `\`N\`, \`E\`, \`U\`, \`FR\`, \`NFR\`, \`K\`, \`X\`, \`D\`, each with the keys shown and no other`,
  sources: ` An \`N\` has one source at least that is \`human\` or a file.`,
  chain: `each \`N\` is named in the \`from\` of a requirement, a check or an exclusion; each requirement, in the \`from\` of a check; each requirement and each check says in \`from\` what it comes from. A demand that promises several things has one check for each, or an exclusion that says which is left out`,
  around: `\n${AROUND("the requirement")}`,
  fields: `\`around\`, below; `,
  parts: "",
};
const WITHIN = {
  allowed: `\`FR\`, \`NFR\`, \`K\`, \`X\`, \`D\` and \`E\`, each with the keys shown and no other. No \`N\` nor \`U\`: those of the wave are cited by their names. The need holds what other runs do: ask for nothing of theirs`,
  sources: ` An \`E\` is a fact that the wave does not give, and that you need. What an answer of the human asks anew is an \`E\` that quotes it (\`human:<question>\`): a requirement, a check or an exclusion comes from it.`,
  chain: `each criterion that this run must make true is in the \`from\` of a check, or of a requirement that a check comes from. **A criterion seen by a test has one check with this very test,** written as it is in the criterion: the wave ends by looking for it. If this test is left to another run, it is said below. Each requirement is in the \`from\` of a check; each requirement and each check comes from one of these criteria, from a demand or from a choice`,
  around: "",
  fields: "",
  parts: `\`parts\`, left out when the run is one, else two or more, in order: \`[{"text": "<what somebody gets>", "checks": ["K1"], "why": "<why it is kept if the next ones are given up>"}]\`, with each check in one of them, and all the rest of the result as for one run; `,
};

const needsRules = ({
  allowed,
  sources,
  chain,
  around,
  fields,
  parts,
}: typeof ALONE) => `- **Statements allowed:** ${allowed}.
${SOURCES}${sources}
- **The chain:** ${chain}.
- **\`see\`,** the way to answer a check, is \`{"test": "<file> › <name>"}\`, or \`{"read": "<file>", "why": "<why no test can say it>"}\`. \`<file>\` is the file of the test, \`<name>\` its whole name, exactly as the runner will write it in its report, made of letters, figures, spaces and \`_ . , : / = @ % -\` only; the script will look for this name. The test does not exist yet, as a rule: the next step writes it. Or a command, \`{"command", "in", "expects": {"exit", "output"}, "harmless": true}\`: one line, run by the shell in the folder \`in\`, that can be repeated and writes nothing outside the project, with \`"lasts": true\` if it is too long to be run before the work. A named test comes first: a command makes the run full.
- **\`fields\`** holds these keys and no other: \`run_form\`, \`light\` or \`full\`, with the reason in \`not_light\` if it is full; \`files\`, the list of the paths, and nothing more, of all that the change of a light run may touch, tests and documents included, five at most, and an empty list for a full run, whose planning names them; ${fields}\`changed_on_purpose\`, a list of texts, today's behaviours that change; ${parts}${OTHER}. What you could not observe is said in the \`text\` of a fact.${around}
- **Hand back** if the need is already met, if the result expected contradicts the project, or if nothing here lets you see it. \`statements\` then holds the facts that show it.`;

export const EXAMPLE_OF_WORK = {
  outcome: "done",
  reason: "",
  statements: [
    {
      type: "E",
      id: "E2",
      text: "The page writes its titles in the language of the user",
      from: [],
      sources: [
        { resource: "repo:src/page.js", quote: "titles[user.language]" },
        { resource: "command:npm test", in: ".", exit: 0 },
      ],
    },
    {
      type: "D",
      id: "D2",
      text: "The titles are in the language of the page",
      from: ["E2", "FR1"],
      principle: 2,
      set_aside: ["always in English"],
      confirmed: false,
    },
  ],
  fields: {
    did: "`toLine` writes the columns; a value that holds a comma is put between quotes",
    design: "One function turns an invoice into a line; the page calls it for each one.",
    subject: "feat(export): give the invoices as CSV",
    files_added: [{ file: "src/columns.js", reason: "the list was inside the page, and is now used twice" }],
    not_light: "",
    partial: ["test/list.test.js › stays sorted"],
    effect: "known",
  },
  question: null,
};

/** The same for a light work and for a planning. */
export const REACH = `- **\`partial\`:** the tests that exist and that this change can break, each \`<file> › <name>\`, as in a check; an empty list if there is none. Those of the checks are run anyway. **\`effect\`:** \`known\` if they are all there, \`wide\` if almost anything may use what is changed, \`unknown\` if you cannot tell.`;

/** The same for a light work and for a task. */
export const DID = `- **Facts:** each \`E\` always has its \`sources\`: the file with the words quoted, or the command that you ran. What you tried on the way and that supports no choice goes in \`did\`.
- **Tests:** the script looks for those that the checks name, by these exact names.
- **\`files_added\`:** the files you changed that nobody had named, each with its reason. The script puts back any other: what a build or a test leaves needs no cleaning, and what the change needs must be named.
- **\`fields\`:** also ${OTHER}. No other key.`;

const LIGHT_WORK = `- **Statements allowed:** \`D\`, the choices you made, and \`E\`, the facts they rest on.
- **\`subject\`:** the first line of the commit, in the form and the language of the last commits of the project (\`git log\`).
- **\`not_light\`:** why the work is not small after all: an action outside the files, a contract, a data format, sensitive work, more than five files. An empty text otherwise.
${REACH}
${DID}
- **Hand back** if a real choice appears that the needs do not settle, or if the work cannot be done as asked.`;

export const EXAMPLE_OF_VERIFICATION = {
  outcome: "rework",
  reason: "",
  statements: [
    {
      type: "F",
      id: "F1",
      text: "A quote inside a name is not doubled: the columns shift. Right when this name comes out whole",
      from: [],
      place: "src/export.js:12",
      severity: "serious",
      status: "open",
      on: "K1",
    },
  ],
  fields: {
    answers: [{ check: "K2", answer: "yes", place: "docs/help.md:8" }],
    harmless: ["npm test"],
  },
  question: null,
};

const VERIFICATION = `- **Statements allowed:** \`F\`, your findings, \`serious\` or \`noted\`; none if you found nothing. \`on\` names the statement concerned.
- **\`answers\`:** each check whose \`see\` is a reading, once, with \`yes\`, \`no\` or \`cannot-tell\`, and the place that shows it. No other check: the script has seen the tests. An empty list if there is none.
- **\`harmless\`**, the commands of the work that you judged so: an empty list, or nothing, if there is none. \`fields\` holds no other key.
- **\`pass\`** needs no serious finding, and \`yes\` everywhere. \`rework\` needs a serious finding, or an answer that is not \`yes\`.`;

const OF_RUN: Record<
  Exclude<RunActivity, PlanActivity | "retrospective" | "knowledge" | "review-knowledge">,
  readonly [object, string]
> = {
  needs: [EXAMPLE_OF_NEEDS, needsRules(ALONE)],
  "light-work": [EXAMPLE_OF_WORK, LIGHT_WORK],
  verification: [EXAMPLE_OF_VERIFICATION, VERIFICATION],
};
export const formOfRun = (activity: keyof typeof OF_RUN, within: boolean): string =>
  within && activity === "needs"
    ? asForm(activity, EXAMPLE_WITHIN, needsRules(WITHIN))
    : asForm(activity, ...OF_RUN[activity]);
