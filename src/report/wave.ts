// The page of a wave (CG-02), and what is said of it when it ends.
import {
  begunOn,
  cutFrom,
  doubts,
  everyOne,
  faultsLeft,
  faultText,
  filedOfRun,
  filedOfWave,
  inAdvance,
  isOver,
  isRefused,
  isSame,
  type Line,
  lastSeen,
  leftRed,
  linesOf,
  missing,
  type Named,
  NO_RUN,
  notedIn,
  notRun,
  partName,
  passOf,
  type Results,
  type Run,
  reached,
  STEPS,
  type Statement,
  type Statements,
  serving,
  shortly,
  stateOfCriterion,
  type Wave,
  WHY_REFUSED,
  whyNotAdded,
  workOf,
} from "../domain/index.ts";
import { aroundOf, choices, chosenIn, factsOf, sourcesOf } from "./documents.ts";
import {
  afterwards,
  deedSaid,
  directionsOf,
  figures,
  filedRow,
  knowledgeSaid,
  meanwhile,
  stateOf,
  toRun,
  unproven,
} from "./page.ts";
import { readingsIn } from "./readings.ts";
import { alreadySo, debtSaid, missedSaid, searchOf, slowestSaid, timeSaid } from "./suites.ts";
import { code, section, told } from "./words.ts";

/** A run that has begun, with what its agents returned. */
type Made = readonly (readonly [Run, Results])[];

export function pageOfWave(lines: readonly Line[], wave: Wave, results: Results, begun: Made): string {
  const { created } = wave;
  const { main } = created.repositories;
  const { noted, undone } = meanwhile(lines);
  // What a rework had not done again yet is shown as it was.
  const all: Results = { ...results.earlier, ...results };
  const made = begun.map(([run, its]) => [run, { ...its.earlier, ...its }] as const);
  const ofRuns = new Set(made.flatMap(([run]) => linesOf(lines, run)));
  const { findings, cause, objective, solution, roadmap } = all;
  // Once the project went elsewhere, nothing is put back (CG-14).
  const first = lines.findIndex((one) => one.kind === "state" && one.run);
  const left = lines
    .slice(0, first < 0 ? undefined : first)
    .flatMap((one) =>
      one.kind === "changed" && one.count > 0 && !one.undone
        ? [`- ${one.launch}: ${one.files.map((file) => code(file.path)).join(", ")}`]
        : [],
    );
  const row = ({ id, text }: { id: string; text: string }) => `- ${id}. ${told(text)}`;
  const chosen = [...(objective?.statements.D ?? []), ...(solution?.statements.D ?? [])];
  const { C = [], X = [] } = objective?.statements ?? {};
  const of = (said: (run: Run, its: Results, folder: string) => string) =>
    made.flatMap(([run, its]) => {
      const id = nameOfRun(run);
      const words = said(run, its, `runs/${id}/`);
      return words ? [`- ${toRun(id)}: ${words}`] : [];
    });
  const found = [
    ...readingsIn(lines.filter((one) => !ofRuns.has(one))),
    ...of((_, its) => {
      const count = [its["review-plan"]?.statements.F, its.verdict?.findings]
        .flatMap((one) => one ?? [])
        .filter((one) => one.status === "open").length;
      return count > 0 ? `${count} not acted on, told on its page` : "";
    }),
  ];
  const missingLinks = objective ? doubts(all, created.need, wave.today).map((one) => `- ${told(one)}`) : [];
  const ofWave = filedOfWave(wave, all);
  // What is still to reach comes last.
  const others = [
    ...ofWave.filter((one) => one.why !== "missing").map((one) => filedRow(one)),
    ...made.flatMap(([run, results]) =>
      filedOfRun(run, results).map((one) => filedRow(one, `${toRun(nameOfRun(run))}, `)),
    ),
    ...ofWave.filter((one) => one.why === "missing").map((one) => filedRow(one)),
  ];
  const [end, why] = endOf(wave);
  // Before its closing, the wave keeps what its last run done showed.
  const kept = (["closing", "closed"].includes(wave.state) ? wave.complete : null) ?? passOf(wave);
  return [
    `# ${told(created.title)}`,
    `**${end}** ${told(why)}`.trim(),
    ...debtSaid(wave).flatMap((one) => (one ? ["", one] : [])),
    ...(X.length > 0
      ? [
          "",
          `**Left out of the need:** ${X.map((one) => `${one.id}, ${told(one.text)}`.replace(/\.$/, "")).join("; ")}.`,
        ]
      : []),
    "",
    `Wave \`${created.id}\`, profile ${created.settings.profile}, with ${created.harness}. It looked at ${code(main.origin)} at ${main.commit}. ${commitsOf(wave)}`,
    ...section("What was asked", [`> ${told(created.need)}`]),
    ...section(
      "What must be true at the end",
      C.map((one) => criterion(one, all, wave, made, lines)),
    ),
    ...section("Not proven by a test, in the runs done", notProven(made)),
    ...section(
      "Time of the tests",
      [timeSaid, slowestSaid]
        .flatMap((said) => said(lines, undefined, kept?.tests) ?? [])
        .flatMap((one, index) => (index === 0 ? [one] : ["", one])),
    ),
    ...section(
      "To try by hand",
      (all.observation?.fields.to_try ?? []).map((one) => `- ${told(one)}`),
    ),
    ...section("Why it was so when the work began", (cause?.statements.U ?? []).map(row)),
    ...section(
      "The way chosen",
      (solution?.statements.O ?? []).map(
        (one) =>
          `- ${one.id}, ${one.id === solution?.fields.chosen ? "**chosen**" : "set aside"}. ${told(one.text)}`,
      ),
    ),
    ...section("The runs, in order", runs(roadmap?.statements, wave, made)),
    ...section("Changes of the plan", planChanged(wave, all, made)),
    ...section("Around the change, asked by nobody", aroundOf(objective?.fields.around ?? [])),
    ...section("Where it did not pass, and the direction taken", directionsOf(wave)),
    ...section("Refused on the way, and noted by the readers", found),
    ...section("Links that are missing between all this, seen by the script", missingLinks),
    ...section("Chosen without you, not confirmed", [
      ...choices(chosen),
      ...of((run, its, folder) => chosenIn(run, its, folder).join(", ")),
    ]),
    ...section(
      "Left out of the need, and why",
      X.map((one) => `- ${one.id}. ${told(one.why)}`),
    ),
    ...section("Met on the way, not done when it was said", others),
    // Before the objective, nothing else says what was understood; after it, each criterion gives the words asked.
    ...section("What was understood of the need", objective ? [] : (findings?.statements.N ?? []).map(row)),
    ...section(
      "Not seen when the work began, and why",
      (findings?.fields.not_observed ?? []).map((one) => `- ${told(one)}`),
    ),
    ...section("Knowledge", [
      // Those of each run, then what the closing made of the whole.
      ...made.flatMap(([run, its]) =>
        knowledgeSaid(linesOf(lines, run), run, its).map((one) => `- ${run.within?.run}, ${one.slice(2)}`),
      ),
      ...knowledgeSaid(
        lines.filter((one) => !ofRuns.has(one)),
        wave,
        all,
      ),
    ]),
    ...section("Facts", factsOf(STEPS.flatMap((step) => all[step]?.statements.E ?? []))),
    ...missedSaid(lines),
    ...alreadySo(wave, leftRed(wave)),
    ...section("Red before the work, and repaired", repaired(wave)),
    ...searchOf(wave, all),
    ...section("Left by an agent", left),
    ...section("Put back after an agent that had to change nothing, or was stopped", undone),
    ...section("Also", noted),
    ...section("Time and tokens", figures(lines, "run")),
    ...section("To keep the work, or to drop it", afterwards(wave, lines)),
    "",
  ].join("\n");
}

const nameOfRun = ({ within }: Run): string => within?.run ?? "";

/** Its state at the end, where it comes from, what shows it, and the runs that promised it, each with its checks (CG-CA). */
function criterion(
  one: Statement<"C">,
  all: Results,
  wave: Wave,
  made: Made,
  lines: readonly Line[],
): string {
  const promised = (all.roadmap?.statements.r ?? []).filter(({ from }) => from.includes(one.id));
  const by = promised.map(({ id }) => {
    const [run, its] = made.find(([run]) => nameOfRun(run) === id) ?? [];
    if (!run) return `promised by ${id}, not started`;
    const checks = its?.needs ? serving(its.needs, one) : [];
    const each = checks.map(
      (check) => `${check.id} ${(run.checks[check.id] ?? "not answered").replace("-", " ")}`,
    );
    return `promised by ${toRun(id)}, ${run.state.replace("-", " ")}: ${each.join(", ") || "no check"}`;
  });
  const seen =
    "test" in one.see
      ? `the test ${code(one.see.test)}`
      : "command" in one.see
        ? `the command ${code(one.see.command)}`
        : `reading ${code(one.see.read)}`;
  const answer = wave.checks[one.id];
  return [
    `- ${one.id}, **${stateOfCriterion(one, wave, all, made)}**. ${told(one.text)}`,
    askedBy(one, all),
    `to be seen by ${seen}`,
    `before: ${told(one.today)}${TODAY[wave.today[one.id] ?? ""] ?? ""}`,
    ...by,
    ...(all.faults ?? [])
      .filter((fault) => fault.breaks.includes(one.id))
      .map(
        (fault) =>
          `at fault, seen at a closing: ${fault.run ? toRun(fault.run) : NO_RUN}, ${told(fault.defect)}`,
      ),
    ...(answer ? [`at the end: ${proofAtTheEnd(one, wave, lines)}`] : []),
  ].join("\n  - ");
}
/** What the tests passed at the start said of a criterion. */
const TODAY: Record<string, string> = {
  "already-true": "; **already true**, the script saw this test pass",
  "not-yet": "; not yet, the script saw no test of this name pass",
};

/** Seen by the script, or judged by an agent (CG-CA). */
export function proofAtTheEnd(
  { id }: Named,
  { checks, accepted, runs, complete }: Wave,
  lines: readonly Line[],
  say = told,
): string {
  const line = lines.findLast((one) => one.kind === "checked" && one.check === id);
  const proof = line?.kind === "checked" ? line.proof : "";
  if (proof.startsWith("test: ")) {
    const said =
      { yes: "saw it pass", no: "did not see it pass" }[String(checks[id])] ?? "saw no test at all";
    const when = runs.some((one) => one.committed) ? "" : " of the start: nothing is committed since";
    return `the script ${said}, ${complete ? `among all the tests${when}` : "run alone, by its name"}`;
  }
  if (proof.startsWith("command: ")) {
    const said = checks[id] === "yes" ? "saw it give" : "did not see it give";
    return `the script ran the command ${say(proof.slice("command: ".length))}, and ${said} what was announced`;
  }
  return proof.startsWith("read: ")
    ? `judged by an agent (${accepted.observation?.launch}), and by the one that read it (${accepted["review-observation"]?.launch}), ${say(proof.replace("read: ", ""))}`
    : say(proof);
}

/** What rests on the word of an agent (CG-C2). Each criterion says it for itself. */
const notProven = (made: Made): string[] =>
  made.flatMap(([run, { needs }]) =>
    run.state === "done" ? unproven(run, needs).map((one) => `- ${toRun(nameOfRun(run))}: ${told(one)}`) : [],
  );

const repaired = ({ runs }: Wave): string[] =>
  runs.flatMap((run) =>
    run.state === "done"
      ? (lastSeen(run)?.fixed ?? []).map((one) => `- ${code(one)}, by ${toRun(nameOfRun(run))}`)
      : [],
  );

/** How it ended, then why. */
export const endOf = (wave: Wave): [string, string] => {
  const { reason, state, result, unseen, complete, checks } = wave;
  if (state === "supervising") return ["Under way:", "its runs are made one after the other."];
  const those = (answer: string) => Object.keys(checks).filter((id) => checks[id] === answer);
  const [yes, no, unknown] = [those("yes"), those("no"), those("cannot-tell")];
  const why = [
    result === "partly" && `${yes.join(", ")} confirmed`,
    reason,
    complete?.problem && `at the end, ${complete.problem}`,
    unseen,
    no.length > 0 && `not true: ${no.join(", ")}`,
    unknown.length > 0 && `not observed: ${unknown.join(", ")}`,
  ].filter(Boolean);
  const how = { reached: "reached", partly: "partly reached", "not-reached": "not reached" }[
    result ?? "not-reached"
  ];
  return [`Closed, objective ${how}${why.length > 0 ? ":" : "."}`, why.join("; ")];
};

/** What git holds of it. */
export function commitsOf({ runs, created, state, closing_commit }: Wave): string {
  const count = runs.filter((one) => one.committed).length;
  if (count === 0) return "Runizer committed nothing.";
  const closing = state === "closed" && closing_commit !== "refused" ? ", then that of the closing" : "";
  const of = count === 1 ? "the commit of one run" : `the commits of ${count} runs`;
  return `On the branch ${code(created.repositories.main.branch)}: ${of}${closing}.`;
}

function endOfRun(asked: Statement<"r">, wave: Wave, run: Run | undefined): string {
  if (isRefused(wave, asked.id)) return `Given up before it began: ${WHY_REFUSED}.`;
  const lost = isOver(wave) ? missing(wave, asked) : [];
  if (!run?.within) return lost.length > 0 ? `Not started: it needs ${lost.join(", ")}.` : "Not started.";
  const how = `${stateOf(run)} ${told(shortly(run.reason ?? ""))}`.trim();
  const kept = run.kept_in ? ` What it made is kept in ${told(run.kept_in)}.` : "";
  return `${how}${/[.!?…]$/.test(how) ? "" : "."} See ${toRun(run.within.run)}.${kept}`;
}

/** What it ends with, and what the human said of it before the first run (WV-44); then, its own page says it. */
const actionOf = (one: Statement<"I">, wave: Wave, run: Run | undefined): string => {
  // Said of a run cut since, and left out by its plan, it is told all the same.
  const named = one.from.flatMap((name) => [name, cutFrom(name)]);
  const asked = wave.answers.find(
    ({ opened }) => named.includes(opened.run) && opened.action && isSame(opened.action, one),
  );
  const said = asked
    ? `${asked.closed?.option === "yes" ? "allowed once" : "refused"} by the human (${asked.opened.question}${asked.closed?.words ? `: “${told(asked.closed.words)}”` : ""})`
    : inAdvance(wave, one) === "allow"
      ? "allowed by the settings"
      : "not asked";
  const idle = run && notRun(run).find(({ deed }) => isSame(deed.action, one));
  const then = idle ? `, and not run: ${idle.why}` : "";
  return `\n  - ends with what cannot be undone, **${said}${then}**: ${told(one.text)}, on ${told(one.target)}: ${code(one.command)}. No other way: ${told(one.other_way)}`;
};

function runs({ r: all = [], I = [] }: Partial<Statements> = {}, wave: Wave, made: Made): string[] {
  const each = all.map((run) => {
    const after = run.after.map((one) => `\n  - after ${told(one.run)}: ${told(one.why)}`);
    const [begun, its] = made.find(([one]) => nameOfRun(one) === run.id) ?? [];
    const acts = I.filter((one) => one.from.includes(run.id)).map((one) => actionOf(one, wave, begun));
    const deeds = (begun ? begunOn(begun) : []).map((one) => `\n  ${deedSaid(one)}`);
    const why = run.not_light ? `: ${told(run.not_light)}` : "";
    const subject = begun?.committed && its ? workOf(its)?.fields.subject : null;
    const commit = subject ? `\n  - its commit: ${told(subject)}` : "";
    return `- ${run.id}. ${told(run.text)}\n  - ${endOfRun(run, wave, begun)}${commit}\n  - for ${told(run.from.join(", ")) || "no criterion"}\n  - ${begun?.full ? "full" : run.run_form}${why}${after.join("")}${[...acts, ...deeds].join("")}`;
  });
  if (each.length === 0) return [];
  return [
    "A run is one piece of work, whose result can be checked on its own. A light one is coded at once; a full one is designed and cut into tasks first. C1, C2… are said above.",
    "",
    ...each,
  ];
}

/** The runs cut in parts or not, then those added, and those that were not (WV-64). Until then, the plan was the roadmap without them. */
function planChanged(wave: Wave, all: Results, made: Made): string[] {
  const not = faultsLeft(all).flatMap((one) => {
    const why = whyNotAdded(wave, all, one);
    return why ? [`- ${told(faultText(one))}: no run added, ${told(why)}`] : [];
  });
  const red = leftRed(wave).map(
    (one) => `- ${code(one)}, broken by a finished run: no run could be added to repair it`,
  );
  const cut = made.flatMap(([run, its]) => {
    const parts = its.needs?.fields.parts ?? [];
    const names = parts.map((_, index) => partName(nameOfRun(run), index));
    if (run.state !== "split")
      return run.uncut
        ? [
            `- ${toRun(nameOfRun(run))} goes on whole: its needs gave ${parts.length} parts, and another agent refused. ${told(notedIn(run.uncut).join("; "))}`,
          ]
        : [];
    const each = parts.map((one, index) => `\n  - ${names[index]}: ${told(one.text)}. ${told(one.why)}`);
    return [
      `- **${toRun(nameOfRun(run))} cut in ${names.join(", ")},** before any code: each could be kept if the next ones were given up.${each.join("")}`,
    ];
  });
  return [
    ...cut,
    ...red,
    ...wave.added.map((one) => `- **${one.id} added,** before all that was left. ${told(one.text)}`),
    ...not,
  ];
}

/** The words that a criterion comes from: of its own demands, or else of those behind its choices, which it names. */
function askedBy({ from }: Named, all: Results): string {
  const { N = [] } = all.findings?.statements ?? {};
  const words = (demands: typeof N) => demands.map((one) => `${one.id} ${sourcesOf(one)}`).join("; ");
  const own = N.filter((one) => from.includes(one.id));
  if (own.length > 0) {
    const others = from.filter((name) => !own.some((one) => one.id === name));
    return `asked by: ${words(own)}${others.length > 0 ? `; and comes from ${told(others.join(", "))}` : ""}`;
  }
  const every = STEPS.flatMap((step) => everyOne(all[step]?.statements));
  const behind = reached(from, (name) => every.find((one) => one.id === name)?.from ?? []);
  const through = words(N.filter((one) => behind.has(one.id)));
  return `not asked straight, but through ${told(from.join(", ")) || "nothing"}${through ? `: ${through}` : ""}`;
}
