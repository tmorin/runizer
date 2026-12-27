#!/usr/bin/env node
import { Command } from "commander";
import { start } from "../commands/index.ts";
import { type Line, VERSION } from "../domain/index.ts";
import { ending, followed, refused, stopped, willDo } from "../queries/index.ts";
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
  .action(async (need: string | undefined, options: { run?: true; title?: string }) => {
    const { run } = options;
    const title = options.title ?? null;
    if (need === undefined && (run || title !== null))
      program.error("error: --run and --title go with a need", { exitCode: EXIT.refused });
    const asked = need === undefined ? null : ({ what: run ? "run" : "wave", need, title } as const);
    const outcome = await start({ place: process.cwd(), asked }, show, (work) => say(`${work} goes on`));
    if (outcome.outcome === "refused") say(refused(outcome.id, outcome.problems));
    else if (outcome.outcome === "ended")
      say(ending(outcome.state, outcome.lines, outcome.defect, outcome.words));
    else say(stopped(outcome.state, outcome.defect));
    if (outcome.outcome !== "refused" && outcome.defect !== null) process.exitCode = EXIT.defect;
    else process.exitCode = outcome.outcome === "ended" ? 0 : EXIT[outcome.outcome];
  });

function show(line: Line): void {
  const text = line.kind === "created" ? willDo(line) : followed(line);
  if (text !== null) say(text);
}

await program.parseAsync();
