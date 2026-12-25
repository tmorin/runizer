// The lock of a folder (CG-06): one work at a time. What is of this machine alone is here, never in the journal.
import { join } from "node:path";
import { type Held, LOCAL, Refusal, readHeld } from "../domain/index.ts";
import { create, read, remove } from "../files/index.ts";

const placeOf = (top: string): string => join(top, LOCAL, "lock");

/** It stays when the work has not ended well: the next start is then refused, until the human removes it. */
export function lockOf(top: string): Held | null {
  const text = read(placeOf(top));
  if (text === undefined) return null;
  const held = readHeld(text);
  if (held) return held;
  const type_this = `If no work of Runizer goes on here: rm ${LOCAL}/lock`;
  throw new Refusal("CG-06", [{ found: `${LOCAL}/lock cannot be read`, type_this }]);
}
/** Of two starts at the same moment, one only has it. */
export const takeLock = (top: string, held: Held): boolean => create(placeOf(top), JSON.stringify(held));
/** Taken away by an agent or by the tests, it is put back: the next start would believe that nothing is left here. */
export function keepLock(top: string, held: Held): void {
  if (!takeLock(top, held) && read(placeOf(top)) !== JSON.stringify(held))
    throw new Error(`${placeOf(top)} was changed: another work may go on here`);
}
export const freeLock = (top: string): void => remove(placeOf(top));
