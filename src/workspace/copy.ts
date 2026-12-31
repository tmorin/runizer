// A copy of the project as one commit holds it, away from the project, where nothing keeps a trace of it.
import { dirname } from "node:path";
import { makeFolder, removeFolder } from "../files/index.ts";
import { git } from "./git.ts";

/** It takes the objects of the project where they are: a copy costs only its files. Returns why it could not be made. */
export async function copyAt(top: string, commit: string, place: string): Promise<string | null> {
  removeFolder(place);
  makeFolder(dirname(place));
  const cloned = await git(top, ["clone", "--quiet", "--shared", "--no-checkout", top, place]);
  const ended = cloned.exit === 0 ? await git(place, ["checkout", "--quiet", "--detach", commit]) : cloned;
  return ended.exit === 0 ? null : ended.err.trim() || "git makes no copy";
}
