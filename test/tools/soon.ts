// Loaded before the working process (`--import`): a minute that it waits for lasts no time, and the clock says that it is over (CG-92).
import { appendFileSync } from "node:fs";

const MINUTE = 60_000;
const real = globalThis.setTimeout;
const clock = Date.now;
let gone = 0;
Date.now = () => clock() + gone;
/** The last one is a little shorter. */
const soon = (act: () => void, ms = 0) => {
  const long = ms > MINUTE / 2 && ms <= MINUTE;
  return real(
    () => {
      if (long) {
        gone += ms;
        appendFileSync(".git/minutes", "one\n");
      }
      act();
    },
    long ? 1 : ms,
  );
};
globalThis.setTimeout = Object.assign(soon, real);
