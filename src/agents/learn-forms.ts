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

/** Who writes a rule or a decision: the closing of a wave, or a run alone (RN-65). */
const BINDS = `- **\`type\`** is \`Fact\`, \`Reference\`, \`Rule\` or \`Decision\`. A rule says what to do, then why: its source is a fact seen in this project, by any of those below, or \`item:\` and the name of a fact written before. A decision says its context, what is decided, what is rejected: its source is \`human\`, or \`choice\` with the words, quoted, in which this work chose. Write once what several runs proposed. A rule is in force from the next work.
- **You may touch** the items given above and those that the design named, and add; at the closing of a wave, every item. Never what the human confirmed (which may only be shortened or moved), nor the item of the test command; and only the human removes a rule: say in \`reported\` (\`item\`, \`text\`) what is false there, or should go.`;
const PROPOSES = `- **Only a \`Fact\` or a \`Reference\` is written.** A rule or a decision, new or to be corrected, goes in \`rules\` or \`decisions\`, one text each, with its evidence quoted: the closing of the wave writes it.
- **You may touch** the items given above and those that the design named, and add. Never a rule, a decision, what the human confirmed (which may only be shortened or moved), nor the item of the test command: say in \`reported\` (\`item\`, \`text\`) what is false there.`;

/** `within`: a run of a wave. */
export const learnRules = (within: boolean) => ({
  retrospective: `- **Statements allowed:** none. You change no file: the script writes what is accepted.
- **\`operations\`:** an empty list is a good answer. Each has \`id\` (\`P1\`, \`P2\`…) and \`do\`: \`add\` (\`family\`, \`type\`, \`title\`, \`description\`, \`text\`, \`sources\`, and \`keep\` if only the human may remove it), \`correct\` (\`item\`, \`text\`, \`sources\`, \`why\`), \`check\` (\`item\`, \`sources\`: seen again, and still true; for an item without a valid header, also \`type\`, \`title\`, \`description\`) \`remove\` (\`item\`, \`why\`), \`shorten\` (\`item\`, \`text\`, shorter, \`why\`), \`merge\` (\`items\`; \`into\`, one of them, that stays; \`text\`; \`why\`), \`move\` (\`item\`; \`to\`, \`<family>/<name>\`; \`why\`) or \`correct-document\` (\`document\`, its path; \`passage\`, its exact words, there once only; \`text\`, that takes their place; \`sources\`; \`why\`). \`shorten\`, \`merge\` and \`move\` keep the meaning: a change of meaning is a \`correct\`. The script corrects the links. \`family\` is \`domain\`, \`architecture\` or \`operational\`.
${within ? PROPOSES : BINDS}
- **A \`Reference\`** is for a document of the project that this work read and found useful: its text is a link to it, from the folder of the item (\`../../../README.md\`), and what is found there, its source the document, a passage quoted. Never look for others.
- **\`correct-document\`** is for a fact proven false in a document of the project, and for nothing that a human wants: report the rest. Never an ADR. In an instruction file for agents, or one that it imports, only the test command of this work, which passed, takes the place of a command that fails, both between backquotes; the one that fails is one of the \`sources\`, harmless, with its \`exit\`. Report all else, a path too.
${SOURCES} A file may also be \`document:\` and a path. The domain: the words of the human or of a document that the starting commit holds as it is now, never code. The architecture: a file. The operations: a command with its \`exit\`, run again if \`harmless\`; that of the tests is compared with what its last pass said.
- **\`still_true\`:** items named by the design, seen again. **\`advice\`:** for the next runs of this wave, which receive it as such, one text each; never what an item says. **\`other_needs\`:** \`title\` and \`text\`. All but \`operations\` may be left out.`,
  "review-knowledge": `${reviewRules(
    ", or the name of an operation (`P1`): a serious finding refuses it, and always has it",
  )}
- **\`loosens\`:** the names of the operations that loosen a protection: a test, a right, a limit, an escalation. Name them here whatever their \`do\`, \`shorten\` and \`merge\` included, and make no finding for it: a finding would send them back to their author. None is written, and each is filed as a need. May be left out.`,
});
