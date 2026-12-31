/** The words of somebody else, set apart from ours. */
export const quoted = (text: string): string =>
  text
    .split(/\r\n|[\n\r\u2028\u2029]/)
    .map((line) => `> ${line}`)
    .join("\n");

/** A text that is too long says that it was cut, and where the rest is (AG-05). */
export const cut = (text: string, most: number, rest: string): string =>
  text.length > most ? `${text.slice(0, most)}\n[cut: ${text.length - most} characters more, ${rest}]` : text;

/** The same for a list. */
export const some = (all: readonly string[], most: number, rest: string): string[] =>
  all.length > most ? [...all.slice(0, most), `and ${all.length - most} more, ${rest}`] : [...all];
