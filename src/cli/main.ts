#!/usr/bin/env node
import { Command } from "commander";
import { start } from "../commands/index.ts";
import { type Line, VERSION } from "../domain/index.ts";
import { ending, followed, refused, stopped, willDo } from "../queries/index.ts";

/** Spec-06, section 7. */
const EXIT = { defect: 1, refused: 2, stopped: 4 };

const say = (text: string) => process.stdout.write(`${text}\n`);

const program = new Command("runizer")
  .description("Takes a software change from the need to a verified result.")
  .version(VERSION)
  .exitOverride((error) => process.exit(error.exitCode === 0 ? 0 : EXIT.refused));

program
  .command("start")
  .description("Starts the work and follows it. It stays open: leave it in the background.")
  .argument("<need>", "what you need, in your own words")
  .option("--run", "one change, in one run")
  .option("--title <title>", "a short name for this work")
  .action(async (need: string, options: { run?: true; title?: string }) => {
    if (!options.run) {
      say(
        refused("CG-27", [
          { found: "A wave is not delivered yet", type_this: 'runizer start --run "<one change>"' },
        ]),
      );
      process.exitCode = EXIT.refused;
      return;
    }
    const outcome = await start(
      { what: "run", need, title: options.title ?? null, place: process.cwd() },
      show,
    );
    if (outcome.outcome === "refused") say(refused(outcome.id, outcome.problems));
    else if (outcome.outcome === "ended") say(ending(outcome.state, outcome.defect));
    else say(stopped(outcome.state, outcome.defect));
    if (outcome.outcome !== "refused" && outcome.defect !== null) process.exitCode = EXIT.defect;
    else process.exitCode = outcome.outcome === "ended" ? 0 : EXIT[outcome.outcome];
  });

function show(line: Line): void {
  const text = line.kind === "created" ? willDo(line) : followed(line);
  if (text !== null) say(text);
}

await program.parseAsync();
