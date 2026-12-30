// What the retrospective of a run and its reader return.
import { result, SOURCES } from "./example.ts";
import { reviewRules } from "./wave-forms.ts";

const price = { resource: "repo:docs/invoices.md", quote: "a sent invoice is never changed" };

export const LEARN_EXAMPLES = {
  retrospective: result([], {
    operations: [
      {
        ...{ id: "P1", do: "add", family: "operational", type: "Fact" },
        ...{ title: "The integration tests need Redis", description: "Read before running them." },
        text: "Start Redis first; without it they hang instead of failing.",
        sources: [{ resource: "command:make test-integration", exit: 1, output: "connection refused" }],
      },
      {
        ...{ id: "P2", do: "correct", item: "domain/sent-invoice", why: "the text said the contrary" },
        text: "A sent invoice is never changed: a new one cancels it.",
        sources: [price],
      },
      { id: "P3", do: "check", item: "architecture/one-store", sources: [price] },
      { id: "P4", do: "remove", item: "architecture/old-export", why: "the export was replaced" },
    ],
    still_true: [],
    reported: [],
    rules: [],
    decisions: [],
    advice: [],
    other_needs: [],
  }),
  "review-knowledge": result(
    [
      {
        ...{ type: "F", id: "F1", from: [], place: "P1", severity: "serious", status: "open", on: "P1" },
        text: "The command hangs for want of a network, not of Redis: the cause was not tested",
      },
    ],
    { harmless: [] },
    "rework",
  ),
};

export const LEARN_RULES = {
  retrospective: `- **Statements allowed:** none. You change no file: the script writes what is accepted.
- **\`operations\`:** an empty list is a good answer. Each has \`id\` (\`P1\`, \`P2\`…) and \`do\`: \`add\` (\`family\`, \`type\`, \`title\`, \`description\`, \`text\`, \`sources\`, and \`keep\` if only the human may remove it), \`correct\` (\`item\`, \`text\`, \`sources\`, \`why\`), \`check\` (\`item\`, \`sources\`: seen again, and still true; for an item without a valid header, also \`type\`, \`title\`, \`description\`) \`remove\` (\`item\`, \`why\`), \`shorten\` (\`item\`, \`text\`, shorter, \`why\`), \`merge\` (\`items\`; \`into\`, one of them, that stays; \`text\`; \`why\`) or \`move\` (\`item\`; \`to\`, \`<family>/<name>\`; \`why\`). The last three keep the meaning: a change of meaning is a \`correct\`. The script corrects the links. \`family\` is \`domain\`, \`architecture\` or \`operational\`.
- **Only a \`Fact\` is written.** A rule or a decision goes in \`rules\` or \`decisions\`, one text each: it is shown to the human.
- **You may touch** the items given above and those that the design named, and add; at the closing of a wave, every item. Never a rule, a decision, what the human confirmed (which may only be shortened or moved), nor the item of the test command: say in \`reported\` (\`item\`, \`text\`) what is false there.
${SOURCES} Here a file may also be \`document:\` and a path. The domain: the words of the human or of a document that the starting commit holds as it is now, never code. The architecture: a file. The operations: a command with its \`exit\`, run again if \`harmless\`; that of the tests is compared with what its last pass said.
- **\`still_true\`:** items named by the design, seen again. **\`advice\`:** for those who come next, one text each. **\`other_needs\`:** \`title\` and \`text\`. All but \`operations\` may be left out.`,
  "review-knowledge": reviewRules(
    ", or the name of an operation (`P1`): a serious finding refuses it, and always has it",
  ),
};
