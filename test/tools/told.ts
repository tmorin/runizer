// The command of the account that tells the human (CG-6A), and what it was told.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Project } from "./project.ts";

export const setTell = ({ env }: Project, command: string) => {
  mkdirSync(`${env["HOME"]}/.config/runizer`, { recursive: true });
  writeFileSync(`${env["HOME"]}/.config/runizer/config.yaml`, `tell: ${JSON.stringify(command)}\n`);
};
/** A first message is there whole: the file exists before its line is written. */
export const hasTold = ({ env }: Project) =>
  existsSync(`${env["HOME"]}/told`) && readFileSync(`${env["HOME"]}/told`, "utf8").endsWith("\n");
export const told = ({ env }: Project) =>
  readFileSync(`${env["HOME"]}/told`, "utf8")
    .trim()
    .split("\n")
    .map((one) => JSON.parse(one));
