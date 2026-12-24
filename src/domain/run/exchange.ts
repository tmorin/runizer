// What passes between `start` and the working process that it starts, before there is a journal.
import { z } from "zod";
import type { Asked } from "./start.ts";

const given = z.strictObject({
  what: z.enum(["run", "wave"]),
  place: z.string(),
  need: z.string(),
  title: z.string().nullable(),
});
export interface Given extends Asked {
  /** The folder where the command was typed. */
  readonly place: string;
}
export const readGiven = (text: string): Given => given.parse(JSON.parse(text));

const answered = z.discriminatedUnion("outcome", [
  z.strictObject({ outcome: z.literal("accepted"), folder: z.string() }),
  z.strictObject({
    outcome: z.literal("refused"),
    id: z.string(),
    problems: z.array(z.strictObject({ found: z.string(), type_this: z.string().optional() })),
  }),
  z.strictObject({ outcome: z.literal("defect"), text: z.string() }),
]);
/** `folder` is the one of the journal. */
export type Answered = z.infer<typeof answered>;
export const readAnswered = (text: string): Answered => answered.parse(JSON.parse(text));
