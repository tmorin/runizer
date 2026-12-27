import assert from "node:assert/strict";
import { homedir } from "node:os";
import { test } from "node:test";
import { withoutPlaces } from "../../src/journal/places.ts";

const HOME = homedir();
const TOP = "/srv/customer/shop";

for (const [what, said, expected] of [
  ["the top of the project", `read ${TOP}/src/a.js:3`, "read ./src/a.js:3"],
  ["between quotes", `cd "${TOP}" && ls`, 'cd "." && ls'],
  ["a folder beside it", "see /srv/customer/other/x", "see ../other/x"],
  ["another one that begins in the same way", "/srv/customer/shop2/x", "../shop2/x"],
  ["after an option", `cc -I${TOP}/include`, "cc -I./include"],
  ["after a long option", `x --prefix${TOP} -isystem${TOP}/a`, "x --prefix. -isystem./a"],
  ["after a colour written in a text", `\\x1b[1m${TOP}/a.js`, "\\x1b[1m./a.js"],
  ["after a colour", `\u001b[31m${TOP}/a.js\u001b[0m`, "\u001b[31m./a.js\u001b[0m"],
  ["after a line end written in a text", `a\\n${TOP}/a.js`, "a\\n./a.js"],
  ["in an address of a file", `file://${TOP}/a.js`, "file://./a.js"],
  ["the home folder", `${HOME}/.cache/x`, HOME.lastIndexOf("/") > 0 ? "~/.cache/x" : `${HOME}/.cache/x`],
  [
    "a folder that a tool named after the project",
    "read /x/projects/-srv-customer-shop/a.txt",
    "read /x/projects/-/a.txt",
  ],
  ["the same, for one of its folders", "cat -srv-customer-shop-café/a.txt", "cat -/a.txt"],
] as const)
  test(`FM-09 no folder of the machine is kept: ${what}`, () =>
    assert.equal(withoutPlaces(said, TOP), expected));

for (const said of [
  "https://x.org/srv/customer/shop",
  "/usr/bin/env node 2>/tmp/err",
  "GET /home/dashboard and /Users/42",
  "WORKDIR /home/somebody/app",
  "src/home/page.js",
  "npm run a-srv-customer-shop",
  "see /docs/-srv-customers-guide.md",
])
  test(`FM-09 what is not a folder of this machine is left: ${said}`, () =>
    assert.equal(withoutPlaces(said, TOP), said));

test("FM-09 a project at the top of the machine does not take the pages of a site for its files", () => {
  assert.equal(withoutPlaces("GET /app/users", "/app"), "GET /app/users");
  assert.equal(withoutPlaces("in /tmp/other", "/tmp/shop"), "in /tmp/other");
});

test("FM-09 every text is looked at, however deep, and the rest is left as it is", () => {
  const value = { n: 1, on: null, files: [{ path: `${TOP}/a` }], [`${TOP}/b`]: true };
  assert.deepEqual(withoutPlaces(value, TOP), { n: 1, on: null, files: [{ path: "./a" }], "./b": true });
});
