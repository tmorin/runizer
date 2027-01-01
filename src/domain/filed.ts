// The needs found on the way, and what a wave did not reach: each one is a file from which a new work starts (CG-09).
import { shortly } from "./form.ts";
import { KNOWLEDGE } from "./knowledge.ts";
import { itemOf, loosening, proposal, slugOf } from "./learn.ts";
import { STEPS } from "./line.ts";
import type { Run } from "./run/state.ts";
import { workOf } from "./run/tasks.ts";
import type { Statements } from "./statements.ts";
import { faultsLeft, faultText, leftRed, whyNotAdded } from "./wave/added.ts";
import type { Results } from "./wave/judge.ts";
import type { Wave } from "./wave/state.ts";

export interface Filed {
  readonly name: string;
  readonly why: "found-on-the-way" | "put-aside" | "missing" | "rule-proposed" | "late-defect";
  readonly from: string;
  readonly title: string;
  readonly text: string;
}

/** The same for the same words, so that nothing is filed twice after a stop. */
function filed(from: string, why: Filed["why"], title: string, text: string): Filed {
  let hash = 0;
  for (const one of `${from}\n${title}\n${text}`) hash = (hash * 31 + (one.codePointAt(0) ?? 0)) % 65521;
  // By letters, never inside one.
  const slug = [...slugOf(title)].slice(0, 40).join("") || "need";
  const name = `${from.slice(0, 8)}-${slug}-${hash.toString(16).padStart(4, "0")}`;
  return { name, why, from, title, text };
}

const found = (
  from: string,
  parts: readonly ({ readonly fields: object; readonly statements: Pick<Statements, "X"> } | undefined)[],
): Filed[] =>
  parts.flatMap((part) => {
    const { other_needs = [] } = (part?.fields ?? {}) as { other_needs?: { title: string; text: string }[] };
    // Named by what is left out, it was asked: it is not met on the way (WV-24).
    const aside = (part?.statements.X ?? []).map((one) => one.need);
    return other_needs.map((one) =>
      filed(from, aside.includes(one.title) ? "put-aside" : "found-on-the-way", one.title, one.text),
    );
  });

/** What a reader said to loosen a protection (WV-94). */
const loose = (from: string, results: Results): Filed[] =>
  loosening(results).map((one) => {
    const title = one.do === "add" ? one.title : `${one.do} ${itemOf(one)}`;
    const LOOSE = "It loosens a protection: it was not written.";
    const text =
      one.do === "add" || one.do === "correct"
        ? `${proposal(one)}\n${LOOSE} \`runizer start\` with this file asks for your yes, and writes the text above as it is then.`
        : `${LOOSE} Only the human may, by hand, in \`${one.do === "correct-document" ? one.document : `${KNOWLEDGE}/`}\`.\n\n${JSON.stringify(one)}`;
    return filed(from, "rule-proposed", title, text);
  });

export function filedOfRun({ created, within }: Run, results: Results): Filed[] {
  // What a rework had not done again yet is still met.
  const { needs, design, planning, ...its }: Results = { ...results.earlier, ...results };
  const from = within ? `${within.wave}-${within.run}` : created.id;
  return [...found(from, [needs, design, planning, workOf(its), its.retrospective]), ...loose(from, results)];
}

/** What its steps met, and, once it is closed, what it did not reach (WV-24, WV-92). */
export function filedOfWave(wave: Wave, results: Results): Filed[] {
  const { created, state, checks } = wave;
  const met = [
    ...found(
      created.id,
      STEPS.map((step) => results[step]),
    ),
    ...loose(created.id, results),
  ];
  const left =
    state === "closed"
      ? (results.objective?.statements.C ?? []).filter((one) => checks[one.id] !== "yes")
      : [];
  if (state !== "closed") return met;
  const faults = faultsLeft(results);
  // One that leaves a criterion false is told with it, below.
  const late = faults
    .filter((one) => one.run !== null && !left.some(({ id }) => one.breaks.includes(id)))
    .map((one) =>
      filed(
        created.id,
        "late-defect",
        `Defect of ${one.run}: ${shortly(one.defect, 60)}`,
        `${faultText(one)}. Not repaired by the wave: ${whyNotAdded(wave, results, one) ?? "it stopped before"}.`,
      ),
    );
  const red = leftRed(wave);
  if (red.length > 0) {
    const text = `A finished run of this wave broke these tests, and no run could be added to repair them: ${red.join(", ")}.`;
    late.push(filed(created.id, "late-defect", `Tests broken: ${shortly(red.join(", "), 60)}`, text));
  }
  if (left.length === 0) return [...met, ...late];
  const why = (id: string) =>
    faults.filter((one) => one.breaks.includes(id)).map((one) => `\n  At fault, ${faultText(one)}`);
  const text = left.map((one) => `- ${one.text}${why(one.id).join("")}`).join("\n");
  return [
    ...[...met, ...late],
    filed(created.id, "missing", `Still to reach: ${created.need.slice(0, 60)}`, text),
  ];
}
