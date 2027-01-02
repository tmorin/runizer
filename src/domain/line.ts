// The lines of the journal (spec-06, section 9). Only the kinds that this version writes: another one makes
// the journal unreadable for it (FM-50). A key that is not here is refused (FM-06).
import { z } from "zod";
import { EFFORTS, SIZES } from "./model.ts";
import { runForm, taskForm, WORKS } from "./statements.ts";

/** Its files are names that git gave, kept as they are. */
const taskOfScript = taskForm.extend({ files: z.array(z.string()).min(1) });
const nameOfAdded = z.string().regex(/^fix[1-9]$/);

/** In dollars, for all the work, and how it came: typed, or passed on by an assistant (CG-75). */
export const new_limit = z.strictObject({
  total: z.number().positive(),
  by: z.enum(["typed", "passed-on"]),
});
/** The number of this form of journal (FM-05). */
export const JOURNAL_FORM = 28;

/** Of a need, or of the words of an answer: it goes in one line of the journal (FM-51), and in every brief. */
export const LONGEST_NEED = 10_000;

const time = z.iso.datetime({ precision: 3 });
/** Also the name of a folder and of a branch: nothing else than what `shortName` gives (CG-08). */
export const work_id = z.string().regex(/^\d{8}-[a-z0-9-]+-[0-9a-f]{4}$/);
const launchName = z.string().regex(/^L[1-9]\d*$/);
const testsName = z.string().regex(/^P[1-9]\d*$/);
const taskName = z.string().regex(/^T[1-9]\d*$/);
/** Of the roadmap, a part of one of them (WV-65), or added (WV-66). */
const runName = z
  .string()
  .regex(/^r\d\d[a-z]?$/)
  .or(nameOfAdded);
export const isRunName = (name: string): boolean => runName.safeParse(name).success;
/** The run whose place this one took with others, if it is a part (WV-65). */
export const cutFrom = (name: string): string | undefined => /^(r\d\d)[a-z]$/.exec(name)?.[1];
export const questionName = z.string().regex(/^q-[1-9]\d*$/);
const count = z.int().nonnegative();
const command = z.string().min(1);

const size = z.enum(SIZES);
/** Tests that one command runs, and that one names. */
const suite = z.strictObject({
  ...{ run: command, in: z.string(), one: command, report: z.string() },
  /** The tests that these files concern, and some that are quick (CG-A5). */
  ...{ related: command.optional(), fast: command.optional() },
  /** Of the time, how much complete passes may take, in % (CG-A3). */
  share: z.int().min(1).max(100).optional(),
});
export type Suite = z.infer<typeof suite>;
/** What cannot be undone, known by these three in any plan: one letter changed, it is another one (CG-65). */
const planAction = z.strictObject({ command: z.string(), in: z.string(), target: z.string() });
export type PlanAction = z.infer<typeof planAction>;

/** The settings, once the defaults are applied: they are copied in the journal (CG-23). */
export const settingsRead = z.strictObject({
  harness: z.string().nullable(),
  profile: z.enum(["LOW", "HIGH"]),
  instruction: z.string().nullable(),
  /** The paths that no agent may change; a folder ends with `/`. */
  off_limits: z.array(z.string()).optional(),
  /** Said by the human before any work (CG-6G): what the script may run without a question, and what it never runs. */
  actions: z
    .strictObject({
      allow: z.array(planAction),
      never: z.array(planAction.pick({ command: true, target: true }).partial()),
    })
    .optional(),
  /** Empty: nobody gave it, and it is looked for first (CG-A0). */
  test: z.array(suite),
  /** What makes a copy of the project ready for its tests (CG-A9): given, or found, with them. */
  prepare: z.strictObject({ run: command, in: z.string() }).optional(),
  /** Said by the human in the settings: the branch of a reached work is pushed (CG-82). */
  exit: z.literal("push").optional(),
  commit_trailer: z.string().nullable(),
  /** The instruction file for agents points to the index of knowledge (KN-55). */
  index_line: z.literal(true).optional(),
  /** The limit of cost, in dollars (CG-75). */
  cost: z.number().positive().nullable(),
  /** Those that the project adds to the short list (CG-18), as the harness writes them. */
  tools: z.array(z.string()).optional(),
  /** By harness, then by size: what replaces the model of the adapter (CG-33). */
  models: z.record(z.string(), z.partialRecord(size, z.string())),
});
export type SettingsRead = z.infer<typeof settingsRead>;

/** The phases of a run that make its plan, before any code. */
export const PLAN = ["needs", "design", "planning"] as const;
export const ofPhase = (one: string): one is (typeof PLAN)[number] => PLAN.some((name) => name === one);
export const PHASES = [...PLAN, "code", "verification", "retrospective", "diagnosis", "closing"] as const;
const phase = z.enum(PHASES);
/** The states that this version reaches: of a run, of a wave, then of a task. */
const anyState = z.enum([
  ...([
    "not-started",
    "running",
    "given-up",
    "split",
    "done",
    "analysing",
    "supervising",
    "closing",
  ] as const),
  ...(["waiting", "closed", "pending", "passed"] as const),
]);

/** The steps of a wave that one reader reads together. */
export const ANALYSIS = ["findings", "cause", "objective", "solution"] as const;
/** The steps of a wave that an agent makes, in order. */
export const STEPS = [...ANALYSIS, "roadmap"] as const;
/** Where the work may stop, and go on (CG-50). */
export const PLACES = [...STEPS, ...PLAN, "code", "verification"] as const;
export type Place = (typeof PLACES)[number];
const OF_WAVE = [
  ...STEPS,
  ...(["review-analysis", "review-roadmap", "observation", "review-observation"] as const),
  /** Of a change of the plan: here, of a run added (CG-52). */
  "review-request",
] as const;
export type WaveActivity = (typeof OF_WAVE)[number];
/** Before a run or a wave, when nobody gave the test command. */
export const SEARCH = ["test-command", "review-test-command"] as const;
const OF_RUN = [
  ...SEARCH,
  ...(["needs", "design", "planning", "review-plan"] as const),
  ...(["task", "read-task", "light-work", "verification", "diagnosis"] as const),
  // What is learnt; `knowledge` is that of the closing of a wave.
  ...(["retrospective", "knowledge", "review-knowledge"] as const),
] as const;
export const LEARNING: readonly Activity[] = ["retrospective", "knowledge", "review-knowledge"];
export const isSearch = (activity: Activity): boolean => SEARCH.some((one) => one === activity);
export type RunActivity = (typeof OF_RUN)[number];
const activity = z.enum([...OF_WAVE, ...OF_RUN]);
export type Activity = z.infer<typeof activity>;
export const ofWave = (one: Activity): one is WaveActivity => OF_WAVE.some((name) => name === one);
/** What one reader reads whole: the parts, in the order in which they are made. */
const DOCUMENTS: readonly Document[] = [
  { parts: ["test-command"], reader: "review-test-command" },
  { parts: ANALYSIS, reader: "review-analysis" },
  { parts: ["roadmap"], reader: "review-roadmap" },
  { parts: PLAN, reader: "review-plan" },
  { parts: ["task"], reader: "read-task" },
  { parts: ["observation"], reader: "review-observation" },
  // The knowledge of a closing is read as a retrospective is.
  { parts: ["retrospective"], reader: "review-knowledge" },
];
export type Reader =
  | "review-test-command"
  | "review-analysis"
  | "review-roadmap"
  | "review-plan"
  | "read-task"
  | "review-observation"
  | "review-knowledge";
export type Part =
  "test-command" | (typeof STEPS)[number] | (typeof PLAN)[number] | "task" | "observation" | "retrospective";
interface Document {
  readonly parts: readonly [Part, ...Part[]];
  readonly reader: Reader;
}
export function documentOf(activity: Part | Reader): Document;
export function documentOf(activity: Activity): Document | undefined;
export function documentOf(activity: Activity): Document | undefined {
  return DOCUMENTS.find(({ parts, reader }) => [...parts, reader].some((one) => one === activity));
}
export const ofPart = (activity: Activity): activity is Part =>
  ["test-command", ...STEPS, ...PLAN, "task", "observation", "retrospective"].some((one) => one === activity);
export const isReader = (one: Activity): one is Reader => documentOf(one)?.reader === one;
/** It judges the work of another, and changes nothing. */
export const reads = (one: Activity): boolean => /^(review-|read-|verification$)/.test(one);
/** Only these may change the files (AG-20). */
/** Where Runizer keeps what is never committed, from the top of the project. */
export const LOCAL = ".runizer/local";
/** What the project keeps of each wave, or run alone: the journal, and the pages made from it (S-173). */
export const WAVES = ".runizer/waves";
/** The needs filed for later, one file each (CG-09). */
export const NEEDS = ".runizer/needs";
/** Where the script keeps the test command that was found (KN-27). */
export const TEST_ITEM = "docs/knowledge/operational/test-command.md";
/** The restore points, and what a stop in the middle of a change needs: gone, all is done, its page too. */
export const RESTORE = `${LOCAL}/restore`;
/** Where any agent may try something, and write its logs: made for each launch, and removed after it (AG-14). */
export const TRIES_IN = `${LOCAL}/try`;
export const mayChange = (one: Activity): boolean => one === "task" || one === "light-work";

/** Tokens by kind; `null` is "unknown", never zero (CG-72). */
const tokens = z.strictObject({
  input: count.nullable(),
  output: count.nullable(),
  cache_read: count.nullable(),
  cache_write: count.nullable(),
});
export type Tokens = z.infer<typeof tokens>;

const state = z.strictObject({
  kind: z.literal("state"),
  of: z.enum(["run", "wave", "task"]),
  task: taskName.optional(),
  /** Begins a run of a wave: the lines that follow are of this run, until its end. `commit`: where the project is then,
   * or when a wave closes. */
  run: runName.optional(),
  commit: z.string().optional(),
  /** Of a wave that closes: its files are not those of its last complete pass (CG-A4). */
  untested: z.literal(true).optional(),
  /** Of a run whose commit a hook changed: the state of its files then, to verify them again (RN-72). */
  after: z.string().optional(),
  from: anyState,
  to: anyState,
  phase: phase.optional(),
  /** Of a wave that is `analysing`: from 1 to 5. */
  step: z.int().min(1).max(STEPS.length).optional(),
  /** Of a wave that is `closed`. */
  result: z.enum(["reached", "partly", "not-reached"]).optional(),
  why: z.string(),
  subject: z.string().optional(),
});

const timed = z.array(z.strictObject({ name: z.string(), duration_ms: count }));
const notGreen = z.strictObject({ red: z.array(z.string()), unstable: z.array(z.string()) });
/** What the last work of this folder knew of the tests (FM-55): its pass is that of the start of this one. */
export const passBefore = z.strictObject({
  ...{ files: z.string(), duration_ms: count, passed: count, failed: count },
  ...{ samples: z.array(z.string()), slowest: timed.optional(), known: notGreen },
  /** How long the agents have worked since this pass: the clock goes on (CG-A1). */
  worked_ms: count,
});

/** What a line of the working process may hold, without `n` nor `at`. */
const changes = z.array(z.strictObject({ path: z.string(), how: z.enum(["added", "changed", "removed"]) }));
const contents = [
  z.strictObject({
    kind: z.literal("created"),
    form: z.literal(JOURNAL_FORM),
    runizer: z.string(),
    what: z.enum(["run", "wave"]),
    id: work_id,
    title: z.string(),
    need: z.string().min(1),
    /** Filed by a work (CG-09): the words of its agents, not of the human. */
    need_filed: z.literal(true).optional(),
    settings: settingsRead,
    /** Its `test` comes from knowledge: if it fails its try, it is looked for (KN-27). */
    test_remembered: z.literal(true).optional(),
    /** Absent: no work left its tests here, or not with this test command, and a complete pass is made (CG-A3). */
    tests: passBefore.optional(),
    harness: z.string(),
    harness_version: z.string().nullable(),
    /** The model of each size, for all the launches. */
    models: z.record(size, z.string()),
    /** The start: its branch, its commit, the files unknown to git (CG-83). */
    repositories: z.strictObject({
      main: z.strictObject({
        path: z.literal("."),
        origin: z.string(),
        /** Where the run works; made just before the code (FM-31). */
        branch: z.string(),
        commit: z.string(),
        /** The first ones; `foreign_count` says how many there are. */
        foreign: z.array(z.string()),
        foreign_count: count,
        /** With `exit: push`: the hash of where a push would go at the start (WV-81). */
        push_to: z.string().optional(),
      }),
    }),
    /** The state of all the files: a cut goes back to the last one that a line holds (FM-52). */
    files: z.string(),
  }),
  state,
  z.strictObject({
    kind: z.literal("launch-started"),
    launch: launchName,
    activity,
    task: taskName.optional(),
    work: z.enum(WORKS).optional(),
    /** `malformed`: once more, after no result or a wrong form (CG-15). `rework`: refused by its reader.
     * `returned`: by the verification of the whole (RN-55). `cut`: the one before was, and is done again (CG-90). */
    why: z.enum(["first", "malformed", "rework", "returned", "cut"]),
    attempt: z.int().positive(),
    /** What the activity needs, then what the profile gives (CG-31). */
    size_wanted: size,
    size,
    effort: z.enum(EFFORTS),
    model_asked: z.string(),
    inputs_bytes: count,
    may_change: z.boolean(),
    /** The items of knowledge whose text was given, and the size of all that was given of it (KN-44). */
    knowledge: z.array(z.string()).optional(),
    knowledge_bytes: count.optional(),
    /** The state of all the files before it, or before the one that it does once more (CG-85). */
    restore: z.string(),
  }),
  z.strictObject({
    kind: z.literal("launch-ended"),
    launch: launchName,
    /** `stopped`: by Runizer, as it completed no step (CG-16). */
    ended: z.enum(["answered", "no-result", "unavailable", "stopped"]),
    /** `cost_usd`: that of the harness, absent when it gives none (FM-21). */
    figures: z.strictObject({
      ...{ duration_ms: count, tokens: z.record(z.string(), tokens) },
      cost_usd: z.number().nonnegative().optional(),
    }),
    tools_refused: z.array(z.strictObject({ to: z.enum(["write", "run", "other"]), what: z.string() })),
  }),
  /** What moved in the project during a launch, whoever did it (CG-8A). */
  z.strictObject({
    kind: z.literal("changed"),
    launch: launchName,
    count,
    /** The first ones; `count` says how many there are. */
    files: changes,
    /** Those that held work of the human, not committed, when a launch that may write began (CG-88). */
    yours: z.array(z.string()),
    /** Files that git ignores, written meanwhile: no copy, not in the commit. The first ones, then how many. */
    ignored: z.array(z.string()),
    ignored_count: count,
    /** The state of all the files after it: what is verified is tied to it (CG-8B). */
    after: z.string(),
    /** Put back as before (CG-14). */
    undone: z.boolean(),
    /** Changed by the code, and named by nobody: put back, what the author said being whole (RN-51). */
    taken_out: z.array(z.string()).optional(),
    /** Where their copies are, if `saved` holds what the human had written. */
    taken_out_saved: z.string().optional(),
    /** What it changed of `off_limits`, and what became of it: the work counts as failed (CG-14). */
    off_limits: z.string().optional(),
    /** Knowledge written by an agent: put back (KN-20). */
    knowledge: z.array(z.string()).optional(),
    knowledge_saved: z.string().optional(),
    /** Where copies are: of what was undone or taken out, or of files of the human as they were. */
    saved: z.string().nullable(),
    /** An agent has made a commit, or changed branch. */
    moved: z.string().nullable(),
  }),
  z.strictObject({
    kind: z.literal("judged"),
    launches: z.array(launchName).min(1),
    by: z.literal("script"),
    passed: z.boolean(),
    errors: z.array(z.string()),
    /** In the right form, but not what was awaited: handed back, or a question. */
    instead: z.string().optional(),
  }),
  /** With the whole result: the journal is enough to know what was decided (S-173). */
  z.strictObject({ kind: z.literal("accepted"), launch: launchName, activity, result: z.looseObject({}) }),
  z.strictObject({
    kind: z.literal("tests-started"),
    tests: testsName,
    /** All the tests; those that the change can break: `names` are then those of the checks alone; one known test, to try the way to run one; the test of a check; the command of a check or of a
     * fact: `names` holds its name, and `seen` too once it gave what was announced (CG-1A). */
    scope: z.enum(["complete", "partial", "sample", "check", "command"]),
    /** The names looked for. */
    names: z.array(z.string()),
    /** The state of the files before it: what it writes is put back, even if it is cut (EN-39). */
    restore: z.string(),
  }),
  z.strictObject({
    kind: z.literal("tests-ended"),
    tests: testsName,
    /** That of a command, and no test is counted. */
    command: z.literal(true).optional(),
    duration_ms: count,
    exit: z.int().nullable(),
    passed: count,
    failed: count,
    /** Those of the names looked for that passed. */
    seen: z.array(z.string()),
    /** One name that passed, to try the way to run one test. */
    samples: z.array(z.string()).optional(),
    /** Of the first pass that is good: the names that say nothing of the work to come (CG-A8). */
    known: notGreen.optional(),
    /** Of a later one: what those newly red were where the work began, whose files nobody had tested (CG-A9). */
    before: z
      .strictObject({
        ...{ red: z.array(z.string()), green: z.array(z.string()) },
        /** Broken by a run done before this one; in `red` too if no run may be added to repair them (WV-66). */
        earlier: z.array(z.string()).optional(),
        /** No copy could tell if an earlier run broke them. */
        unsure: z.array(z.string()).optional(),
      })
      .optional(),
    /** Of a later one: the first of those newly red, then how many more (CG-A9). */
    newly: z.array(z.string()).optional(),
    /** Of a complete one: those that the partial passes since the last one had let pass, by their first names (CG-AB). */
    missed: z.strictObject({ count: z.int().min(1), names: z.array(z.string()) }).optional(),
    /** Of a later one: those that were red, and pass. */
    fixed: z.array(z.string()).optional(),
    /** Of a partial one: the first of those that it left to the next complete pass, then how many more (CG-A6). */
    left: z.array(z.string()).optional(),
    /** The same of those whose name no command may be given (FM-12). */
    unnamed: z.array(z.string()).optional(),
    /** Of a complete pass (CG-AH). */
    slowest: timed.optional(),
    /** Why this pass proves nothing. */
    problem: z.string().nullable(),
    /** The state of all the files after it, what it wrote put back. */
    files: z.string(),
  }),
  z.strictObject({
    kind: z.literal("checked"),
    check: z.string(),
    answer: z.enum(["not-yet", "already-true", "yes", "no", "cannot-tell"]),
    proof: z.string(),
  }),
  /** Made by the script: a task, for what the verification of the whole refused (RN-55); or a run, while
   * another waits, or at a closing, that takes the wave back to its runs (WV-66). */
  z.strictObject({
    kind: z.literal("statement-written"),
    statement: z.discriminatedUnion("type", [taskOfScript, runForm.extend({ id: nameOfAdded })]),
  }),
  /** A run waits for the one that is added (WV-51): what it made is put back. `kept`: its reference in git, or a folder. */
  z.strictObject({
    ...{ kind: z.literal("set-aside"), run: runName, kept: z.string().optional() },
    /** Its files that somebody else had changed since they were looked at: as they were then, they are in `kept` only. */
    others: z.array(z.string()).optional(),
    /** The state of all the files after it. */
    files: z.string(),
  }),
  /** It goes on, on the commit where the project is now (WV-52). */
  z.strictObject({
    ...{ kind: z.literal("taken-again"), run: runName, commit: z.string() },
    /** Why its work does not fit any more (WV-53): it is not there. */
    unfit: z.string().optional(),
    /** The state of the files that its work is put on, and what it changes in them. */
    restore: z.string(),
    changed: z.strictObject({ files: changes, count, after: z.string() }).optional(),
    files: z.string(),
  }),
  /** Changed by others during the work (CG-88), or by the tests (EN-39). */
  z.strictObject({
    kind: z.literal("foreign-change"),
    files: z.array(z.string()),
    /** By the tests, in files that git follows: they are as before again. Otherwise, all is left alone. */
    put_back: z.boolean(),
    /** Where the copies are: what the tests wrote if it was put back, what was there before otherwise. */
    saved: z.string().nullable(),
  }),
  /** Asked by a signal, `pause` or that of the machine (CG-93). `files`: their state, as somebody may work here meanwhile (CG-89). */
  z.strictObject({
    kind: z.literal("paused"),
    /** Asked, or something is to be put right (CG-91). */
    reason: z.enum([
      "asked",
      "right-missing",
      "project-moved",
      "set-up-changed",
      "files-changed",
      "yours-changed",
      "agent-silent",
      "harness-unavailable",
      "tests-elsewhere",
    ]),
    /** What is to be put right. */
    text: z.string(),
    /** A new limit of cost, if the start that gave it stopped there (CG-75). */
    limit: new_limit.optional(),
    /** Absent while the project is elsewhere: those files are not of this work (CG-90). */
    files: z.string().optional(),
    /** What it cut is undone: where the copies are, and which files (CG-93). */
    saved: z.string().optional(),
    undone: z.string().optional(),
  }),
  /** The work stops until the human answers (CG-60). */
  z.strictObject({
    kind: z.literal("question-opened"),
    question: questionName,
    run: runName.optional(),
    /** The step or the phase where it stopped, and why: in one word, then in full. */
    phase: z.enum(PLACES),
    cause: z.string(),
    why: z.string(),
    asks: z.string(),
    /** What cannot be undone, that an answer may allow (CG-67). */
    action: planAction.optional(),
    /** `goes_on_at`: where the work goes on if it is taken; `null`, it is given up. */
    options: z
      .array(
        z.strictObject({
          ...{ id: z.string(), option: z.string(), follows: z.string() },
          goes_on_at: z.enum(PLACES).nullable(),
        }),
      )
      .min(2),
    advice: z.string(),
    files: z.string(),
  }),
  z.strictObject({
    kind: z.literal("question-closed"),
    question: questionName,
    option: z.string(),
    /** What the human added: the direction of what comes after (CG-64). */
    words: z.string().nullable(),
    /** In a terminal, or by an assistant. */
    by: z.enum(["typed", "passed-on"]),
  }),
  /** On the disk before the script begins it: without the line of its end, nobody knows, and the human is asked (CG-65). */
  z.strictObject({
    kind: z.literal("action-started"),
    action: planAction,
    /** Without a question: the settings allow it (CG-6G). */
    in_advance: z.literal(true).optional(),
    restore: z.string(),
  }),
  z.strictObject({
    kind: z.literal("action-ended"),
    /** `null`: killed, or never started. What it printed is in `local/` only (FM-09). */
    exit: z.int().nullable(),
    duration_ms: count,
    /** The state of all the files after it, what it changed of the project put back. */
    files: z.string(),
  }),
  /** The work goes on after a stop (CG-91): what has no line of its end was cut (FM-52). */
  z.strictObject({
    kind: z.literal("resumed"),
    after: z.enum(["cut", "pause", "answer"]),
    /** What a cut left is undone (CG-90): where the copies are, and which files. */
    saved: z.string().nullable(),
    undone: z.string().optional(),
    /** The state of all the files then; absent while the project is elsewhere. */
    files: z.string().optional(),
    /** The human closes the work, typed or passed on (CG-B4). */
    close: z.enum(["typed", "passed-on"]).optional(),
    /** A new limit of cost (CG-75). */
    limit: new_limit.optional(),
    /** The set-up files taken as the human left them (CG-24). */
    taken: z.string().optional(),
    /** What somebody else committed on the branch, and that the work now stands on (CG-91). */
    commits: z.strictObject({ to: z.string(), said: z.string() }).optional(),
    /** What somebody else changed meanwhile (CG-89). */
    others: z
      .strictObject({
        /** The names of those that the work touches, and that are its own from now on; of those left alone. */
        taken: z.string().nullable(),
        left: z.string().nullable(),
        /** As if they had been there before what was cut: it is not charged with them. */
        restore: z.string().nullable(),
        /** What the code changed, with them. */
        changed: z.strictObject({ files: changes, count, after: z.string() }).nullable(),
      })
      .optional(),
  }),
  /** What the script wrote of knowledge, and what it dropped. `hash`: of the file as written, none if removed. */
  z.strictObject({
    kind: z.literal("knowledge-changed"),
    applied: z.array(
      z.strictObject({
        op: z.string(),
        /** `link`: an item whose links the script corrected (KN-04). */
        do: z.enum([
          "add",
          "correct",
          "check",
          "remove",
          "shorten",
          "merge",
          "move",
          "link",
          "correct-document",
        ]),
        /** Of `correct-document`, the path of the document. */
        item: z.string(),
        why: z.string().optional(),
        hash: z.string().optional(),
      }),
    ),
    dropped: z.array(z.strictObject({ op: z.string(), item: z.string(), why: z.string() })),
    /** The state of all the files after it. */
    files: z.string(),
  }),
  z.strictObject({
    kind: z.literal("noted"),
    what: z.enum([
      "submodules",
      "commit-refused",
      "commit-changed",
      "put-back",
      "takes-again",
      "not-observed",
      "set-up-changed",
      "tests-gone",
      "copy-not-ready",
      "origin",
      "knowledge",
      /** An `allow` that does not count. */
      "settings",
      /** Nothing is learnt at this closing. */
      "knowledge-dropped",
    ]),
    text: z.string(),
    /** Where the work of a run given up is: its reference in git, or a folder if it is not there (WV-51). */
    kept: z.string().optional(),
    /** After the put back: the state of all the files. */
    files: z.string().optional(),
  }),
] as const;

const content = z.discriminatedUnion("kind", contents);
export type LineContent = z.infer<typeof content>;
export type LineOf<K extends LineContent["kind"]> = Extract<LineContent, { kind: K }>;
/** A line of the working process: `n` follows `n`. */
export type Line = LineContent & { readonly n: number; readonly at: string };

const place = { n: z.int().positive(), at: time };
const [first, ...others] = contents;
const known: z.ZodType<Line> = z.discriminatedUnion("kind", [
  first.extend(place),
  ...others.map((one) => one.extend(place)),
] as unknown as [typeof first, ...(typeof first)[]]) as unknown as z.ZodType<Line>;

const KINDS: readonly string[] = contents.map((one) => one.shape.kind.value);

/** Reads one line; the message of the error says the key, what was found and what is allowed. */
export function readLine(value: unknown): Line {
  const kind = z.object({ kind: z.string() }).safeParse(value).data?.kind;
  if (kind !== undefined && !KINDS.includes(kind)) throw new UnknownKind(kind);
  const read = known.safeParse(value);
  if (!read.success) throw new Error(z.prettifyError(read.error));
  return read.data;
}

export class UnknownKind extends Error {}
