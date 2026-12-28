// What passes between `start` and the working process that it starts, before there is a journal.
import { z } from "zod";
import { fromJsonOrNothing } from "../json.ts";
import { work_id } from "../line.ts";

/** `asked`: a new work, or nothing to go on with the one that is there. `place`: where the command was typed. */
const given = z.strictObject({
  place: z.string(),
  asked: z
    .strictObject({ what: z.enum(["run", "wave"]), need: z.string(), title: z.string().nullable() })
    .nullable(),
  /** `close`, and how it came (CG-B4). */
  close: z.enum(["typed", "passed-on"]).nullable(),
  /** What the human answers to the question that is open (CG-64). */
  answer: z
    .strictObject({
      ...{ question: z.string(), option: z.string(), words: z.string().nullable() },
      by: z.enum(["typed", "passed-on"]),
    })
    .nullable(),
});
export type Given = Readonly<z.infer<typeof given>>;
export const readGiven = (text: string): Given => given.parse(JSON.parse(text));

const held = z.strictObject({
  wave: work_id,
  pid: z.int(),
  boot: z.string(),
  since: z.string(),
  space: z.string(),
  /** That of the program before, until this one has gone on with its work (CG-90). `null`: it says nothing, as something
   * was still alive after it. */
  last_sign: z.string().nullable().optional(),
});
/** What the lock of a folder says (CG-06): the work, and the process that does it. */
export type Held = z.infer<typeof held>;
export const readHeld = (text: string): Held | undefined => held.safeParse(fromJsonOrNothing(text)).data;

const promised = z.strictObject({ length: z.int(), hash: z.string(), row: z.string() });
/** The line that is about to be added, and what the journal holds before it (CG-04). */
export type Promised = z.infer<typeof promised>;
export const readPromised = (text: string): Promised | undefined =>
  promised.safeParse(fromJsonOrNothing(text)).data;

const half = z.strictObject({
  wave: z.string(),
  n: z.int(),
  branch: z.string().nullable(),
  commit: z.string().nullable(),
  point: z.string(),
  paths: z.array(z.string()),
});
/** Files that are about to be moved, after the line `n` of this work, where the project is then, and the restore point that holds them (EN-37). */
export type HalfDone = z.infer<typeof half>;
export const readHalfDone = (text: string): HalfDone | undefined =>
  half.safeParse(fromJsonOrNothing(text)).data;

const set_up = z.array(z.tuple([z.string(), z.string()]));
/** The set-up files as they were taken, each with the mark of what it holds (CG-24). */
export const readSetUp = (text: string): Map<string, string> | undefined => {
  const { data } = set_up.safeParse(fromJsonOrNothing(text));
  return data && new Map(data);
};

/** The number of the last line already shown; and `goes_on`: this process does the work, and does not follow another. */
const answered = z.discriminatedUnion("outcome", [
  z.strictObject({
    outcome: z.literal("accepted"),
    top: z.string(),
    held,
    from: z.int(),
    goes_on: z.boolean(),
  }),
  z.strictObject({
    outcome: z.literal("refused"),
    id: z.string(),
    problems: z.array(z.strictObject({ found: z.string(), type_this: z.string().optional() })),
  }),
  z.strictObject({ outcome: z.literal("defect"), text: z.string() }),
]);
export type Answered = z.infer<typeof answered>;
export const readAnswered = (text: string): Answered => answered.parse(JSON.parse(text));
