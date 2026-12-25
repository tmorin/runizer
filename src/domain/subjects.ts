// The non-functional subjects: nobody asks for them, so each one is answered (CG-C9).
import { z } from "zod";
import { type Named, text } from "./statements.ts";

export const SUBJECTS = [
  "speed",
  "security and private data",
  "reliability",
  "access for all",
  "maintenance",
  "compatibility",
] as const;

export const subjects = z.array(
  z.strictObject({
    subject: z.enum(SUBJECTS),
    answer: z.enum(["concerned", "covered", "not-concerned"]),
    /** The statement that it gives, the place that covers it, or the reason. */
    by: text,
  }),
);
export type Subjects = z.infer<typeof subjects>;

export const unanswered = (all: Subjects): string[] =>
  SUBJECTS.filter((name) => all.filter((one) => one.subject === name).length !== 1).map(
    (name) => `fields.subjects: ${name} must be answered, once`,
  );

/** What a subject concerns is written, and so is seen at the end. */
export const withoutName = (all: Subjects, given: readonly Named[], what: string): string[] =>
  all
    .filter((one) => one.answer === "concerned" && !given.some(({ id }) => one.by.split(/\W+/).includes(id)))
    .map((one) => `fields.subjects: ${one.subject}: concerned: by: name its ${what}`);
