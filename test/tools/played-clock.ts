// Loaded before the working process (`--import`): it measures no time but the milliseconds written in `clock`, one number a
// line, by the tests and the agents. What is decided by the clock does not depend on how busy this machine is (CG-A1).
import { existsSync, readFileSync } from "node:fs";

// The programs that it starts have the same options, and keep their own clock.
if (process.argv[1]?.endsWith("/src/engine/main.ts")) {
  const clock = `${process.env["HOME"]}/clock`;
  performance.now = () =>
    existsSync(clock)
      ? readFileSync(clock, "utf8")
          .split("\n")
          .reduce((sum, one) => sum + Number(one), 0)
      : 0;
}
