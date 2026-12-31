import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { runCommand, runTests, withFiles, withName } from "../../src/shell/index.ts";
import { readReport } from "../../src/shell/report.ts";

const LONG = 60_000;

test("FM-12 the name is quoted for the shell, whatever it holds", () => {
  assert.equal(withName("t -n {test}", "a b"), "t -n 'a b'");
  assert.equal(withName("t --n={test}", "it's $(rm) $& `x`"), "t --n='it'\\''s $(rm) $& `x`'");
  assert.equal(withFiles("t {files} -q", ["a b.js", "it's.js"]), "t 'a b.js' 'it'\\''s.js' -q");
  assert.equal(withFiles("t {files}", ["--config=x"]), "t './--config=x'");
});

test("CG-A0 a report: the names that passed, those that failed, those left aside", () => {
  const report = `<?xml version="1.0"?><testsuites><testsuite name="s" tests="9">
    <testcase name="total &amp; &lt;two> &quot;decimals&quot; &#233;&#xe9;" time="0.1"/>
    <testcase classname="n" name='single'></testcase>
    <testcase name="red"><failure message="no"><![CDATA[<testcase name="invented"/>]]></failure></testcase>
    <testcase name="&#x110000;"/><testcase name="broken"><error/></testcase>
    <testcase name="later"><skipped/></testcase><testcase name="DISABLED" status="notrun" />
    <testcase name="twice"/><testcase name="twice"><failure/></testcase>
    <testcase name="half"/><testcase name="half"><skipped/></testcase>
    <!-- <testcase name="in a comment"/> -->
    <testcase classname="no name"/>
    <testcase name="written">said: <system-out>failure</system-out></testcase>
  </testsuite></testsuites>`;
  assert.deepEqual(readReport(report), {
    passed: ['total & <two> "decimals" éé', "single", "\ufffd", "written"],
    failed: ["red", "broken", "twice"],
    skipped: ["later", "DISABLED", "half"],
    slowest: [{ name: 'total & <two> "decimals" éé', duration_ms: 100 }],
  });
  assert.deepEqual(readReport("not a report"), { passed: [], failed: [] });
});

test("CG-A0 a report left by another pass never speaks, and none is left", async (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(top, { recursive: true }));
  writeFileSync(join(top, "j.xml"), '<testcase name="old"/>');
  const settings = {
    run: "echo said; exit 3",
    in: ".",
    one: "echo {test} > seen; cp given.xml j.xml",
    report: "j.xml",
  };
  assert.deepEqual(await runTests(top, settings, null, "x/T1", LONG), {
    ...{ exit: 3, passed: [], failed: [], reported: false, words: "said" },
  });
  writeFileSync(join(top, "given.xml"), '<testcase name="new"/>');
  assert.deepEqual((await runTests(top, settings, "x", "x/T1", LONG)).passed, ["new"]);
  assert.deepEqual(readdirSync(top).sort(), ["given.xml", "seen"]);
  for (const run of ["true", "mkdir j.xml"])
    assert.deepEqual(await runTests(top, { ...settings, run }, null, "x/T1", LONG), {
      ...{ exit: run === "true" ? 0 : null, passed: [], failed: [], reported: false },
      words: run === "true" ? "" : "j.xml is a folder",
    });
  assert.equal((await runTests(top, settings, null, "x/T1", LONG)).exit, null);
});

test("CG-A0 a suite that writes many files is read whole, and nothing else is removed", async (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(top, { recursive: true }));
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(top, path)), { recursive: true });
    writeFileSync(join(top, path), text);
  };
  write("a/out/TEST-1.xml", '<testcase name="old"/>');
  write("a/out/notes.xml", "of the human");
  write("b/out/deep/TEST-1.xml", "another place");
  const outside = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(outside, { recursive: true }));
  mkdirSync(join(outside, "out"));
  writeFileSync(join(outside, "out/TEST-1.xml"), "of somebody else");
  symlinkSync(outside, join(top, "c"));
  write("given/1", '<testcase name="one"/><testcase name="both"/>');
  write("given/2", '<testcase name="two"/><testcase name="both"><failure/></testcase>');
  const suite = {
    run: "cp given/1 a/out/TEST-x.xml; cp given/2 b/out/TEST-y.xml",
    ...{ in: ".", one: "echo {test}", report: "*/out/TEST-*.xml" },
  };
  const { passed, failed, reported } = await runTests(top, suite, null, "x/T1", LONG);
  assert.deepEqual([passed, failed, reported], [["one", "two"], ["both"], true]);
  assert.equal((await runTests(top, suite, "x", "x/T1", LONG)).reported, false);
  assert.deepEqual(readdirSync(join(top, "a/out")), ["notes.xml"]);
  assert.deepEqual(readdirSync(join(top, "b/out")), ["deep"]);
  assert.deepEqual(readdirSync(join(outside, "out")), ["TEST-1.xml"]);
});

test("RN-11 a command that names a file not made yet is not yet; one whose program is not there cannot run", async (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(top, { recursive: true }));
  writeFileSync(join(top, "a.txt"), "");
  const shown = async (command: string, folder = ".") => {
    const asked = { id: "K1", command, in: folder, expects: { exit: 0 }, lasts: false };
    return (await runCommand(top, asked, "x/P1", LONG)).showed;
  };
  for (const one of ["bash tools/new.sh", "bash new.sh", "CI=1 ./tools/new.sh"])
    assert.equal(await shown(one), "unmet", one);
  assert.equal(await shown("true", "new"), "unmet");
  for (const one of ["not-a-program", "not-a-program --all ./a.txt", "/not/a/program"])
    assert.equal(await shown(one), "cannot", one);
  assert.equal(await shown("true", "a.txt"), "cannot");
});

test("CG-AG a command that never ends is stopped with all that it started, and says so", async (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(top, { recursive: true }));
  // One child leaves its group: it would go on, and write, once its father is killed.
  const run =
    "echo '<testcase name=\"early\"/>' > j.xml; echo begun; (setsid sh -c 'sleep 2; touch late' &) ; sleep 60";
  const suite = { run, one: run, in: ".", report: "j.xml" };
  const from = performance.now();
  const ended = await runTests(top, suite, null, "never/P1", 300);
  assert.ok(performance.now() - from < 2000);
  assert.equal(ended.exit, null);
  assert.match(ended.stopped ?? "", /^stopped after .* min, as it did not end: echo/);
  assert.equal(ended.words, "begun");
  assert.deepEqual(ended.passed, []);
  await new Promise((resolve) => setTimeout(resolve, 2200));
  assert.deepEqual(readdirSync(top), []);
});

test("CG-AG a command that has emptied its environment is stopped too", async (t) => {
  const top = mkdtempSync(join(tmpdir(), "runizer-"));
  t.after(() => rmSync(top, { recursive: true }));
  const run = "exec env -i sleep 5";
  const from = performance.now();
  const ended = await runTests(top, { run, one: run, in: ".", report: "j.xml" }, null, "bare/P1", 300);
  assert.ok(performance.now() - from < 2000);
  assert.match(ended.stopped ?? "", /it did not end: exec env/);
});

test("a result file says how long each test took; one that says nothing of it has no duration", () => {
  const report =
    '<testcase name="slow" time="1.5"/><testcase name="mute"/><testcase name="old" time="1,000.5"/>';
  assert.deepEqual(readReport(report).slowest, [
    { name: "slow", duration_ms: 1500 },
    { name: "old", duration_ms: 1000500 },
  ]);
});
