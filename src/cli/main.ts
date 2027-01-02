#!/usr/bin/env node
import { Command } from "commander";
import { answer, askedFor, close, pause, settle, start } from "../commands/index.ts";
import { type Line, Refusal, VERSION } from "../domain/index.ts";
import { dashboard, HELP, type Outcome, refused, saidOf, status, told } from "../queries/index.ts";

/** Spec-06, section 7. */
const EXIT = { defect: 1, refused: 2, stopped: 4 };

const say = (text: string) => process.stdout.write(`${text}\n`);

const program = new Command("runizer")
  .description("Takes a software change from the need to a verified result.")
  .version(VERSION)
  .addHelpText("after", HELP)
  .exitOverride((error) => process.exit(error.exitCode === 0 ? 0 : EXIT.refused));

program
  .command("start")
  .description(
    "Starts the work and follows it; without a need, goes on with the one that is there. It stays open: leave it in the background.",
  )
  .argument("[need]", "what you need, in your own words")
  .option("--run", "one change, in one run, without a roadmap")
  .option("--title <title>", "a short name for this work")
  .option(
    "--cost <dollars>",
    "a limit of cost, or a tighter one than that of the settings; without a need, the new limit of the work that is stopped",
  )
  .action(async (need: string | undefined, options: { run?: true; title?: string; cost?: string }) => {
    const cost = options.cost === undefined ? undefined : Number(options.cost);
    const read = askedFor(need, { ...options, cost });
    if ("wrong" in read) return program.error(`error: ${read.wrong}`, { exitCode: EXIT.refused });
    end(await start({ place: process.cwd(), ...read, answer: null, close: null }, show, say));
  });

program
  .command("answer")
  .description("Gives the answer of the human to the question that is open, then goes on as `start` does.")
  .argument("<question>", "its name, as shown: q-1")
  .argument("<option>", "one of those shown")
  .argument("[words]", "what the human adds, in their own words: the agents that follow read it")
  .action(async (question: string, option: string, said: string | undefined) => {
    const words = said?.trim() || null;
    end(await answer(process.cwd(), { question, option, words }, show, say));
  });

program
  .command("pause")
  .description("Stops the work at once, with all it started; `runizer start` goes on with it.")
  .action(async () => end(await pause(process.cwd())));

program
  .command("close")
  .description(
    "Closes the work: what is not finished is put aside in git, and the page says what is reached.",
  )
  .action(async () => end(await close(process.cwd(), show, say)));

program
  .command("status")
  .description("Where the work is, and what to type. It changes nothing.")
  .action(() => {
    say(status(process.cwd()));
  });

program
  .command("dashboard")
  .description(
    "Writes where the work is, its criteria and runs, as one page in .runizer/local/. It only reads.",
  )
  .action(() => {
    say(dashboard(process.cwd()));
  });

for (const [does, what] of [
  ["confirm", "Confirms an item of knowledge: agents may no longer change it."],
  ["remove", "Removes an item of knowledge, a rule for instance."],
] as const)
  program
    .command(does)
    .description(`${what} Only the human, in a terminal.`)
    .argument("<item>", "its name in the index: domain/refund")
    .action((item: string) => {
      const said = settle(process.cwd(), does, item);
      if (typeof said === "string") say(said);
      else end(said);
    });

program
  .command("mcp")
  .description("Serves these commands as tools, by MCP, on the standard input: a harness starts it.")
  .action(async () => (await import("../mcp/index.ts")).serve(process.cwd()));

function end(outcome: Outcome): void {
  say(told(outcome));
  if ("defect" in outcome && outcome.defect !== null) process.exitCode = EXIT.defect;
  else
    process.exitCode =
      outcome.outcome === "refused" || outcome.outcome === "stopped" ? EXIT[outcome.outcome] : 0;
}

function show(line: Line): void {
  const text = saidOf(line);
  if (text !== null) say(text);
}

await program.parseAsync().catch((error: unknown) => {
  if (!(error instanceof Refusal)) throw error;
  say(refused(error.id, error.problems));
  process.exitCode = EXIT.refused;
});
