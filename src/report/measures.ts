// The measures of a run (spec-06, section 4): figures, and no word of anybody (CG-73).
import type { Line, LineOf, Run, Verdict } from "../domain/index.ts";

/** Committed with the work, they cannot say how the run ends, which comes after. */
export function measuresOf(
  lines: readonly Line[],
  run: Run,
  verdict: Verdict | undefined,
  harness_version: string | null,
): string {
  const { created } = run;
  const same = {
    ...{ wave: created.id, run: created.id, repository: "main", runner: "unnamed", runizer: created.runizer },
    ...{ profile: created.settings.profile, run_form: "light" },
  };
  const started = new Map<string, Line & (LineOf<"launch-started"> | LineOf<"tests-started">)>();
  const rows: object[] = [{ kind: "file", form: 1, of: created.id }];
  for (const line of lines) {
    if (line.kind === "launch-started") started.set(line.launch, line);
    else if (line.kind === "tests-started") started.set(line.tests, line);
    else if (line.kind === "launch-ended") {
      const start = started.get(line.launch);
      if (start?.kind !== "launch-started") continue;
      rows.push({
        ...{ kind: "launch", at: start.at, launch: line.launch, ...same, activity: start.activity },
        ...{ why: start.why, attempt: start.attempt, harness: created.harness, harness_version },
        ...{ model_asked: start.model_asked, tokens: line.figures.tokens, partial: false },
        ...{ duration_ms: line.figures.duration_ms, inputs_bytes: start.inputs_bytes },
        ...{ refusals: line.tools_refused.length, ended: line.ended },
      });
    } else if (line.kind === "tests-ended") {
      const start = started.get(line.tests);
      if (start?.kind !== "tests-started") continue;
      rows.push({
        ...{ kind: "launch", at: start.at, launch: line.tests, ...same },
        ...{ activity: start.scope === "complete" ? "tests" : "check", scope: start.scope, why: "first" },
        ...{ tests: line.passed + line.failed, red: line.failed, duration_ms: line.duration_ms },
        ended: line.exit === null ? "no-result" : "answered",
      });
    } else if (line.kind === "judged")
      rows.push({ kind: "verdict", at: line.at, launches: line.launches, by: line.by, passed: line.passed });
    else if (line.kind === "accepted" && line.activity === "verification" && verdict)
      rows.push({
        ...{ kind: "verdict", at: line.at, launches: [run.accepted["light-work"]?.launch], by: line.launch },
        passed: verdict.passed,
        serious: verdict.findings.filter((one) => one.severity === "serious").length,
        noted: verdict.findings.filter((one) => one.severity === "noted").length,
        open: verdict.findings.filter((one) => one.status === "open").length,
      });
    else if (line.kind === "state")
      rows.push({
        ...{ kind: "state", at: line.at, of: line.of, name: created.id, from: line.from, to: line.to },
        ...{ phase: line.phase, why: line.why },
        ...(line.phase === "closing" ? { files_changed: run.changed?.count ?? 0 } : {}),
      });
  }
  return rows.map((row) => `${JSON.stringify(row)}\n`).join("");
}
