// What a piece of the program may use (DR-04, DR-06, DR-0A). The table is the one of docs/dev/dev-01-c4.md.
import { readdirSync, readFileSync } from "node:fs";
import { posix } from "node:path";

const DOCUMENT = "docs/dev/dev-01-c4.md";

/** Packages, and modules of Node, by the pieces that may use them. `*`: every piece that is not pure. */
const OUTSIDE: Record<string, readonly string[]> = {
  commander: ["cli"],
  "@modelcontextprotocol/server": ["mcp"],
  "@modelcontextprotocol/server/stdio": ["mcp"],
  yaml: ["settings", "knowledge"],
  zod: ["domain", "settings", "journal", "adapter", "mcp"],
  "node:path": ["*"],
  "node:crypto": ["files", "process"],
  "node:fs": ["files", "process"],
  "node:child_process": ["process"],
  "node:os": ["process"],
};
const PURE = ["domain", "report"];
/** Inside `domain`, the arrows go one way: `wave` uses `run`, and nothing else uses them. */
const ABOVE: Record<string, readonly string[]> = { run: ["wave"], wave: [] };
const HARNESS_NAMES = /claude|anthropic|opencode|\b(opus|sonnet|haiku)\b|agents\.md|\.mcp\.json/i;

export type Uses = ReadonlyMap<string, ReadonlySet<string>>;

/** Reads the table "Piece | May use". */
export function usesAllowed(document = readFileSync(DOCUMENT, "utf8")): Uses {
  const table = document.split("| Piece | May use |")[1]?.split("\n\n")[0] ?? "";
  // What follows "to" or "for" says why, and permits nothing.
  const names = (cell: string) =>
    [...cell.replace(/, (to|for) [^;]*/g, "").matchAll(/`([a-z]+)`/g)].flatMap((m) => m[1] ?? []);
  const uses = new Map<string, Set<string>>();
  for (const row of table.split("\n").filter((line) => line.startsWith("| `"))) {
    const [, pieces = "", may = ""] = row.split("|");
    for (const piece of names(pieces)) {
      const allowed = new Set(names(may).filter((name) => name !== "dashboard"));
      if (may.includes("the four pieces that act"))
        for (const acts of ["agents", "workspace", "shell", "knowledge"]) allowed.add(acts);
      if (piece === "dashboard") allowed.delete("commands");
      uses.set(piece, allowed);
    }
  }
  return uses;
}

const IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)(["'`])([^"'`]+)\1/g;

/** The faults of one file of `src/`, each as a sentence. */
export function faults(path: string, text: string, uses: Uses): string[] {
  const [, piece = "", ...rest] = path.split("/");
  const found: string[] = [];
  const mine = uses.get(piece);
  if (!mine) return [`${path}: ${piece} is not a piece of ${DOCUMENT}`];
  for (const [, , target = ""] of text.matchAll(IMPORT)) {
    if (!target.startsWith(".")) {
      const may = OUTSIDE[target] ?? [];
      if (!may.includes(piece) && !(may.includes("*") && !PURE.includes(piece)))
        found.push(`${path}: ${piece} may not use ${target}`);
      continue;
    }
    const [root, other = "", ...inside] = posix.join(posix.dirname(path), target).split("/");
    if (root !== "src") found.push(`${path}: ${target} is outside src/`);
    else if (other !== piece) {
      if (!mine.has(other)) found.push(`${path}: ${piece} may not use ${other}`);
      else if (inside.join("/") !== "index.ts") found.push(`${path}: only the index of ${other} may be used`);
    } else if (piece === "domain" && rest.length > 1) {
      const above = ABOVE[inside[0] ?? ""];
      if (inside.length === 1 && inside[0] === "index.ts") found.push(`${path}: uses its own index`);
      if (above && inside.length > 1 && inside[0] !== rest[0] && !above.includes(rest[0] ?? ""))
        found.push(`${path}: ${rest[0]} may not use ${inside[0]}`);
    }
  }
  if (!path.endsWith(".ts")) found.push(`${path}: only .ts files are checked`);
  if (piece !== "adapter" && HARNESS_NAMES.test(path + text)) found.push(`${path}: names a harness (DR-0A)`);
  const code = codeOf(text);
  if (piece !== "domain" && FORCED.test(code))
    found.push(`${path}: a forced type is allowed only in domain (DR-01)`);
  // It gives `any`, which hides from the types: `domain` gives it as `unknown`, for a form to read.
  if (piece !== "domain" && /\bJSON\.parse\b/.test(code))
    found.push(`${path}: JSON.parse outside domain (DR-05)`);
  if (/\bimport\s*\((?!\s*["'`])/.test(code)) found.push(`${path}: an import that nobody can check (DR-04)`);
  if (/\bnode:fs"/.test(text) && namesFrom(text, "node:fs").some((name) => !name.endsWith("Sync")))
    found.push(`${path}: files are written while we wait (DR-07)`);
  if (piece !== "process" && /\bMath\.random\b/.test(code))
    found.push(`${path}: only process knows chance (DR-02)`);
  if (piece === "cli" && /(?<!\.)\bprocess\b(?!\.(argv|cwd|exit|exitCode|stdin|stdout|stderr)\b)/.test(code))
    found.push(`${path}: a door knows its terminal, nothing else (DR-0C)`);
  if (PURE.includes(piece) && /\.toLocale|\.localeCompare|\bimport\.meta\b|(\berror|\))\.stack\b/.test(code))
    found.push(`${path}: ${piece} depends on the machine (DR-02)`);
  if (SILENCED.test(text)) found.push(`${path}: a check is silenced (DR-01)`);
  return found;
}

/** The faults of one file of `test/`. */
export function faultsOfTest(path: string, text: string): string[] {
  const code = codeOf(text);
  const found: string[] = [];
  if (/\.([cm]?js|[cm]ts|[jt]sx)$/.test(path)) found.push(`${path}: only .ts files are checked`);
  if (SILENCED.test(withoutTexts(text))) found.push(`${path}: a check is silenced (DR-01)`);
  if (/\.(skip|todo|only)\s*\(|[{,]\s*(skip|todo|only)\s*[:,}]/.test(code))
    found.push(`${path}: a test does not run (DR-13)`);
  if (
    /(?<!\.)\bfetch\s*\(/.test(code) ||
    /^(import|\}).* from "node:(http|https|http2|net|tls|dgram|dns)/m.test(text)
  )
    found.push(`${path}: a test uses the network (DR-13)`);
  return found;
}

const SILENCED = /(\/\/|\/\*+)\s*(biome-ignore|@ts-)/;
const FORCED = /\bas\s+(?!const\b)[\w{[("'|-]|\b(let|var)\s+\w+!\s*:|^\s*[\w#]+!\s*:/m;

const namesFrom = (text: string, module: string): string[] =>
  [...text.matchAll(/\bimport\s*(?!type\b)([^;]*?)\s*from\s*"([^"]+)"/g)]
    .filter(([, , from]) => from === module)
    .flatMap(([, list = ""]) => list.replace(/^\{|\}$/g, "").split(","))
    .map((name) => name.trim())
    // A type or a constant writes nothing.
    .filter((name) => !/^(type\b.*|constants|)$/.test(name))
    .map((name) => name.split(" ")[0] ?? "");

/** Comments, texts and `import`/`export` lists also hold the word "as". What a template computes is code. */
function codeOf(text: string): string {
  return withoutTexts(text)
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")
    .replace(/^(import|export)\b[^;]*?\bfrom\b.*$|^export\s*\{[^}]*\}/gm, "");
}
function withoutTexts(text: string): string {
  return text.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g, (one) => {
    const computed = one.startsWith("`") ? [...one.matchAll(/\$\{([^}]*)\}/g)] : [];
    return ['"text"', ...computed.map(([, code]) => `(${code})`)].join(";");
  });
}

/** Every file, whatever its name: one that is not checked is a fault. */
export function filesOf(top: string): string[] {
  return readdirSync(top, { recursive: true, withFileTypes: true })
    .filter((one) => !one.isDirectory())
    .map((one) => posix.join(one.parentPath, one.name))
    .sort();
}
