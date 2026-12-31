// The page of the dashboard (CG-95): one HTML file, without any script, that loads nothing.
import {
  everyRun,
  goneRuns,
  isAsking,
  isOver,
  type Line,
  leadsTo,
  linesOf,
  moving,
  NO_RUN,
  nameOf,
  type Results,
  type Run,
  resultsOf,
  type State,
  type Statement,
  serving,
  stateOfCriterion,
  type Wave,
} from "../domain/index.ts";
import { proofAtTheEnd } from "./wave.ts";
import { shown } from "./words.ts";

/** What is already HTML. Every text goes through `el`, which makes it stay a text. */
interface Html {
  readonly html: string;
}
function el(tag: string, ...inside: readonly (Html | string)[]): Html {
  const said = inside.map((one) =>
    typeof one === "string"
      ? one.split("\n").map(shown).join("\n").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      : one.html,
  );
  return { html: `<${tag}>${said.join("")}</${tag}>` };
}
const list = (items: readonly Html[]): Html[] => (items.length > 0 ? [el("ul", ...items)] : []);
const part = (title: string, items: readonly Html[]): Html[] =>
  items.length > 0 ? [el("h2", title), ...list(items)] : [];

const HEAD = `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width">
<style>:root{color-scheme:light dark}body{font:15px/1.5 system-ui,sans-serif;max-width:60em;margin:1em auto;padding:0 1em}pre{white-space:pre-wrap}</style>
`;

/** `where`: the words of `status`, or of the end; `said`: the last lines, in those of `start`. */
export function pageOfDashboard(
  title: string,
  at: string,
  where: string,
  said: readonly string[],
  state: State | null,
  lines: readonly Line[],
): string {
  const body = [
    el("h1", title),
    el(
      "p",
      `As it was at ${at.slice(0, 10)} ${at.slice(11, 19)} UTC: the command runizer dashboard writes it again.`,
    ),
    el("pre", where),
    ...(state ? sectionsOf(state, lines, resultsOf) : []),
    ...(said.length > 0 ? [el("h2", "Last lines"), el("pre", said.join("\n"))] : []),
  ];
  return `${HEAD}${el("title", title).html}\n${body.map((one) => one.html).join("\n")}\n`;
}

/** The criteria, or for a run alone its demands (CG-CB), then the runs in order. */
export function sectionsOf(state: State, lines: readonly Line[], read: (state: State) => Results): Html[] {
  // What a rework had not done again yet is shown as it was.
  const whole = (one: State): Results => {
    const results = read(one);
    return { ...results.earlier, ...results };
  };
  const all = whole(state);
  if (state.what === "run")
    return [
      ...part("Demands", demands(state, all)),
      ...part("The run", [el("li", `${phaseOf(state)}`, ...tasksOf(state, all, lines))]),
    ];
  const begun = everyRun(state).map((run) => [run, whole(run)] as const);
  const C = all.objective?.statements.C ?? [];
  const moves = moving(state);
  const gone = goneRuns(state, all);
  const runs = (all.roadmap?.statements.r ?? []).map((one) => {
    const [run, its] = begun.find(([run]) => run.within?.run === one.id) ?? [];
    const where = run ? phaseOf(run) : gone.has(one.id) ? "will not be made" : "not started";
    const tasks = run && its && run === moves ? tasksOf(run, its, lines) : [];
    return el("li", `${one.id}, ${where}. ${one.text}`, ...tasks);
  });
  return [
    ...part(
      "Criteria",
      C.map((one) => criterion(one, state, all, begun, lines)),
    ),
    ...part("Runs, in order", runs),
  ];
}

const phaseOf = (run: Run): string => {
  if (run.state === "given-up") return `given up: ${run.reason}`;
  if (isAsking(run)) return "waits for an answer";
  if (run.state === "waiting") return "waits for a run added";
  return isOver(run) ? "done" : `in ${run.phase ?? "its start"}`;
};

/** Each check with what it answered, and what shows it. */
const checks = (run: Run, all: readonly Statement<"K">[]): Html[] =>
  all.map(({ id, see, text }) => {
    const proof =
      "test" in see
        ? `the test ${nameOf(see.test)}`
        : "command" in see
          ? `the command ${see.command}`
          : `reading ${see.read}`;
    return el("li", `${id} ${(run.checks[id] ?? "not answered").replace("-", " ")}, by ${proof}: ${text}`);
  });

function criterion(
  one: Statement<"C">,
  wave: Wave,
  all: Results,
  begun: readonly (readonly [Run, Results])[],
  lines: readonly Line[],
): Html {
  const promised = (all.roadmap?.statements.r ?? []).filter(({ from }) => from.includes(one.id));
  const by = promised.map(({ id }) => {
    const [run, its] = begun.find(([run]) => run.within?.run === id) ?? [];
    if (!run) return el("li", `${id}, not started`);
    const its_checks = its?.needs ? serving(its.needs, one) : [];
    return el("li", `${id}, ${phaseOf(run)}`, ...list(checks(run, its_checks)));
  });
  const faults = (all.faults ?? []).filter((fault) => fault.breaks.includes(one.id));
  const at_fault = faults.map(({ run, defect }) =>
    el("li", `at fault, seen at a closing: ${run ?? NO_RUN}, ${defect}`),
  );
  // What the closing answered, as soon as it did: before it, `checks` holds what was so before the work.
  const answered = ["yes", "no", "cannot-tell"].includes(wave.checks[one.id] ?? "");
  // `el` keeps it a text: the marks of markdown would be shown.
  const end = answered ? [el("li", `at the end: ${proofAtTheEnd(one, wave, lines, shown)}`)] : [];
  const seen =
    "test" in one.see
      ? `the test ${one.see.test}`
      : "command" in one.see
        ? `the command ${one.see.command}`
        : `reading ${one.see.read}`;
  return el(
    "li",
    el("strong", stateOfCriterion(one, wave, all, begun)),
    `: ${one.id}. ${one.text.replace(/\.$/, "")}. To be seen by ${seen}.`,
    ...list([...by, ...at_fault, ...end]),
  );
}

function demands(run: Run, { needs }: Results): Html[] {
  if (!needs) return [];
  const { N, FR, NFR, D, K } = needs.statements;
  return N.map(({ id, text }) => {
    const mine = K.filter((one) => leadsTo(one, [{ id, from: [] }], [...FR, ...NFR, ...D, ...K]));
    return el("li", `${id}. ${text}`, ...(mine.length > 0 ? list(checks(run, mine)) : [": no check"]));
  });
}

/** Those of the run that moves, and how many times each was asked. */
function tasksOf(run: Run, { planning }: Results, lines: readonly Line[]): Html[] {
  if (isOver(run)) return [];
  const own = linesOf(lines, run);
  const tasks = [...(planning?.statements.T ?? []), ...run.added].map(({ id, text }) => {
    const asked = own.filter((one) => one.kind === "state" && one.task === id && one.to === "running").length;
    const where = run.tasks[id] ? "passed" : run.task?.id === id ? "under way" : "not begun";
    const times = asked > 0 ? `, asked ${asked === 1 ? "once" : `${asked} times`}` : "";
    return el("li", `${id} ${where}${times}. ${text}`);
  });
  return list(tasks);
}
