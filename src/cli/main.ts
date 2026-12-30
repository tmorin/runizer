#!/usr/bin/env node
import { Command } from "commander";
import { answer, close, type Outcome, pause, start } from "../commands/index.ts";
import { type Line, Refusal, VERSION } from "../domain/index.ts";
import { awaited, ending, followed, paused, refused, status, stopped, willDo } from "../queries/index.ts";
import { HELP } from "./help.ts";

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
  .option("--cost <dollars>", "a limit of cost, or a tighter one than that of the settings")
  .action(async (need: string | undefined, options: { run?: true; title?: string; cost?: string }) => {
    const { run } = options;
    const title = options.title ?? null;
    const cost = options.cost === undefined ? null : Number(options.cost);
    if (need === undefined && (run || title !== null || cost !== null))
      program.error("error: --run, --title and --cost go with a need", { exitCode: EXIT.refused });
    if (cost !== null && !(cost > 0 && Number.isFinite(cost)))
      program.error("error: --cost is a number of dollars above 0", { exitCode: EXIT.refused });
    const asked = need === undefined ? null : ({ what: run ? "run" : "wave", need, title, cost } as const);
    end(await start({ place: process.cwd(), asked, answer: null, close: null }, show, say));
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

function end(outcome: Outcome): void {
  if (outcome.outcome === "refused") say(refused(outcome.id, outcome.problems));
  else if (outcome.outcome === "ended")
    say(ending(outcome.state, outcome.lines, outcome.defect, outcome.words, outcome.pushed));
  else if (outcome.outcome === "question") say(awaited(outcome.state, outcome.lines));
  else if (outcome.outcome === "paused") say(paused(outcome.state, outcome.lines, outcome.words));
  else say(stopped(outcome.state, outcome.defect));
  if ("defect" in outcome && outcome.defect !== null) process.exitCode = EXIT.defect;
  else
    process.exitCode =
      outcome.outcome === "refused" || outcome.outcome === "stopped" ? EXIT[outcome.outcome] : 0;
}

function show(line: Line): void {
  const text = line.kind === "created" ? willDo(line) : followed(line);
  if (text !== null) say(text);
}

await program.parseAsync().catch((error: unknown) => {
  if (!(error instanceof Refusal)) throw error;
  say(refused(error.id, error.problems));
  process.exitCode = EXIT.refused;
});
