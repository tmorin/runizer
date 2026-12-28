// The test command of the project, as an agent finds it and another one reads it.
import { result } from "../../src/agents/example.ts";

export const SUITE = "node --test --test-reporter=junit";
export const SEARCHED = {
  run: `${SUITE} --test-reporter-destination=junit.xml`,
  in: ".",
  one: `${SUITE} --test-reporter-destination=junit.xml --test-name-pattern={test}`,
  report: "junit.xml",
};
export const command = (fields: object = {}) =>
  result([], { suites: [SEARCHED], from: "package.json", left_out: [], tried: ["2 passed"], ...fields });
export const PASSED = result([], {}, "pass");
export const REFUSAL = result(
  [
    {
      ...{ type: "F", id: "F1", text: "web is left out, and nobody says it", from: [], place: "suites" },
      ...{ severity: "serious", status: "open", on: "test-command" },
    },
  ],
  {},
  "rework",
);
