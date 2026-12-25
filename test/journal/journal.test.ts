import assert from "node:assert/strict";
import {
  appendFileSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { type LineContent, Refusal } from "../../src/domain/index.ts";
import { Journal, readJournal } from "../../src/journal/index.ts";
import { ONE_OF_EACH } from "../tools/lines.ts";

const AT = "2026-12-22T10:00:00.000Z";

function made(t: TestContext) {
  const folder = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(folder, { recursive: true }));
  const open = () => new Journal(folder, "x", () => AT);
  return { folder, path: join(folder, ".runizer/waves/x/journal.jsonl"), journal: open(), open };
}
const said = (text: string): LineContent => ({ kind: "noted", what: "submodules", text });
const ended = said("é «quoted»\nsecond line");
const text = (...lines: object[]) => lines.map((line) => `\n${JSON.stringify(line)}\n`).join("");

test("CG-01 FM-50 each kind of line is written, then read again, and equal", (t) => {
  const { journal, open } = made(t);
  for (const line of ONE_OF_EACH) journal.add(line);
  const read = open().read();
  assert.deepEqual(
    read.lines,
    ONE_OF_EACH.map((line, index) => ({ n: index + 1, at: AT, ...line })),
  );
  assert.deepEqual(read.unreadable, []);
});

test("CG-04 a last line that was cut is ignored and named, and the next one is not glued to it", (t) => {
  const { journal, open, path } = made(t);
  journal.add(ended);
  appendFileSync(path, '\n{"n":2,"at":"2026-');
  const next = open();
  assert.deepEqual(next.read().unreadable, ['line 4: {"n":2,"at":"2026-']);
  assert.equal(next.add(ended).n, 2);
  assert.deepEqual(
    open()
      .read()
      .lines.map((line) => line.n),
    [1, 2],
  );
});

test("FM-01 lines end with a line feed, and one line holds one object", (t) => {
  const { journal, path } = made(t);
  journal.add(ended);
  assert.equal(readFileSync(path, "utf8"), text({ n: 1, at: AT, ...ended }));
});

test("FM-51 a line too long is a defect, and nothing is written", (t) => {
  const { journal, path } = made(t);
  journal.add(ended);
  const before = readFileSync(path, "utf8");
  assert.throws(() => journal.add(said("x".repeat(600_000))), /too long/);
  assert.throws(() => journal.add(said("é".repeat(300_000))), /too long/);
  assert.equal(readFileSync(path, "utf8"), before);
  assert.equal(journal.add(ended).n, 2);
});

test("FM-53 a journal put behind a link is seen before the next line, and nothing is written elsewhere", (t) => {
  const { folder, journal, path } = made(t);
  journal.add(ended);
  for (const place of [path, join(folder, ".runizer/waves/x"), join(folder, ".runizer/waves")]) {
    const away = join(folder, "away");
    renameSync(place, away);
    symlinkSync(away, place);
    assert.throws(() => journal.add(ended), /changed by something else/, place);
    assert.deepEqual(journal.read().lines.length, 1);
    rmSync(away, { recursive: true });
  }
  assert.equal(journal.add(ended).n, 2);
});

test("FM-50 CG-90 a kind of line, or a form, of another version is refused", () => {
  assert.throws(() => readJournal(text({ n: 1, at: AT, kind: "dreamt" }), "j"), Refusal);
  const [created] = ONE_OF_EACH;
  assert.throws(
    () => readJournal(text({ n: 1, at: AT, ...created, form: 1, new_key: 1 }), "j"),
    (error) =>
      error instanceof Refusal &&
      /form 1, written by Runizer 0\.0\.1/.test(error.message) &&
      /, then rm \.runizer\/local\/lock$/.test(error.problems[0]?.type_this ?? ""),
  );
});

test("FM-06 a key nobody knows, a missing one or a wrong value is a damaged journal, named by its line", () => {
  const good = { n: 1, at: AT, ...said("over") };
  assert.throws(() => readJournal(text({ ...good, extra: 1 }), "j"), /j, line 2: .*extra/s);
  assert.throws(() => readJournal(text({ n: 1, at: AT, kind: "noted", what: "submodules" }), "j"), /text/);
  assert.throws(() => readJournal(text({ ...good, at: "yesterday" }), "j"), /at/);
  assert.throws(() => readJournal("\n[]\n", "j"), /j, line 2/);
});

test("FM-06 every form is strict: a key more, anywhere, is refused, by the one who writes too", (t) => {
  const { journal } = made(t);
  for (const [index, line] of ONE_OF_EACH.entries())
    for (const [where, value] of withOneKeyMore(line)) {
      const place = `${line.kind} ${where}`;
      assert.throws(() => readJournal(text({ n: index + 1, at: AT, ...value }), "j"), /one_more/, place);
      assert.throws(() => journal.add(value as LineContent), /one_more/, place);
    }
});
/** The figures by model have free names; a result has its own form, that of its activity, checked when it is read. */
function* withOneKeyMore(value: object, path = ""): Generator<[string, object]> {
  if (path !== "/figures/tokens") yield [path, { ...value, one_more: 1 }];
  for (const [key, inner] of Object.entries(value)) {
    if (path === "" && key === "result") continue;
    const first = Array.isArray(inner) ? inner[0] : inner;
    if (typeof first !== "object" || first === null) continue;
    for (const [where, one] of withOneKeyMore(first, `${path}/${key}`))
      yield [where, { ...value, [key]: Array.isArray(inner) ? [one] : one }];
  }
}

test("spec-06 §9 numbers follow each other: a hole or two writers are seen", () => {
  const line = (n: number) => ({ n, at: AT, ...said("over") });
  assert.throws(() => readJournal(text(line(1), line(3)), "j"), /number 3 after 1/);
  assert.throws(() => readJournal(text(line(1), line(1)), "j"), /number 1 after 1/);
  const damaged = `${text(line(1))}\n{"n":2,"a\n${text(line(3))}`;
  assert.deepEqual(
    readJournal(damaged, "j").lines.map((one) => one.n),
    [1, 3],
  );
  assert.throws(() => readJournal(`${damaged}${text(line(7))}`, "j"), /number 7 after 3/);
  assert.throws(() => readJournal(`${damaged}${text(line(2))}`, "j"), /number 2 after 3/);
});

test("FM-53 CG-02 a line changed or taken out by somebody else stops the one who writes", (t) => {
  const { journal, path } = made(t);
  journal.add(ended);
  journal.add(ended);
  assert.equal(journal.read().lines.length, 2);
  const whole = readFileSync(path, "utf8");
  const others = [
    whole.replace("second line", "another"),
    whole.slice(whole.indexOf("\n", 1) + 1),
    "",
    `${whole}\n`,
  ];
  for (const text of others) {
    writeFileSync(path, text);
    assert.throws(() => journal.read(), /changed by something else than Runizer/);
    assert.equal(readFileSync(path, "utf8"), whole);
  }
});
