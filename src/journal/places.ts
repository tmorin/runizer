// What the project keeps may be public: no folder of this machine goes in it (FM-09).
import { dirname } from "node:path";
import { HOME } from "../process/index.ts";

/** The same value, whose texts name places from the project: `.` is its top, `..` the folder that holds it. */
export function withoutPlaces<T>(value: T, top: string): T;
export function withoutPlaces(value: unknown, top: string): unknown {
  // Only the true folders of this machine: `/home/` alone may be a page of the project, or a folder of its image.
  const known: [string, string][] = [
    [top, "."],
    [dirname(top), ".."],
    [HOME, "~"],
  ];
  const places = known.filter(([path]) => path.length > 1).sort(([a], [b]) => b.length - a.length);
  const inAll = (one: unknown): unknown => {
    if (typeof one === "string")
      return places.reduce((said, [path, name]) => said.replace(whole(path), () => name), one);
    if (Array.isArray(one)) return one.map(inAll);
    if (typeof one !== "object" || one === null) return one;
    return Object.fromEntries(Object.entries(one).map(([key, held]) => [key, inAll(held)]));
  };
  return inAll(value);
}

/** Not `/a/shop` in `/a/shop2`, nor in `/b/a/shop`. */
const whole = (path: string): RegExp =>
  new RegExp(`(?<![\\w.~-])${path.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}(?![\\w-]|\\.\\w)`, "g");
