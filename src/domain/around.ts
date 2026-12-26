// What a change meets around it and that nobody asked for (CG-C9): no list to fill in, only what was found.
import { z } from "zod";
import { type Named, text } from "./statements.ts";

export const found = z.array(
  z.strictObject({
    what: text,
    /** The statements that answer it: what is asked, the fact that shows that nothing has to be, or what is left out. */
    by: z.array(text).min(1),
  }),
);
export const around = found.min(1);
export type Around = z.infer<typeof found>;

export const withoutAnswer = (all: Around, given: readonly Named[], kinds: string): string[] =>
  all.length === 0
    ? ["fields.around: one thing at least, with the fact that shows that nothing has to be done"]
    : all.flatMap(({ by }, place) =>
        by
          .filter((name) => !given.some(({ id }) => id === name))
          .map((name) => `fields.around.${place}.by: ${name} is not ${kinds}`),
      );
