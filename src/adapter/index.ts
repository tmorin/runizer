// The harnesses that this version knows. Their names are nowhere else in the program (DR-0A).
import type { Harness, Launched, LaunchOrder } from "../domain/index.ts";
import * as claudeCode from "./claude-code/index.ts";

interface Adapter {
  readonly NAME: string;
  readonly SET_UP: RegExp;
  find(folder: string): Promise<Harness | null>;
  launch(order: LaunchOrder): Promise<Launched>;
}
const ADAPTERS: readonly Adapter[] = [claudeCode];

export const KNOWN: readonly string[] = ADAPTERS.map((one) => one.NAME);

/** A file that sets up a harness: the lists of all of them apply together (CG-24). */
export const setsUp = (path: string): boolean => ADAPTERS.some((one) => one.SET_UP.test(path));

/** Those installed on this machine. */
export async function installed(folder: string): Promise<Harness[]> {
  const found = await Promise.all(ADAPTERS.map((one) => one.find(folder)));
  return found.filter((one) => one !== null);
}

export function launch(harness: string, order: LaunchOrder): Promise<Launched> {
  const adapter = ADAPTERS.find((one) => one.NAME === harness);
  if (!adapter) throw new Error(`the harness ${harness} is not known`);
  return adapter.launch(order);
}
