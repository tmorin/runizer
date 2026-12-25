// The measures of a run alone or of a wave (spec-06, section 4): figures, and no word of anybody (CG-73).
import {
  type Activity,
  documentOf,
  type Line,
  type LineOf,
  type readingOf,
  type State,
} from "../domain/index.ts";

/** What each reader said, by its launch. */
export type Readings = ReadonlyMap<string, ReturnType<typeof readingOf>>;
/** What each reader judges. */
const judgedBy = (reader: Activity): readonly Activity[] => documentOf(reader)?.parts ?? ["light-work"];

/** Committed with the work, they cannot say how the run ends, which comes after. */
export function measuresOf(
  lines: readonly Line[],
  state: State,
  readings: Readings,
  harness_version: string | null,
): string {
  const { created } = state;
  const run = state.what === "run" ? state : null;
  const same = {
    ...{
      wave: created.id,
      ...(run ? { run: created.id } : {}),
      repository: "main",
      runner: "unnamed",
      runizer: created.runizer,
    },
    ...{ profile: created.settings.profile, ...(run ? { run_form: run.full ? "full" : "light" } : {}) },
  };
  const started = new Map<string, Line & (LineOf<"launch-started"> | LineOf<"tests-started">)>();
  const accepted = new Map<Activity, string>();
  const rows: object[] = [{ kind: "file", form: 1, of: created.id }];
  for (const line of lines) {
    if (line.kind === "launch-started") started.set(line.launch, line);
    else if (line.kind === "tests-started") started.set(line.tests, line);
    else if (line.kind === "launch-ended") {
      const start = started.get(line.launch);
      if (start?.kind !== "launch-started") continue;
      rows.push({
        ...{ kind: "launch", at: start.at, launch: line.launch, ...same, activity: start.activity },
        ...{ task: start.task, work: start.work },
        ...{ why: start.why, attempt: start.attempt, harness: created.harness, harness_version },
        ...{ size_wanted: start.size_wanted, size: start.size, effort: start.effort },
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
    else if (line.kind === "accepted") {
      accepted.set(line.activity, line.launch);
      const read = readings.get(line.launch);
      if (!read) continue;
      const of = (severity: string) => read.statements.filter((one) => one.severity === severity).length;
      rows.push({
        ...{ kind: "verdict", at: line.at },
        launches: judgedBy(line.activity).map((one) => accepted.get(one)),
        by: line.launch,
        ...{ passed: read.outcome === "pass", serious: of("serious"), noted: of("noted") },
        open: read.statements.filter((one) => one.status === "open").length,
      });
    } else if (line.kind === "state")
      rows.push({
        ...{
          kind: "state",
          at: line.at,
          of: line.of,
          name: line.task ? `${created.id}/${line.task}` : created.id,
          from: line.from,
          to: line.to,
        },
        ...{ phase: line.phase, step: line.step, why: line.why },
        ...(line.phase === "closing" ? { files_changed: run?.changed?.count ?? 0 } : {}),
      });
  }
  return rows.map((row) => `${JSON.stringify(row)}\n`).join("");
}
