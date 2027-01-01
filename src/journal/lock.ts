// The lock of a folder (CG-06): one work at a time. What is of this machine alone is here, never in the journal.
import { join } from "node:path";
import { type Held, LOCAL, Refusal, readHeld } from "../domain/index.ts";
import { create, lastWritten, read, remove, write } from "../files/index.ts";
import { isAlive, minutesAgo } from "../process/index.ts";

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
/** Is somebody at work here? Seen from another container, it is dead after five minutes without a sign (CG-06). */
export const works = (top: string, held: Held): boolean => signs(placeOf(top), held);
const signs = (place: string, held: Held): boolean => isAlive(held) ?? lastWritten(place) > minutesAgo(5);
/** The sign of life, each minute; not on a lock that somebody took away. It never stops the work that gives it. */
export function signOfLife(top: string, held: Held): void {
  try {
    if (isOf(top, held)) write(placeOf(top), JSON.stringify(held));
  } catch {
    // A full disk, for instance: this sign is missed, and the next one is given in a minute (CG-06 waits for five).
  }
}
const isOf = (top: string, { pid, since }: Held): boolean => {
  const now = readHeld(read(placeOf(top)) ?? "");
  return now?.pid === pid && now.since === since;
};
/** Of two starts at the same moment, one only has it. */
export const takeLock = (top: string, held: Held): boolean => create(placeOf(top), JSON.stringify(held));
/** Taken away by an agent or by the tests, it is put back: the next start would believe that nothing is left here. */
export function keepLock(top: string, held: Held): void {
  if (!takeLock(top, held) && read(placeOf(top)) !== JSON.stringify(held))
    throw new Error(`${placeOf(top)} was changed: another work may go on here`);
}
/**
 * The lock of a dead process goes to one process only (CG-06): the one that makes the file named after the dead one.
 * If that one died too, the same holds for it, and so on: these files stay until the lock is written.
 */
export function takeOver(top: string, dead: Held, held: Held): boolean {
  const theirs: string[] = [];
  let before = dead;
  const after = ({ pid, since }: Held) => `${placeOf(top)}.after-${pid}-${since}`;
  while (!create(after(before), JSON.stringify(held))) {
    const place = after(before);
    const other = readHeld(read(place) ?? "");
    if (!other || signs(place, other)) return false;
    theirs.push(place);
    before = other;
  }
  try {
    // Somebody may have taken it, and gone on, since the lock was read.
    if (!isOf(top, dead)) return false;
    write(placeOf(top), JSON.stringify(held));
    for (const place of theirs) remove(place);
    return true;
  } finally {
    remove(after(before));
  }
}
export const freeLock = (top: string): void => remove(placeOf(top));
