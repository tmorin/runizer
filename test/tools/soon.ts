// Loaded before the working process (`--import`): a minute that it waits for lasts no time, and the clock says that it is over (CG-92);
// what it gives ten seconds to, a git or the command that tells the human, has three (EN-35, CG-6C).
import { execSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const MINUTE = 60_000;
const real = globalThis.setTimeout;
const clock = Date.now;
let gone = 0;
Date.now = () => clock() + gone;
const watch = performance.now.bind(performance);
let ahead = 0;
performance.now = () => watch() + ahead;
/** The last one is a little shorter. */
const soon = (act: () => void, ms = 0) => {
  // The silence of an agent (CG-16): long enough for one that speaks.
  if (ms === 30 * MINUTE) return real(act, 3000);
  if (ms === 10_000) return real(act, 3000);
  // Between two looks at what it waits for: its fifteen seconds last 3.75 here, longer than the three above.
  if (ms === 50) ahead += 150;
  const long = ms > MINUTE / 2 && ms <= MINUTE;
  return real(
    () => {
      // What somebody does in the folder during the first wait.
      if (long && gone === 0 && process.env["MEANWHILE"]) execSync(process.env["MEANWHILE"]);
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
