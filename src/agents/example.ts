// How a form is shown to an agent: an example that the script itself accepts, then its rules.
import { type Activity, reads } from "../domain/index.ts";

export const result = (statements: object[], fields: object, outcome = "done") => ({
  ...{ outcome, reason: "", statements, fields, question: null },
});

export const asForm = (activity: Activity, example: object, rules: string): string => {
  const outcomes = reads(activity) ? "`pass` or `rework`" : "`done` or `handed-back`";
  const shown = JSON.stringify(example, null, 1);
  return `\`outcome\` is ${outcomes}. Example, for another project:\n\n\`\`\`json\n${shown}\n\`\`\`\n\n${rules}`;
};

export const OTHER =
  "`other_needs`, what you met on the way and that is not this need: a list of `title` and `text`; it may be left out";

/** The script looks for the words quoted (CG-C1). */
export const SOURCES = `- **\`sources\`:** \`resource\` is \`human\`, \`repo:\` and a path, or \`command:\` and the command; \`quote\` holds the exact words, in one piece and without "...": the script looks for them, and refuses those that it does not find. A command may add \`in\`, its folder, \`exit\`, the number it ended with, \`output\`, the words that matter in what it said, and \`harmless: true\` if it can be repeated and writes nothing outside the project. No other key.`;

/** What nobody asked (CG-C9). `asked`: the statement that a thing found gives. */
export const AROUND = (asked: string) =>
  `- **\`around\`:** what you found around the change, one entry at least. \`what\` says it in one sentence; \`by\` is the list of the names that answer it: ${asked} that it gives, the fact \`E\` that shows that nothing has to be done, or the exclusion \`X\` that leaves it out.`;
