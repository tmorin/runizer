// What passes between `start` and the working process that it starts, before there is a journal.
import { z } from "zod";
import { fromJsonOrNothing } from "../json.ts";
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

const held = z.strictObject({ wave: z.string(), pid: z.int(), boot: z.string(), since: z.string() });
/** What the lock of a folder says (CG-06): the work, and the process that does it. */
export type Held = z.infer<typeof held>;
export const readHeld = (text: string): Held | undefined => held.safeParse(fromJsonOrNothing(text)).data;

const answered = z.discriminatedUnion("outcome", [
  z.strictObject({ outcome: z.literal("accepted"), top: z.string(), held }),
  z.strictObject({
    outcome: z.literal("refused"),
    id: z.string(),
    problems: z.array(z.strictObject({ found: z.string(), type_this: z.string().optional() })),
  }),
  z.strictObject({ outcome: z.literal("defect"), text: z.string() }),
]);
export type Answered = z.infer<typeof answered>;
export const readAnswered = (text: string): Answered => answered.parse(JSON.parse(text));
