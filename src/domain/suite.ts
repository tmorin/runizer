// The commands of a suite of tests, whoever writes them: the human in the settings, or an agent (CG-A0, FM-12).
import { z } from "zod";

/** What is read is what is run: nothing hidden, and one line. */
const text = z
  .string()
  .min(1)
  .refine((one) => !/[\p{Cc}\p{Cf}\u2028\u2029]/u.test(one), {
    message: "one line, without any hidden character",
  });
const inRepository = text.refine((path) => !path.startsWith("/") && !path.split("/").includes(".."), {
  message: "a folder of the repository",
});

/** Without its mark, the command would run something else than what is asked. */
const withTest = text
  .refine((command) => command.includes("{test}"), { message: "it must hold {test}" })
  .refine((command) => !command.includes("{test}") || outOfQuotes(command, "{test}"), {
    message: "{test} must be out of any quote, and come after no backquote nor $(: Runizer adds the quotes",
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

export const suiteForm = z.strictObject({
  run: text,
  in: inRepository,
  one: withTest,
  /** Removed at each pass: a `*` may not take more than result files. */
  report: inRepository.refine((path) => path.endsWith(".xml"), { message: "a name that ends with .xml" }),
});
