// The commands of a suite of tests, whoever writes them: the human in the settings, or an agent (CG-A0, FM-12).
import { z } from "zod";

/** Blank or without a shape, a character is read as a space or as nothing: a shell, a terminal or an agent reads it otherwise. */
export const HIDDEN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800]/u;
/** What is read is what is run: nothing hidden, and one line. */
export const oneLine = z
  .string()
  .min(1)
  .refine((one) => !HIDDEN.test(one) && !/(?! )\p{Z}/u.test(one), {
    message: "one line, without any hidden character, nor any space but the usual one",
  });
export const inRepository = oneLine.refine(
  (path) => !path.startsWith("/") && !path.split("/").includes(".."),
  {
    message: "a folder of the repository",
  },
);

/** Without its mark, the command would run something else than what is asked. */
const withMark = (mark: string) =>
  oneLine
    .refine((command) => command.includes(mark), { message: `it must hold ${mark}` })
    .refine((command) => !command.includes(mark) || outOfQuotes(command, mark), {
      message: `${mark} must be out of any quote, and come after no backquote nor $(: Runizer adds the quotes`,
    });

/** Inside quotes or a command inside the command, what replaces the mark could be read by the shell. */
function outOfQuotes(command: string, mark: string): boolean {
  const parts = command.split(mark).slice(0, -1);
  return parts.every((_, index) => {
    const before = parts.slice(0, index + 1).join(mark);
    const left = before.replace(/\\.|'[^']*'|"(?:\\.|[^"\\])*"/g, "");
    return !/['"\\]/.test(left) && !/`|\$\(/.test(before);
  });
}

/** What makes a copy of the project ready for its tests: it holds only what git knows (CG-A9). */
export const prepareForm = z.strictObject({ run: oneLine, in: inRepository });

export const suiteForm = z.strictObject({
  run: oneLine,
  in: inRepository,
  one: withMark("{test}"),
  /** Removed at each pass: a `*` may not take more than result files. */
  report: inRepository.refine((path) => path.endsWith(".xml"), { message: "a name that ends with .xml" }),
});
/** What only the human gives (CG-A5): the tests that the files changed concern, and those that are always worth their time. */
export const suiteGiven = suiteForm.extend({
  related: withMark("{files}")
    // Several files are several words: joined to another one, only the first would be.
    .refine((command) => !/\S\{files\}|\{files\}\S/.test(command), {
      message: "{files} must be a word of its own",
    })
    .optional(),
  fast: oneLine.optional(),
  /** Of the time, how much complete passes may take, in % (CG-A3): the smallest holds for all the suites. */
  share: z.int().min(1).max(100).optional(),
});
