// The state after some lines, numbered and dated as the journal does.
import { type LineContent, stateAfter } from "../../src/domain/index.ts";

export const after = (...lines: LineContent[]) =>
  stateAfter(lines.map((line, index) => ({ n: index + 1, at: "2026-12-24T10:00:00.000Z", ...line })));
