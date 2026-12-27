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
  // `/app`, `/tmp` or `/root` are nobody's, and may be the address of a page.
  const places = known.filter(([path]) => path.lastIndexOf("/") > 0).sort(([a], [b]) => b.length - a.length);
  // A tool may name a folder of its own after the project: `/a/shop` is `-a-shop`.
  const written = new RegExp(
    `(?<![\\w.~-])(?:${places.map(([path]) => path.replace(/[^A-Za-z0-9]/g, "-")).join("|")})(?![A-Za-z0-9])[\\p{L}\\p{N}_.-]*`,
    "gu",
  );
  const inAll = (one: unknown): unknown => {
    if (typeof one === "string")
      return places.reduce(
        (said, [path, name]) => said.replace(whole(path), () => name),
        places.length > 0 ? one.replace(written, "-") : one,
      );
    if (Array.isArray(one)) return one.map(inAll);
    if (typeof one !== "object" || one === null) return one;
    return Object.fromEntries(Object.entries(one).map(([key, held]) => [inAll(key), inAll(held)]));
  };
  return inAll(value);
}

/** What may touch a path without being a part of it: an option (`-I/a/shop`), a colour or a line end, true or written. */
const STUCK = [
  "(?:^|\\s)-{1,2}[\\w-]+",
  "(?:\\u001b|\\\\(?:u001b|x1b|033|e))\\[[\\d;]*[A-Za-z]",
  "\\\\[nrt]",
];
/** Not `/a/shop` in `/a/shop2`, nor in `b/a/shop`. */
const whole = (path: string): RegExp =>
  new RegExp(
    `(?:(?<![\\w.~-])|(?<=${STUCK.join("|")}))${path.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}(?![\\w-]|\\.\\w)`,
    "g",
  );
