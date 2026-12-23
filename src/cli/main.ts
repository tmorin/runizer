#!/usr/bin/env node
import { Command } from "commander";
import { VERSION } from "../domain/index.ts";

const program = new Command("runizer")
  .description("Takes a software change from the need to a verified result.")
  .version(VERSION);

await program.parseAsync();
