import assert from "node:assert/strict"; import { test } from "node:test"; import { z } from "zod";
test("CG-00 a key unknown is refused", () => { assert.throws(() => z.strictObject({}).parse({ a: 1 }), /a/); });
