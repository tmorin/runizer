// Git, and the files of the project.
export { branchTaken, isMerging, onNewBranch, type Position, position, setAside, unstage } from "./branch.ts";
export { type Committed, commit, endsWith, madeSince } from "./commit.ts";
export {
  files,
  follows,
  hideLocal,
  ignoredBy,
  ignores,
  kept,
  look,
  type Project,
  uncommitted,
  unseenSince,
} from "./look.ts";
export {
  between,
  type Change,
  changedSince,
  namesFollowed,
  type Point,
  putBack,
  saveAsBefore,
  takePoint,
  withThose,
} from "./point.ts";
