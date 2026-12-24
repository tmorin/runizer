// Starts a wave as `runizer start "<need>"` will, once its roadmap is read by another agent (WP-26, change 5).
import { start } from "../../src/commands/index.ts";
import { ending, followed, stopped, willDo } from "../../src/queries/index.ts";

const [need = ""] = process.argv.slice(2);
const ended = await start({ what: "wave", need, title: null, place: process.cwd() }, (line) => {
  const text = line.kind === "created" ? willDo(line) : followed(line);
  if (text !== null) console.log(text);
});
if (ended.outcome === "refused") console.log(ended.problems);
else if (ended.outcome === "ended") console.log(ending(ended.state, ended.defect));
else console.log(stopped(ended.state, ended.defect));
