/** A text from elsewhere, on one line, that cannot move the cursor, nor hide or turn round what is near it. */
export const shown = (text: string): string => text.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ");

/** On a page, which is markdown: a text from elsewhere stays a text; what it holds between two marks stays code. */
export const told = (text: string): string =>
  shown(text)
    .split(/((?<!`)`[^`]+`(?!`))/)
    .map((part, index) => (index % 2 === 1 ? part : part.replace(/[\\`*_{}[\]<>#|~&]/g, "\\$&")))
    .join("");
/** A text of several lines keeps them, each a paragraph; `before`, what stands in front of all but the first. */
export const toldWhole = (text: string, before = ""): string =>
  text
    .split("\n")
    .flatMap((one) => (one.trim() ? [told(one.trim())] : []))
    .join(`\n\n${before}`);
/** A name in a page: the marks around are longer than those that it holds. */
export function code(text: string): string {
  let mark = "`";
  while (text.includes(mark)) mark += "`";
  return mark === "`" ? `\`${shown(text)}\`` : `${mark} ${shown(text)} ${mark}`;
}

export function seconds(duration_ms: number): string {
  if (duration_ms < 10_000) return `${(duration_ms / 1000).toFixed(1)} s`;
  const all = Number((duration_ms / 1000).toFixed(0));
  return all < 120 ? `${all} s` : `${(all - (all % 60)) / 60} min ${all % 60} s`;
}

export const section = (title: string, rows: readonly string[]): string[] =>
  rows.length === 0 ? [] : ["", `## ${title}`, "", ...rows];
