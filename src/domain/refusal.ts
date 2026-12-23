/**
 * Something asked is not possible, and the human or the assistant can do something about it (DR-08).
 * Any other error is a defect of Runizer, or a damaged file.
 */
export class Refusal extends Error {
  /** The requirement that refuses, `CG-21` for instance. */
  readonly id: string;
  /** All that was found, each with what to type or to do (CG-B6). */
  readonly problems: readonly Problem[];

  constructor(id: string, problems: readonly Problem[]) {
    super(problems.map((problem) => problem.found).join("\n"));
    this.name = "Refusal";
    this.id = id;
    this.problems = problems;
  }
}

export interface Problem {
  readonly found: string;
  readonly type_this?: string | undefined;
}
