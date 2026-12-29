// The command of the account that tells the human (CG-6A), and what it was told.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Project } from "./project.ts";

export const setTell = ({ env }: Project, command: string) => {
  mkdirSync(`${env["HOME"]}/.config/runizer`, { recursive: true });
  writeFileSync(`${env["HOME"]}/.config/runizer/config.yaml`, `tell: ${JSON.stringify(command)}\n`);
};
export const told = ({ env }: Project) =>
  readFileSync(`${env["HOME"]}/told`, "utf8")
    .trim()
    .split("\n")
    .map((one) => JSON.parse(one));
