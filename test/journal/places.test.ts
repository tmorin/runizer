import assert from "node:assert/strict";
import { homedir } from "node:os";
import { test } from "node:test";
import { withoutPlaces } from "../../src/journal/places.ts";

const TOP = "/srv/customer/shop";

for (const [what, said, expected] of [
  ["the top of the project", `read ${TOP}/src/a.js:3`, "read ./src/a.js:3"],
  ["between quotes", `cd "${TOP}" && ls`, 'cd "." && ls'],
  ["a folder beside it", "see /srv/customer/other/x", "see ../other/x"],
  ["another one that begins in the same way", "/srv/customer/shop2/x", "../shop2/x"],
  ["the home folder", `${homedir()}/.cache/x`, "~/.cache/x"],
] as const)
  test(`FM-09 no folder of the machine is kept: ${what}`, () =>
    assert.equal(withoutPlaces(said, TOP), expected));

for (const said of [
  "https://x.org/srv/customer/shop",
  "/usr/bin/env node 2>/tmp/err",
  "GET /home/dashboard and /Users/42",
  "WORKDIR /home/somebody/app",
  "src/home/page.js",
])
  test(`FM-09 what is not a folder of this machine is left: ${said}`, () =>
    assert.equal(withoutPlaces(said, TOP), said));

test("FM-09 every text is looked at, however deep, and the rest is left as it is", () => {
  const value = { n: 1, on: null, files: [{ path: `${TOP}/a` }], ok: true };
  assert.deepEqual(withoutPlaces(value, TOP), { n: 1, on: null, files: [{ path: "./a" }], ok: true });
});
