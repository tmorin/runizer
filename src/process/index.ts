// The only piece that knows Linux, the clock, chance and the timers (DR-06, DR-0C).
import { randomBytes } from "node:crypto";

/** The time, in UTC (FM-02). */
export const now = (): string => new Date().toISOString();

/** Characters taken by chance, for a name that nobody else has. */
export const random = (characters: number): string =>
  randomBytes(characters).toString("hex").slice(0, characters);
