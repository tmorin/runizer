// The harnesses that this version knows. Their names are nowhere else in the program (DR-0A).
import type { Harness, Launched, LaunchOrder, Problem } from "../domain/index.ts";
import * as claudeCode from "./claude-code/index.ts";

/** Files and folders that set up a harness, and what they hold for something else. */
export interface SetUp {
  readonly files: readonly string[];
  readonly but: readonly string[];
}

interface Adapter {
  readonly NAME: string;
  readonly SET_UP: SetUp;
  readonly INSTRUCTIONS: string;
  find(folder: string): Promise<Harness | null>;
  launch(order: LaunchOrder): Promise<Launched>;
  wrongTools(tools: readonly string[]): Problem[];
}
const ADAPTERS: readonly Adapter[] = [claudeCode];

export const KNOWN: readonly string[] = ADAPTERS.map((one) => one.NAME);

/** The lists of all the harnesses known apply together (CG-24). */
export const SET_UP: SetUp = {
  files: ADAPTERS.flatMap((one) => one.SET_UP.files),
  but: ADAPTERS.flatMap((one) => one.SET_UP.but),
};

/** The names of the instruction files for agents: that of each harness, then the one that many read. */
export const INSTRUCTIONS: readonly string[] = [...ADAPTERS.map((one) => one.INSTRUCTIONS), "AGENTS.md"];

/** Those installed on this machine. */
export async function installed(folder: string): Promise<Harness[]> {
  const found = await Promise.all(ADAPTERS.map((one) => one.find(folder)));
  return found.filter((one) => one !== null);
}

export const launch = (harness: string, order: LaunchOrder): Promise<Launched> =>
  adapterOf(harness).launch(order);

/** What of `tools` cannot be added to the short list (CG-18, AG-07). */
export const wrongTools = (harness: string, tools: readonly string[]): Problem[] =>
  adapterOf(harness).wrongTools(tools);

function adapterOf(harness: string): Adapter {
  const adapter = ADAPTERS.find((one) => one.NAME === harness);
  if (!adapter) throw new Error(`the harness ${harness} is not known`);
  return adapter;
}
