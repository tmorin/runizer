// The page of a wave (CG-02), and what is said of it when it ends.
import {
  everyOne,
  isOver,
  type Line,
  missing,
  type Named,
  type Results,
  type Run,
  reached,
  STEPS,
  type Statement,
  type Wave,
} from "../domain/index.ts";
import { aroundOf, sourcesOf } from "./documents.ts";
import { afterwards, figures, leftBy, meanwhile, stateOf } from "./page.ts";
import { code, section, told } from "./words.ts";

export function pageOfWave(lines: readonly Line[], wave: Wave, results: Results): string {
  const { created } = wave;
  const { main } = created.repositories;
  const { noted, undone } = meanwhile(lines);
  // What a rework had not done again yet is shown as it was.
  const all: Results = { ...results.earlier, ...results };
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
  const found = [
    ...leftBy(all["review-analysis"]),
    ...leftBy(all["review-roadmap"]),
    ...leftBy(all["review-observation"]),
  ];
  const row = ({ id, text }: { id: string; text: string }) => `- ${id}. ${told(text)}`;
  const choices = [...(objective?.statements.D ?? []), ...(solution?.statements.D ?? [])];
  const others = STEPS.flatMap((step) => all[step]?.fields.other_needs ?? []);
  const [end, why] = endOf(wave);
  return [
    `# ${told(created.title)}`,
    `**${end}** ${told(why)}`,
    "",
    `Wave \`${created.id}\`, profile ${created.settings.profile}, with ${created.harness}. It looked at ${code(main.origin)} at ${main.commit}. ${commitsOf(wave)}`,
    ...section("What was asked", [`> ${told(created.need)}`]),
    ...section("Why it is so today", (cause?.statements.U ?? []).map(row)),
    ...section(
      "The way chosen",
      (solution?.statements.O ?? []).map(
        (one) =>
          `- ${one.id}, ${one.id === solution?.fields.chosen ? "**chosen**" : "set aside"}. ${told(one.text)}`,
      ),
    ),
    ...section("The runs, in order", runs(roadmap?.statements.r ?? [], wave)),
    ...section(
      "What must be true at the end",
      (objective?.statements.C ?? []).map((one) => {
        const seen = "test" in one.see ? `a test, ${code(one.see.test)}` : `reading ${code(one.see.read)}`;
        return `${row(one)}\n  - ${askedBy(one, all)}\n  - seen by: ${seen}\n  - today: ${told(one.today)}${TODAY[wave.today[one.id] ?? ""] ?? ""}${atTheEnd(one.id, wave, lines)}`;
      }),
    ),
    ...section(
      "To try by hand",
      (all.observation?.fields.to_try ?? []).map((one) => `- ${told(one)}`),
    ),
    ...section(
      "Around the change, asked by nobody",
      aroundOf(
        objective?.fields.around ?? [],
        [findings, cause, objective].flatMap((one) => one?.statements.E ?? []),
      ),
    ),
    ...section("Found by another agent who read all this, and left", found),
    ...section("Chosen without you, not confirmed", choices.map(row)),
    ...section(
      "Left out",
      (objective?.statements.X ?? []).map((one) => `${row(one)}: ${told(one.why)}`),
    ),
    ...section(
      "Met on the way, not done",
      others.map((one) => `- ${told(one.title)}: ${told(one.text)}`),
    ),
    // Before the objective, nothing else says what was understood; after it, each criterion gives the words asked.
    ...section("What was understood of the need", objective ? [] : (findings?.statements.N ?? []).map(row)),
    ...section(
      "Not seen, and why",
      (findings?.fields.not_observed ?? []).map((one) => `- ${told(one)}`),
    ),
    ...section("Left by an agent", left),
    ...section("Put back after an agent that had to change nothing", undone),
    ...section("Also", noted),
    ...section("Time and tokens", figures(lines)),
    ...section("To keep the work, or to drop it", afterwards(wave)),
  ].join("\n");
}

/** What the tests passed at the start said of a criterion. */
const TODAY: Record<string, string> = {
  "already-true": "; **already true**, the script saw this test pass",
  "not-yet": "; not yet, the script saw no test of this name pass",
};

/** What the closing saw of a criterion, and by whom (CG-CA). */
function atTheEnd(id: string, { checks, accepted, runs }: Wave, lines: readonly Line[]): string {
  const answer = checks[id];
  const line = lines.findLast((one) => one.kind === "checked" && one.check === id);
  if (!answer || line?.kind !== "checked") return "";
  const by = line.proof.startsWith("test: ")
    ? `by the script, in all the tests${runs.some((one) => one.committed) ? ", at the end" : " of the start: nothing is committed since"}`
    : line.proof.startsWith("read: ")
      ? `judged by an agent (${accepted.observation?.launch}), ${told(line.proof.replace("read: ", ""))}`
      : told(line.proof);
  return `\n  - at the end: **${SEEN[answer]}**, ${by}`;
}
const SEEN: Partial<Record<string, string>> = { yes: "true", no: "false", "cannot-tell": "not observed" };

/** How it ended, then why. */
export const endOf = (wave: Wave): [string, string] => {
  const { reason, state, result, unseen, complete, checks } = wave;
  if (state === "supervising") return ["Under way:", "its runs are made one after the other."];
  const those = (answer: string) => Object.keys(checks).filter((id) => checks[id] === answer);
  const [no, unknown] = [those("no"), those("cannot-tell")];
  const why = [
    reason,
    complete?.problem && `at the end, ${complete.problem}`,
    unseen,
    no.length > 0 && `false: ${no.join(", ")}`,
    unknown.length > 0 && `not observed: ${unknown.join(", ")}`,
  ].filter(Boolean);
  const how = { reached: "reached", partly: "partly reached", "not-reached": "not reached" }[
    result ?? "not-reached"
  ];
  return [`Closed, objective ${how}${why.length > 0 ? ":" : "."}`, why.join("; ")];
};

/** What git holds of it. */
export function commitsOf({ runs, created, state, not_closed_in_git }: Wave): string {
  const count = runs.filter((one) => one.committed).length;
  if (count === 0) return "Runizer committed nothing.";
  const closing = state === "closed" && !not_closed_in_git ? ", then that of the closing" : "";
  const of = count === 1 ? "the commit of one run" : `the commits of ${count} runs`;
  return `On the branch ${code(created.repositories.main.branch)}: ${of}${closing}.`;
}

function endOfRun(asked: Statement<"r">, wave: Wave, run: Run | undefined): string {
  const lost = isOver(wave) ? missing(wave, asked) : [];
  if (!run?.within) return lost.length > 0 ? `Not started: it needs ${lost.join(", ")}.` : "Not started.";
  const how = `${stateOf(run)} ${told(run.reason ?? "")}`.trim();
  return `${how}${/[.!?]$/.test(how) ? "" : "."} See [its page](runs/${run.within.run}/result.md).`;
}

function runs(all: readonly Statement<"r">[], wave: Wave): string[] {
  const each = all.map((run) => {
    const after = run.after.map((one) => `\n  - after ${told(one.run)}: ${told(one.why)}`);
    const why = run.not_light ? `: ${told(run.not_light)}` : "";
    const made = wave.runs.find((one) => one.within?.run === run.id);
    return `- ${run.id}. ${told(run.text)}\n  - ${endOfRun(run, wave, made)}\n  - for ${told(run.from.join(", ")) || "no criterion"}\n  - ${run.run_form}${why}${after.join("")}`;
  });
  if (each.length === 0) return [];
  return [
    "A run is one piece of work, whose result can be checked on its own. A light one is coded at once; a full one is designed and cut into tasks first. C1, C2… are in the next part.",
    "",
    ...each,
  ];
}

/** The words that a criterion comes from: of its own demands, or else of those behind its choices, which it names. */
function askedBy({ from }: Named, all: Results): string {
  const { N = [] } = all.findings?.statements ?? {};
  const words = (demands: typeof N) => demands.map((one) => `${one.id} ${sourcesOf(one)}`).join("; ");
  const own = N.filter((one) => from.includes(one.id));
  if (own.length > 0) return `asked by: ${words(own)}`;
  const every = STEPS.flatMap((step) => everyOne(all[step]?.statements));
  const behind = reached(from, (name) => every.find((one) => one.id === name)?.from ?? []);
  const through = words(N.filter((one) => behind.has(one.id)));
  return `not asked straight, but through ${told(from.join(", ")) || "nothing"}${through ? `: ${through}` : ""}`;
}
