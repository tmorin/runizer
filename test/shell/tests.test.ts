import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runTests, withName } from "../../src/shell/index.ts";
import { readReport } from "../../src/shell/report.ts";

test("FM-12 the name is quoted for the shell, whatever it holds", () => {
  assert.equal(withName("t -n {test}", "a b"), "t -n 'a b'");
  assert.equal(withName("t --n={test}", "it's $(rm) $& `x`"), "t --n='it'\\''s $(rm) $& `x`'");
});

test("CG-A0 a report: the names that passed, those that failed, none left aside", () => {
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
  assert.deepEqual(await runTests(top, settings, null, "x/T1"), {
    ...{ exit: 3, passed: [], failed: [], reported: false, words: "said" },
  });
  writeFileSync(join(top, "given.xml"), '<testcase name="new"/>');
  assert.deepEqual((await runTests(top, settings, "x", "x/T1")).passed, ["new"]);
  assert.deepEqual(readdirSync(top).sort(), ["given.xml", "seen"]);
  for (const run of ["true", "mkdir j.xml"])
    assert.deepEqual(await runTests(top, { ...settings, run }, null, "x/T1"), {
      ...{ exit: run === "true" ? 0 : null, passed: [], failed: [], reported: false },
      words: run === "true" ? "" : "j.xml is a folder",
    });
  assert.equal((await runTests(top, settings, null, "x/T1")).exit, null);
});
