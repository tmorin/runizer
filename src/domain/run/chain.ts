// What the script sees by itself in the plan of a run, before a reader is paid (spec-03, sections 2 to 4; CG-C1).
import { withoutAnswer } from "../around.ts";
import { askedSince, cited, type Seen, withoutEvidence } from "../evidence.ts";
import { ownWays } from "../form.ts";
import type { PLAN } from "../line.ts";
import { leadsTo, type Named, NO_DEMAND, nobodyAsked } from "../statements.ts";
import { nameOf, namesRefused, SPEAKABLE, seenByTest } from "../tests.ts";
import type { Returned } from "./judge.ts";
import type { Needs } from "./needs.ts";
import type { Planned } from "./plan.ts";
import { askedOf, notAsPromised, type Within } from "./within.ts";

export function refusedInPlan(
  activity: (typeof PLAN)[number],
  { needs, design, planning }: Returned,
  before: Returned,
  seen: Seen,
): string[] {
  if (activity === "needs") return needs ? inNeeds(needs, before.within, seen) : [];
  if (!before.needs) throw new Error(`a ${activity} without the needs`);
  if (activity === "design") return design ? inDesign(design, before.needs, seen) : [];
  if (!planning) return [];
  return [
    ...inPlanning(planning, before.needs, before.design, seen),
    ...unknownTests(planning.fields.partial, { ...before, planning }, seen),
  ];
}

/** A test that no pass knows, and that no check names, would never be found by its name (CG-A5). */
export function unknownTests(
  partial: readonly string[] = [],
  { needs, planning }: Returned,
  { tests }: Seen,
): string[] {
  const checks = seenByTest([...(needs?.statements.K ?? []), ...ownWays(planning?.statements.T ?? [])]).map(
    (one) => one.name,
  );
  return partial.flatMap((one) => {
    const name = nameOf(one);
    const said = `fields.partial: ${JSON.stringify(one)}:`;
    if (!SPEAKABLE.test(name))
      return [`${said} no command may be given this name: leave it out, and say an effect that is wide`];
    return !tests || tests.includes(name) || checks.includes(name)
      ? []
      : [
          `${said} no pass of the tests knows it: "<file> › <name>", its name being whole, as the report writes it. A new test is here only if a check names it`,
        ];
  });
}

/** From the need to the proof: those of a run alone start from the need, those of a run of a wave from its criteria. */
function inNeeds(needs: Needs, within: Within | undefined, seen: Seen): string[] {
  const { statements, fields } = needs;
  const { N, E, FR, NFR, K, X, D } = statements;
  const cites = (from: readonly Named[], id: string) => from.some((one) => one.from.includes(id));
  const required = [...FR, ...NFR];
  const asked = [
    ...(within ? [...askedOf(within), ...E.filter((one) => askedSince(one, seen))] : N),
    ...cited(seen),
  ];
  return [
    ...(within ? notAsPromised(within, needs) : N.length === 0 ? [NO_DEMAND] : []),
    ...withoutEvidence(statements, seen),
    ...[...required, ...K]
      .filter((one) => !leadsTo(one, [...asked, ...D], [...required, ...K]))
      .map((one) => nobodyAsked(one)),
    ...namesRefused(K),
    ...closedIn("fields", fields.files, seen),
    ...(K.length === 0 ? ["no check (K): nothing would say that it is done"] : []),
    ...(within ? [] : N)
      .filter((one) => !cites([...required, ...K, ...X], one.id))
      .map((one) => `${one.id}: no requirement, check nor exclusion answers this demand`),
    ...required
      .filter((one) => !cites(K, one.id))
      .map((one) => `${one.id}: no check answers this requirement`),
    ...(within
      ? []
      : withoutAnswer(
          fields.around,
          [...required, ...E, ...X],
          "a requirement, a fact (E) or an exclusion (X)",
        )),
  ];
}

/** Every check is answered by the approach (RN-20). */
function inDesign(
  { statements, fields: { answers, architecture_document: document, items_false = [] } }: Planned<"design">,
  { statements: { K } }: Needs,
  seen: Seen,
): string[] {
  return [
    ...withoutEvidence(statements, seen),
    ...K.filter(({ id }) => answers.filter((one) => one.check === id).length !== 1).map(
      ({ id }) => `fields.answers: ${id} must be answered, once`,
    ),
    ...unknownChecks(
      answers.map((one) => one.check),
      K,
    ).map((one) => `fields.answers: ${one}`),
    ...unknownItems("fields.items_false", items_false, seen),
    // Seen here: the planning could not correct it.
    ...(document && (seen.closed(document) || seen.textOf(document) === undefined)
      ? [
          `fields.architecture_document: ${document}: one text of the project, by its path alone and outside the knowledge, or null`,
        ]
      : []),
  ];
}

/** Tasks in an order that can be followed, which touch nothing that is closed to them (RN-25, RN-30). */
function inPlanning(
  { statements: { T, I } }: Planned<"planning">,
  { statements: { K } }: Needs,
  design: Returned["design"],
  seen: Seen,
): string[] {
  const document = design?.fields.architecture_document;
  return [
    ...(T.length + I.length === 0 ? ["no task (T)"] : []),
    ...I.flatMap(({ id, from }, place) => {
      const mine = K.filter((one) => from.includes(one.id));
      return [
        ...(mine.length > 0 ? [] : [`${id}: from: names a check (K) that it makes true, seen by a command`]),
        ...mine
          .filter(({ see }) => !("command" in see))
          .map((one) => `${id}: from: ${one.id} is seen by no command: nothing else can look at what it did`),
        ...mine
          .filter((one) => I.slice(0, place).some((other) => other.from.includes(one.id)))
          .map((one) => `${id}: from: ${one.id} is that of an action before it: one action for a check`),
      ];
    }),
    ...T.flatMap(({ id, check }) =>
      I.filter(({ from }) => "length" in check && from.some((name) => check.includes(name))).map(
        (one) => `${id}: check: only ${one.id} makes it true, after all the tasks`,
      ),
    ),
    ...T.flatMap(({ id, after, check, files, items = [] }, place) => [
      ...unknownItems(`${id}: items`, items, seen),
      ...after
        .filter((name) => !T.slice(0, place).some((one) => one.id === name))
        .map((name) => `${id}: after: ${name} is not a task listed before it`),
      ...("length" in check ? unknownChecks(check, K).map((one) => `${id}: check: ${one}`) : []),
      ...closedIn(id, files, seen),
    ]),
    ...(document && !T.some(({ files }) => files.includes(document))
      ? [`no task changes ${document}, which the design says to change`]
      : []),
  ];
}

const closedIn = (where: string, files: readonly string[], seen: Seen): string[] =>
  files
    .filter(seen.closed)
    .map(
      (path) => `${where}: files: ${path} sets up Runizer or a harness, or is knowledge: no run may touch it`,
    );

const unknownItems = (where: string, names: readonly string[], { items }: Seen): string[] =>
  names
    .filter((name) => !items.some((one) => one.id === name))
    .map((name) => `${where}: ${name} is not an item of knowledge, by its name in the index`);

const unknownChecks = (names: readonly string[], K: readonly Named[]): string[] =>
  names
    .filter((name) => !K.some((one) => one.id === name))
    .map((name) => `${name} is not a check of the needs; those are: ${K.map((one) => one.id).join(", ")}`);
