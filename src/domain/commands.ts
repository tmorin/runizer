// A command that an agent wrote, of a check or of a fact: run only once another agent has judged it harmless (CG-1A).
import { z } from "zod";
import type { LineOf } from "./line.ts";
import { type Common, type LoopAction, write } from "./loop.ts";
import type { Named, See, Statement } from "./statements.ts";
import type { Tested } from "./tests.ts";

export interface Command {
  /** The name by which a reader judges it: of its statement, with `#` and a number if it holds several. */
  readonly id: string;
  readonly command: string;
  readonly in: string;
  readonly expects: { readonly exit: number; readonly output?: string | undefined };
  readonly lasts: boolean;
}

export const commandsOfChecks = (all: readonly (Named & { readonly see: See })[]): Command[] =>
  all.flatMap(({ id, see }) =>
    "command" in see
      ? [{ id, command: see.command, in: see.in, expects: see.expects, lasts: see.lasts === true }]
      : [],
  );

/** Only those that their author declares harmless to repeat (spec-02, section 3). */
export const commandsOfFacts = (all: readonly (Statement<"N"> | Statement<"E">)[]): Command[] =>
  all.flatMap(({ id, sources }) => {
    const found = sources.filter((one) => one.resource.startsWith("command:"));
    return found.flatMap((one, index) =>
      one.harmless
        ? [
            {
              id: found.length > 1 ? `${id}#${index + 1}` : id,
              command: one.resource.slice("command:".length),
              in: one.in ?? ".",
              expects: { exit: one.exit ?? 0, output: one.output ?? one.quote },
              lasts: false,
            },
          ]
        : [],
    );
  });

/** What the reader named. Whatever else is written there names nothing. */
export const judgedHarmless = (reader: { readonly fields: object } | undefined): ReadonlySet<string> =>
  new Set(
    z.array(z.string()).safeParse((reader?.fields as { harmless?: unknown } | undefined)?.harmless).data,
  );

/** A reader that passes a check which is a command has said that it may be run, or has not read it. */
export const unnamed = (
  outcome: string,
  checks: readonly (Named & { readonly see: See })[],
  reader: { readonly fields: object } | undefined,
): string[] => {
  const named = judgedHarmless(reader);
  if (outcome !== "pass") return [];
  return commandsOfChecks(checks)
    .filter(({ id }) => !named.has(id))
    .map(
      ({ id }) =>
        `fields.harmless: ${id}: its command is not named: name it if it can be repeated and writes nothing outside the project, else make a serious finding on it`,
    );
};

export interface CommandAction {
  readonly do: "command";
  readonly tests: string;
  readonly command: Command;
  /** A second time if it does not give what was announced (RN-11). */
  readonly twice: boolean;
}

/** What the run of a command showed: `cannot`, it is not found, was stopped, or gave no answer. */
export type Showed = "met" | "unmet" | "cannot";

/** Under `never` of the settings (CG-6G). */
const isForbidden = ({ created }: Pick<Common, "created">, { command }: Command): boolean =>
  created.settings.actions?.never.some((one) => one.command === command) ?? false;
/** Those to try before the work: not one that lasts, unless the settings forbid it, which is said without running it (RN-12). */
export const toTry = <T extends Command>(state: Pick<Common, "created">, all: readonly T[]): T[] =>
  all.filter((one) => !one.lasts || isForbidden(state, one));

/** Runs it, then writes what it answers. One that no reader has named is never run, nor one that the
 * settings forbid (CG-6G). */
export function seenByCommand(
  state: Pick<Common, "created"> & Pick<Tested, "passes" | "tests">,
  command: Command,
  harmless: ReadonlySet<string>,
  answers: Readonly<Record<Showed, LineOf<"checked">["answer"]>>,
  twice = false,
): LoopAction | CommandAction {
  const { passes, tests } = state;
  const checked = (showed: Showed, proof: string): LoopAction =>
    write({ kind: "checked", check: command.id, answer: answers[showed], proof });
  if (!harmless.has(command.id)) return checked("cannot", "not run: no reader judged it harmless");
  if (isForbidden(state, command))
    return checked("cannot", "not run: the human forbids it in the settings (`actions.never`)");
  if (!tests?.ended) return { do: "command", tests: `P${passes + 1}`, command, twice };
  const { problem, seen } = tests.ended;
  if (problem) return checked("cannot", problem);
  return checked(seen.includes(command.id) ? "met" : "unmet", `command: ${command.command}`);
}
