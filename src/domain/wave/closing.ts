// The closing of a wave (spec-02, section 6): each criterion is looked at again, whatever the runs said (WV-90).
import { commandsOfChecks, judgedHarmless, seenByCommand } from "../commands.ts";
import { afterReading } from "../document.ts";
import { isAgainst } from "../form.ts";
import { dropped, learning } from "../learn.ts";
import { LEARNING, type LineContent, type LineOf } from "../line.ts";
import { afterLaunch, launch, write } from "../loop.ts";
import type { Action } from "../run/decide.ts";
import type { Statement, Statements } from "../statements.ts";
import { lookUp, seenByTest, tests } from "../tests.ts";
import type { Results } from "./judge.ts";
import { awaited, moves, type State, type Wave } from "./state.ts";

/** What only a reader can see. */
export const byReading = (all: Statements["C"]) =>
  all.flatMap(({ id, text, see }) => ("read" in see ? [{ id, text, read: see.read }] : []));

/** What the tests show, then what is read, then the end. */
export function close(wave: Wave, results: Results): Action {
  if (wave.launch && !LEARNING.includes(wave.launch.started.activity)) return afterLaunch(wave, wave.launch);
  const C = wave.runs.length > 0 ? (results.objective?.statements.C ?? []) : [];
  // Once its knowledge is under way, the criteria are all answered.
  const next = C.length > 0 && (wave.knowledge ?? "barred") === "barred" ? look(wave, results, C) : null;
  if (next) return next;
  const learns = rationalise(wave, results, C);
  if (learns) return learns;
  const line = moves(wave, { to: "closed", why: "closed", result: resultOf(wave, C) });
  return makesCommit(wave) ? { do: "commit", line } : write(line);
}
/** The knowledge as a whole (spec-02, section 6, point 4): only if there is a commit to hold it (WV-95). */
function rationalise(wave: Wave, results: Results, C: Statements["C"]): Action | null {
  if (!makesCommit(wave) || wave.knowledge === "dropped" || wave.knowledge === "barred") return null;
  return learning(wave, results, {
    author: "knowledge",
    attempt: wave.earlier.knowledge ? wave.readings + 1 : 1,
    rework: { ...moves(wave, { to: "closing", why: "rework" }), phase: "retrospective" } as LineContent,
    checks: commandsOfChecks(C),
    over: (why) => (why === undefined ? null : write(dropped(why))),
  });
}

/** Without any commit of its runs, what is kept waits for the next one (WV-95). */
export const makesCommit = (work: State): boolean =>
  work.what === "run" ? work.committed : work.runs.some((one) => one.committed);

function look(wave: Wave, results: Results, C: Statements["C"]): Action | null {
  const left = C.find((one) => !wave.checks[one.id]);
  const not_observed = (why: string) =>
    left ? write(answered(left, "cannot-tell", `not looked at: ${why}`)) : null;
  // Nothing was put back: what is in the folder is not what the wave made (WV-50).
  if (!wave.runs_over) return not_observed("the wave stopped before the end of its runs");
  if (wave.unseen !== null) return not_observed(wave.unseen);
  const by_test = seenByTest(C);
  if (!wave.complete)
    return tests(
      wave,
      "complete",
      by_test.map((one) => one.name),
    );
  const test = lookUp(wave, by_test);
  if (test) return test;
  if (!wave.runs.some((one) => one.state === "done"))
    return not_observed("no run is done, and nothing has changed since the start");
  const command = commandsOfChecks(C).find((one) => !wave.checks[one.id]);
  if (command) {
    // Passing while nobody has accepted it, it proves nothing, as a test (WV-90).
    const met = isInVain(wave, results, command.id) ? "cannot-tell" : "yes";
    const answers = { met, unmet: "no", cannot: "cannot-tell" } as const;
    return seenByCommand(wave, command, judgedHarmless(results["review-analysis"]), answers);
  }
  const who = awaited(wave);
  if (who) return launch(wave, who, wave.readings + 1);
  const said = afterReading(wave, results, "review-observation");
  if (said && "again" in said) return write(moves(wave, { to: "closing", why: "rework" }));
  if (!left) return null;
  // Its reader was never satisfied: nobody knows (AG-23).
  const against = results["review-observation"]?.statements.F.find(
    (one) => isAgainst(one) && one.on === left.id,
  );
  if (against) return not_observed(`its reader refuses the answer: ${against.text}`);
  const answer = results.observation?.fields.answers.find((one) => one.check === left.id);
  if (!answer) throw new Error(`${left.id} has no answer`);
  return write(answered(left, answer.answer, `read: ${answer.place}`));
}

/** Its test passes, and yet every run that promised it was given up or not started: nobody has accepted this proof. */
export function isInVain(wave: Wave, results: Results, criterion: string): boolean {
  const { length } = notMade(wave, results, criterion);
  return length > 0 && length === promisedBy(results, criterion).length;
}
const promisedBy = ({ roadmap }: Results, criterion: string) =>
  (roadmap?.statements.r ?? []).filter((one) => one.from.includes(criterion)).map((one) => one.id);
/** The runs that promised it, and were given up or not started. */
export const notMade = ({ runs }: Wave, results: Results, criterion: string): string[] =>
  promisedBy(results, criterion).filter(
    (id) => !runs.some((one) => one.within?.run === id && one.state === "done"),
  );

/** "Not observed" counts as not true (spec-02, section 6). */
function resultOf({ checks }: Wave, C: Statements["C"]): LineOf<"state">["result"] {
  const count = C.filter((one) => checks[one.id] === "yes").length;
  if (count === 0) return "not-reached";
  return count === C.length ? "reached" : "partly";
}

const answered = (
  { id }: Statement<"C">,
  answer: LineOf<"checked">["answer"],
  proof: string,
): LineContent => ({ kind: "checked", check: id, answer, proof });
