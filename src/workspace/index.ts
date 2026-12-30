// Git, and the files of the project.
export {
  branchTaken,
  indexLock,
  isMerging,
  lacked,
  markedCommit,
  onNewBranch,
  type Position,
  position,
  pushCommit,
  pushTarget,
  setAside,
  tipOf,
  unstage,
} from "./branch.ts";
export { type Committed, commit, madeSince } from "./commit.ts";
export {
  files,
  follows,
  hideLocal,
  ignoredBy,
  ignores,
  isUncommitted,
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
  isKept,
  namesFollowed,
  type Point,
  putBack,
  saveAsBefore,
  saveAsNow,
  saveStaged,
  takePoint,
  withThose,
} from "./point.ts";
