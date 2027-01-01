// The conditions to start a wave or a run alone (WV-02, CG-B6): all the problems at once, or the first line of its journal.
import { JOURNAL_FORM, type LineOf, LOCAL, LONGEST_NEED, type SettingsRead } from "../line.ts";
import type { Size } from "../model.ts";
import { type Problem, Refusal } from "../refusal.ts";
import { VERSION } from "../version.ts";

/** A harness installed on the machine, as its adapter sees it. */
export interface Harness {
  readonly name: string;
  readonly version: string;
  /** Runizer was launched from inside it. */
  readonly around: boolean;
  /** The model that it gives for each size (HA-30). */
  readonly models: Readonly<Record<Size, string>>;
}

/** What was seen before a start. */
export interface Seen {
  readonly platform: string;
  readonly node: string;
  readonly place: string;
  readonly top: string | null;
  readonly branch: string | null;
  readonly commit: string | null;
  readonly changed: readonly string[];
  readonly unknown: readonly string[];
  /** With `exit: push`, if there is somewhere to push: its hash. */
  readonly push_to?: string;
  readonly author: boolean;
  readonly local_not_ours: boolean;
  /** What no restore point can hold: other repositories inside, names that are not UTF-8. */
  readonly out_of_reach: readonly string[];
  readonly settings: SettingsRead | null;
  readonly settings_problems: readonly Problem[];
  readonly test_remembered?: boolean;
  /** What the last work left of these tests (FM-55). */
  readonly tests?: LineOf<"created">["tests"];
  readonly harnesses: readonly Harness[];
  readonly known_harnesses: readonly string[];
  /** A wave or a run that is not over in this folder: its name, and where it is. */
  readonly under_way: {
    readonly id: string;
    readonly where: string;
    readonly moves: boolean;
    readonly over: boolean;
  } | null;
}

export interface Asked {
  readonly what: LineOf<"created">["what"];
  readonly need: string;
  readonly title: string | null;
  readonly cost: number | null;
}

/** `today` and `chance` are given: this piece knows neither the clock nor chance (DR-02). */
export function acceptStart(
  asked: Asked & { readonly need_filed?: true },
  seen: Seen,
  today: string,
  chance: string,
): Omit<LineOf<"created">, "files"> {
  const problems: Problem[] = [];
  const problem = (found: string, type_this?: string) =>
    problems.push(type_this === undefined ? { found } : { found, type_this });

  if (seen.platform !== "linux")
    throw new Refusal("CG-B0", [{ found: `Runizer works on Linux only, not on ${seen.platform}` }]);
  if (Number(seen.node.split(".")[0]) < 24) problem(`Node ${seen.node} is too old`, "Install Node 26");
  if (asked.need.trim() === "")
    problem("The need is empty", `runizer start ${asked.what === "run" ? "--run " : ""}"<what you need>"`);
  if (asked.need.length > LONGEST_NEED)
    problem(
      `The need is ${asked.need.length} characters long, ${LONGEST_NEED} at most`,
      "Put the details in a file of the project, and name it in the need",
    );
  if (seen.top === null) {
    problem(`${seen.place} is not in a project followed by git`, "git init, then a first commit");
    throw new Refusal("CG-B6", problems);
  }
  if (seen.local_not_ours) throw notOurs(problems);
  if (seen.under_way) throw new Refusal("CG-06", [...problems, underWay(seen.under_way)]);
  if (seen.commit === null)
    problem("The project has no commit yet", 'git add <files> && git commit -m "First commit"');
  if (seen.branch === null) problem("The project is on no branch", "git switch -c <name>");
  if (seen.changed.length > 0)
    problem(
      `Changes not committed: ${seen.changed.join(", ")}`,
      "Commit them, or put them aside with git stash",
    );
  if (!seen.author)
    problem(
      "Git does not know who makes the commits",
      'git config user.name "<name>" && git config user.email "<address>"',
    );
  if (seen.out_of_reach.length > 0)
    problem(
      `Nothing here can be put back as it was: ${seen.out_of_reach.slice(0, 10).join(", ")}`,
      "Another repository inside this one: add it to .gitignore. A name that is not UTF-8: rename it. A file that you may not read: change its rights, or add it to .gitignore. A change hidden from git: git update-index --no-skip-worktree --no-assume-unchanged <file>, then commit it or put it aside",
    );
  problems.push(...seen.settings_problems);
  const unknown = Object.keys(seen.settings?.models ?? {}).filter(
    (one) => !seen.known_harnesses.includes(one),
  );
  if (unknown.length > 0)
    problem(
      `models: the harness ${unknown.join(", ")} is not known`,
      `Known here: ${seen.known_harnesses.join(", ")}`,
    );
  const limit = seen.settings?.cost ?? null;
  if (asked.cost !== null && limit !== null && asked.cost > limit)
    problem(`--cost ${asked.cost}: the settings set ${limit}, and a start may only make a limit tighter`);
  const harness = seen.settings_problems.length > 0 ? undefined : chosen(seen, problem);

  if (problems.length > 0 || !seen.settings || !harness || seen.branch === null || seen.commit === null)
    throw new Refusal("CG-B6", problems);
  const title = asked.title ?? firstWords(asked.need);
  const id = `${today.slice(0, 10).replaceAll("-", "")}-${shortName(title)}-${chance}`;
  return {
    kind: "created",
    form: JOURNAL_FORM,
    runizer: VERSION,
    what: asked.what,
    id,
    title,
    need: asked.need,
    ...(asked.need_filed ? { need_filed: true as const } : {}),
    settings: { ...seen.settings, cost: asked.cost ?? limit },
    ...(seen.test_remembered ? { test_remembered: true as const } : {}),
    ...(seen.tests ? { tests: seen.tests } : {}),
    harness: harness.name,
    harness_version: harness.version,
    models: { ...harness.models, ...seen.settings.models[harness.name] },
    repositories: {
      main: {
        ...{ path: ".", origin: seen.branch, commit: seen.commit },
        ...{
          branch: `runizer/${id}`,
          foreign: seen.unknown.filter((path) => path.length <= 300).slice(0, 50),
          foreign_count: seen.unknown.length,
          ...(seen.push_to === undefined ? {} : { push_to: seen.push_to }),
        },
      },
    },
  };
}

export const notOurs = (problems: readonly Problem[] = []): Refusal =>
  new Refusal("CG-05", [
    ...problems,
    {
      found: ".runizer/waves or .runizer/local is a link or a file, or git follows .runizer/local",
      type_this: "Remove the link or the file; git rm -r --cached .runizer/local if git follows it",
    },
  ]);

/** `over`: given up, with files left in the folder. */
export const howToGoOn = (over: boolean): string =>
  `runizer start, without a need, ${over ? "shows its end again" : "goes on with it"}. To drop it: git switch <your branch>, then rm ${LOCAL}/lock`;

function underWay({ id, where, moves, over }: NonNullable<Seen["under_way"]>): Problem {
  if (moves)
    return {
      found: `${id} works now in this folder: ${where}`,
      type_this: `runizer start, without a need, follows it. ${ELSEWHERE}`,
    };
  return {
    found: over
      ? `${id} left its files in this folder: ${where}`
      : `${id} is not over in this folder: ${where}`,
    type_this: `${howToGoOn(over)}. ${ELSEWHERE}`,
  };
}
/** An urgent fix does not wait for the end of a wave (CG-06). */
const ELSEWHERE =
  "Something urgent? Start it in another working folder: git worktree add ../<folder> <branch>";

/** The one named, otherwise the one around us, otherwise the only one installed (CG-26). */
function chosen(seen: Seen, problem: (found: string, type_this?: string) => void): Harness | undefined {
  const names = seen.harnesses.map((one) => one.name).join(", ");
  const named = seen.settings?.harness;
  if (named) {
    if (!seen.known_harnesses.includes(named))
      problem(`The harness ${named} is not known`, `Known here: ${seen.known_harnesses.join(", ")}`);
    const found = seen.harnesses.find((one) => one.name === named);
    if (!found && seen.known_harnesses.includes(named)) problem(`The harness ${named} is not installed`);
    return found;
  }
  const around = seen.harnesses.filter((one) => one.around);
  const only = around.length > 0 ? around : seen.harnesses;
  if (only.length === 1) return only[0];
  if (only.length === 0) problem("No harness is installed", `Known here: ${seen.known_harnesses.join(", ")}`);
  else
    problem(
      `Several harnesses are installed: ${names}`,
      "Name one in .runizer/settings.yaml: harness: <name>",
    );
  return undefined;
}

/** The first line of the need, cut between two words. */
function firstWords(need: string): string {
  const [line = ""] = need.trim().split("\n");
  return line.length <= 80 ? line : `${line.slice(0, 80).replace(/\s+\S{0,40}$/, "")}…`;
}

/** The short name of an identifier: it is also the name of a branch and of a folder (CG-08). */
export function shortName(title: string): string {
  const words = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== "");
  let name = "";
  for (const word of words) {
    if (name !== "" && name.length + word.length >= 30) break;
    name = name === "" ? word.slice(0, 30) : `${name}-${word}`;
  }
  return name || "run";
}
