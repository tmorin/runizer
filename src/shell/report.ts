// A result file of tests, in the form JUnit XML: the names, their durations, and nothing else.

/** A name is passed only if all the tests that have it passed; it is among the failed ones as many times as it failed. One left aside is neither passed nor failed. */
export function readReport(text: string) {
  const passed = new Set<string>();
  const failed: string[] = [];
  const aside = new Set<string>();
  const slowest: { name: string; duration_ms: number }[] = [];
  const plain = text.replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, "");
  for (const [, attributes = "", alone, inside = ""] of plain.matchAll(CASE)) {
    const name = decoded(attributes.match(/(?:^|\s)name\s*=\s*("[^"]*"|'[^']*')/)?.[1]?.slice(1, -1) ?? "");
    // In seconds; none, or not a number: nothing is said of it.
    // Some runners write thousands with a comma.
    const time = attributes.match(/\stime\s*=\s*["']([^"']*)["']/)?.[1];
    const duration_ms = Math.round(Number(time?.replaceAll(",", "")) * 1000);
    if (name !== "" && Number.isSafeInteger(duration_ms) && duration_ms > 0)
      slowest.push({ name, duration_ms });
    if (alone !== "/" && /<(failure|error)[\s/>]/.test(inside)) failed.push(name);
    // GoogleTest says so of a test that it was told to leave.
    else if (
      (alone !== "/" && /<skipped[\s/>]/.test(inside)) ||
      /\sstatus\s*=\s*["']notrun["']/.test(attributes)
    )
      aside.add(name);
    else passed.add(name);
  }
  return {
    passed: [...passed].filter((name) => name !== "" && !failed.includes(name) && !aside.has(name)),
    failed,
    ...(aside.size > 0 ? { skipped: [...aside] } : {}),
    ...(slowest.length > 0 ? { slowest } : {}),
  };
}
/** One `testcase`: what it says of itself, closed at once or not, what it holds. */
const CASE =
  /<testcase\b((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(?:(\/)>|>([\s\S]*?)<\/testcase\s*>)/g;

/** A number that is no character says nothing. */
const character = (code: number): string => (code <= 0x10ffff ? String.fromCodePoint(code) : "\ufffd");
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decoded = (text: string): string =>
  text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hexadecimal, decimal, name) =>
    name === undefined
      ? character(Number.parseInt(hexadecimal ?? decimal, hexadecimal === undefined ? 10 : 16))
      : (NAMED[name] ?? all),
  );
