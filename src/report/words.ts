/** A text from elsewhere, on one line, that cannot move the cursor, nor hide or turn round what is near it. */
export const shown = (text: string): string => text.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ");

/** On a page, which is markdown: a text from elsewhere stays a text. */
export const told = (text: string): string => shown(text).replace(/[\\`*_{}[\]<>#|~&]/g, "\\$&");
/** A name in a page: the marks around are longer than those that it holds. */
export function code(text: string): string {
  let mark = "`";
  while (text.includes(mark)) mark += "`";
  return mark === "`" ? `\`${shown(text)}\`` : `${mark} ${shown(text)} ${mark}`;
}

export const seconds = (duration_ms: number): string =>
  `${(duration_ms / 1000).toFixed(duration_ms < 10_000 ? 1 : 0)} s`;
