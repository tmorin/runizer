// Makes src/agents/guides/index.ts from docs/spec/guides: the texts that the agents receive, without the ids of
// the specifications (GD-02). Run before the types, the tests and the build.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FROM = "docs/spec/guides";
const TO = "src/agents/guides";
/** The specification of what is parked (S-208): no agent receives it. */
const PARKED = "04-tech-analysis.md";

/** Links say nothing to an agent that has the text only, nor do ids of requirements. */
export function plain(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/ ?\((?:[^()]*, )?[A-Z]{2}-[0-9A-Z]{2}(?:[^()]*)\)/g, "")
    .trim();
}

/** The part under a title, up to the next one of the same size. */
export function part(text: string, title: string): string {
  const [, after] = text.split(`\n## ${title}\n`);
  if (after === undefined) throw new Error(`${title} is missing in the guides`);
  return (after.split("\n## ")[0] ?? "").trim();
}

export function guides(): string {
  const read = (name: string) => plain(readFileSync(join(FROM, name), "utf8"));
  const forAll = read("README.md");
  const common = {
    words: part(forAll, "2. Words and principles: for all"),
    produce: part(forAll, "3. Produce: the same for all"),
    verify: part(forAll, "4. Verify: the same for all"),
    around: part(forAll, "5. Around the change: for the objective, and for a run alone"),
  };
  const each = readdirSync(FROM)
    .filter((name) => /^\d\d-/.test(name) && name !== PARKED)
    .sort()
    .map((name) => {
      const text = read(name);
      const question = text.match(/^\*\*Question:\*\*.*$/m)?.[0] ?? "";
      const title = text.match(/^# (.*)$/m)?.[1] ?? "";
      // What a validator receives: neither the template nor how to produce (GD-01).
      return [
        name.slice(3, -3),
        { whole: text, verify: `# ${title}\n\n${question}\n\n${part(text, "Verify")}` },
      ];
    });
  return [
    "// Made by test/tools/guides.ts from docs/spec/guides. Never edited.",
    `export const COMMON = ${JSON.stringify(common, null, 2)};`,
    `export const GUIDES = ${JSON.stringify(Object.fromEntries(each), null, 2)};\n`,
  ].join("\n");
}

if (import.meta.main) {
  mkdirSync(TO, { recursive: true });
  writeFileSync(join(TO, "index.ts"), guides());
}
