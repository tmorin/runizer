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
