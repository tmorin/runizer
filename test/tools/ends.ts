// What a human sees and types once a run has ended.
import { execFileSync } from "node:child_process";
import { chmodSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import type { Project } from "./project.ts";

export const page = (project: Project, name = "result") =>
  project.read(`${project.runs().at(-1)}/${name}.md`);
export const status = (project: Project) => project.status();
/** The lines that the human copies from the page: they start with four spaces. */
export const toType = (project: Project, name = "result") =>
  [...page(project, name).matchAll(/^ {4}(?!- )(.+)$/gm)].map((one) => one[1] ?? "");
export const type = (project: Project, line = "false") =>
  execFileSync("sh", ["-c", line], { cwd: project.top, env: project.env, stdio: "pipe" });
export const hook = (project: Project, name: string, text: string) => {
  project.write(`.git/hooks/${name}`, `#!/bin/sh\n${text}\n`);
  chmodSync(join(project.top, ".git/hooks", name), 0o755);
};
/** What an agent leaves alive: it writes in a file as soon as the test lets it, and not after a delay to wait for. */
export const writesLate = (path: string) =>
  `(while [ -d .git ] && [ ! -e .git/go ]; do sleep 0.05; done; echo late > ${path})`;
export const letItWrite = async (project: Project) => {
  project.write(".git/go", "");
  await wait(500);
};
