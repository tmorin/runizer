import { z } from "zod";

/** What our own files of `raw/` hold; anything else is a defect. */
/** Files changed, as they were kept beside the journal. */
export const listOfChanges = (value: unknown) =>
  z.array(z.strictObject({ path: z.string(), how: z.enum(["added", "changed", "removed"]) })).parse(value);
export const listOfTexts = (value: unknown): string[] => z.array(z.string()).parse(value);
export const passedIn = (value: unknown): string[] =>
  z.looseObject({ passed: z.array(z.string()) }).parse(value).passed;

export const skippedIn = (value: unknown): string[] =>
  z.looseObject({ skipped: z.array(z.string()).default([]) }).parse(value).skipped;

/** What a pass of the tests of one check says to the author of a task. */
export const failedIn = (value: unknown) =>
  z.looseObject({ failed: z.array(z.string()), words: z.string() }).parse(value);

/** How each suite of a complete pass ended, and what it said last, in their order. */
export const endedIn = (value: unknown) =>
  z
    // Kept by a version before them, a pass has none: its commands are not believed by it.
    .looseObject({
      suites: z.array(z.strictObject({ exit: z.int().nullable(), words: z.string() })).default([]),
    })
    .parse(value).suites;

/** `unknown` until a form has read it; an error if the text is not JSON (DR-05). */
export const fromJson = (text: string): unknown => JSON.parse(text);

/** The same, for a text that may have been cut: nothing then. */
export function fromJsonOrNothing(text: string): unknown {
  try {
    return fromJson(text);
  } catch (error) {
    if (error instanceof Error && error.name === "SyntaxError") return undefined;
    throw error;
  }
}
