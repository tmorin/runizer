// What each step returns: an example and its rules. A first draft of change 1 of WP-26.
const D = { type: "D", id: "D1", text: "The button follows the rules of access for all", from: ["N1"], principle: 2, set_aside: ["a link in the menu"], confirmed: false };
const see = { test: "test/export.test.js › one line per invoice" };
const OTHER = "`other_needs`, what you met on the way: a list of `title` and `text`, or an empty list";
export const FORMS = {
  findings: { types: ["N", "E", "D"], keys: ["not_observed", "other_needs"], more: ["test_command", "prepare_command"], example: {
    statements: [
      { type: "N", id: "N1", text: "The invoices can be taken out of the application", from: [], sources: [{ resource: "human", quote: "let users export their invoices" }], for_whom: "the users", what_for: null },
      { type: "E", id: "E1", text: "No page exports anything today", from: [], sources: [{ resource: "repo:src/menu.js", quote: 'const pages = ["list", "detail"]' }, { resource: "command:grep -ri export src", in: ".", exit: 1 }] }],
    fields: { test_command: { command: "npm test", in: ".", one: 'npm test -- -t "{test}"' }, not_observed: ["the time in production"], other_needs: [{ title: "Wrong total", text: "The total is wrong when a line has no price" }] } },
    rules: `- \`sources\` is compulsory on \`N\` and \`E\`. \`resource\` begins with \`human\`, \`repo:\` and a path, or \`command:\` and the command; \`quote\` holds the exact words.\n- \`for_whom\` and \`what_for\`: \`null\` when neither the need nor the project says it.\n- \`fields\`: \`not_observed\`, a list of texts; ${OTHER}; \`test_command\`, if one was found.\n- Hand back only if the need is already met, contradicts the facts, or asks only for what no agent may change.` },
  cause: { types: ["U", "E"], keys: [], more: ["other_needs"], example: {
    statements: [{ type: "U", id: "U1", text: "The service reads every invoice, with its lines, before it answers", from: ["E2"], tried: "with 100 invoices 40 ms, with 12 000 9 s: the time follows the number of lines", ruled_out: ["the network: same time on the machine itself"] }], fields: {} },
    rules: "- `tried`: how you tried to prove it wrong. `ruled_out`: a list of texts. For a gain, the cause is what prevents it today.\n- A new fact is an `E`, numbered after the last one, with its `sources`.\n- Hand back only if no cause can be shown." },
  objective: { types: ["C", "X", "D"], keys: ["subjects", "other_needs"], more: [], example: {
    statements: [
      { type: "C", id: "C1", text: "A user gets a file with their invoices, one line each", from: ["N1"], see, today: "no such test" },
      { type: "C", id: "C2", text: "The help says how to export", from: ["N1"], see: { read: "docs/help.md", why: "no test can say that a page is clear" }, today: "nothing is said" },
      { type: "X", id: "X1", text: "The PDF", from: ["N3"], why: "another need" }, D],
    fields: { subjects: [{ subject: "speed", answer: "concerned", by: "C3" }, { subject: "security and private data", answer: "covered", by: "each user sees their own invoices: src/access.js" }, { subject: "reliability", answer: "not-concerned", by: "the export can be done again" }, { subject: "access for all", answer: "concerned", by: "C4" }, { subject: "maintenance", answer: "not-concerned", by: "no new dependency" }, { subject: "compatibility", answer: "not-concerned", by: "nothing reads this file today" }], other_needs: [{ title: "PDF", text: "A PDF would be welcome" }] } },
    rules: `- \`see\` is a named test, \`{"test": "<file> › <name>"}\`, that exists or that the work will write, or a reading, \`{"read", "why"}\`. A command is not possible.\n- Each demand is answered by a criterion or an exclusion. If there are several objectives, keep the first: the others are exclusions, and go in \`other_needs\`.\n- \`subjects\`: the six of the example, each once.\n- Hand back only if nothing can observe the result, or if everything is already true.` },
  solution: { types: ["O", "D"], keys: ["chosen"], more: ["other_needs"], example: {
    statements: [
      { type: "O", id: "O1", text: "Do nothing. Leaves C1 false", from: ["U1"], cost: "none", risk: "none", cannot_undo: "nothing" },
      { type: "O", id: "O2", text: "Read by pages in the service, and write the file as it comes", from: ["U1"], cost: "2 runs: src/api, src/pages", risk: "the order of the pages", cannot_undo: "nothing" },
      { ...D, id: "D2", text: "O2", from: ["O2", "C1"] }],
    fields: { chosen: "O2" } },
    rules: "- Two options at least, \"do nothing\" included.\n- Hand back only if the choice belongs to the human, and a wrong guess would be costly." },
  roadmap: { types: ["r", "I", "D"], keys: ["estimated_from"], more: ["other_needs"], example: {
    statements: [
      { type: "r", id: "r01", text: "The page of invoices loads page by page, still sorted", from: ["C4"], after: [], lane: null, run_form: "light", not_light: "", sensitive: false, files: ["src/api/list.js", "src/pages/invoices.js"], shared: [], cost: "small" },
      { type: "r", id: "r02", text: "A user gets the file from the page", from: ["C1", "C2"], after: [{ run: "r01", why: "it reads the pages" }], lane: null, run_form: "full", not_light: "a format of data", sensitive: false, files: ["src/pages/invoices.*", "src/export.js"], shared: [], cost: "medium" }],
    fields: { estimated_from: "the change that added the page of customers" } },
    rules: "- One `r` for each run, in the order of the work. `text` is the result expected, seen from outside; `from` holds the criteria that it makes true. Every criterion is in one run at least. A run without a criterion says what it is for.\n- `run_form`: `light` or `full`; `not_light` says why. `files`: the files or parts probably touched. `shared`: what is shared outside the files. `lane`: a name for runs that can go at the same time, or `null`.\n- What cannot be undone is an `I`, with `command`, `target` and `other_way`.\n- Hand back only if the objective cannot be reached by runs." },
};
const F = { type: "F", id: "F1", text: "Nothing says what happens with a customer without invoices: an empty file would be sent. Right when a criterion says it", from: [], place: "objective, C1", severity: "serious", status: "open", on: "C1" };
const review = { types: ["F"], keys: ["links_false"], more: ["harmless"], example: { outcome: "rework", statements: [F], fields: { links_false: [] } },
  rules: "- `outcome` is `pass` or `rework`. `rework` needs a `serious` finding; `pass` allows none.\n- `on` names the statement concerned. `links_false`: the links between statements that you judge false, as texts." };
FORMS["review-analysis"] = review; FORMS["review-roadmap"] = review;

const KEYS = { N: ["sources", "for_whom", "what_for"], E: ["sources"], U: ["tried", "ruled_out"], C: ["see", "today"], X: ["why"], O: ["cost", "risk", "cannot_undo"], D: ["principle"], r: ["after", "run_form", "files"], I: ["command", "target", "other_way"], F: ["place", "severity"] };
/** All that is wrong in the form; the links and the content are looked at afterwards, not refused. */
export function wrongIn(activity, result) {
  const { types, keys, more } = FORMS[activity];
  const allowed = [...keys, ...more];
  return [
    ...result.statements.flatMap((one) => types.includes(one.type)
      ? KEYS[one.type].filter((key) => !(key in one)).map((key) => `${one.id}: ${key} is missing`)
      : [`${one.id}: type ${one.type}; allowed here: ${types.join(", ")}`]),
    ...keys.filter((key) => !(key in result.fields)).map((key) => `fields: ${key} is missing`),
    ...Object.keys(result.fields).filter((key) => !allowed.includes(key)).map((key) => `fields: ${key}; allowed here: ${allowed.join(", ")}`),
  ];
}
