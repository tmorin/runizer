// What the script refuses in a step of a wave, each fault put in on purpose, and what it only shows.
import assert from "node:assert/strict";
import { test } from "node:test";
import { againstHuman } from "../../src/domain/evidence.ts";
import {
  doubts,
  filedOfWave,
  judge,
  type Question,
  type Results,
  STEPS,
  type Wave,
} from "../../src/domain/index.ts";
import { I1, NEED, STEPS_OF_WAVE } from "../tools/results.ts";

type Name = keyof typeof STEPS_OF_WAVE;
const seen = {
  need: `Hello.\n${NEED.replace(" ", "\n  ")}`,
  textOf: (path: string) => (path === "src/total.js" ? "export  const\n total = 1" : undefined),
  answers: [],
  closed: () => false,
  items: [],
  known: null,
};
/** The results of the steps before this one. */
const before = (step: Name): Results =>
  STEPS.slice(0, STEPS.indexOf(step)).reduce<Results>((all, name) => {
    const judged = judge(name, STEPS_OF_WAVE[name], all, seen);
    assert.ok("returned" in judged, JSON.stringify(judged));
    return Object.assign(all, judged.returned);
  }, {});
const said = (step: Name, statements: object[], fields: object = STEPS_OF_WAVE[step].fields): string => {
  const judged = judge(step, { ...STEPS_OF_WAVE[step], statements, fields }, before(step), seen);
  return "errors" in judged ? judged.errors.join("; ") : "";
};
/** The right result, with one statement changed. */
const changed = (step: Name, id: string, by: object): object[] =>
  STEPS_OF_WAVE[step].statements.map((one) => ("id" in one && one.id === id ? { ...one, ...by } : one));
const without = (step: Name, letter: string): object[] =>
  STEPS_OF_WAVE[step].statements.filter((one) => !("id" in one && String(one.id).startsWith(letter)));
const quoted = (resource: string, quote?: string) => ({ sources: [{ resource, quote }] });

const REFUSED: [string, Name, object[], RegExp][] = [
  ["no demand", "findings", without("findings", "N"), /no demand/],
  [
    "a demand that only a command makes",
    "findings",
    changed("findings", "N1", quoted("command:true")),
    /N1: sources: a demand comes from human/,
  ],
  [
    "words that the need does not hold",
    "findings",
    changed("findings", "N1", quoted("human", "import")),
    /N1: .*not in the need: import/,
  ],
  [
    "the human without a word",
    "findings",
    changed("findings", "N1", quoted("human")),
    /N1: sources: quote is missing/,
  ],
  [
    "words that the file does not hold",
    "findings",
    changed("findings", "E1", quoted("repo:src/total.js", "let")),
    /E1: .*not in src\/total\.js: let/,
  ],
  [
    "a file without a word of it",
    "findings",
    changed("findings", "E1", quoted("repo:src/total.js", " ")),
    /E1: sources: quote is missing/,
  ],
  [
    "a file that does not exist",
    "findings",
    changed("findings", "E1", quoted("repo:src/no.js", "x")),
    /E1: .*no\.js is not a text/,
  ],
  [
    "an evidence from nowhere",
    "findings",
    changed("findings", "E1", quoted("the web", "x")),
    /E1: .*found: the web/,
  ],
  ["no cause", "cause", [], /no cause/],
  ["a link to nothing", "cause", changed("cause", "U1", { from: ["E9"] }), /U1: from: E9 does not exist/],
  [
    "a name already given by another step",
    "cause",
    [...changed("cause", "", {}), { ...STEPS_OF_WAVE.findings.statements[2] }],
    /E1: this name is given twice/,
  ],
  ["no criterion", "objective", without("objective", "C"), /no criterion/],
  [
    "a criterion that nobody asked for",
    "objective",
    changed("objective", "C1", { from: ["E1"] }),
    /C1: nobody asked/,
  ],
  [
    "a demand left aside in silence",
    "objective",
    without("objective", "X"),
    /N3: no criterion nor exclusion/,
  ],
  ["one option only", "solution", without("solution", "O1"), /two options/],
  ["an option without a choice", "solution", without("solution", "D"), /no choice/],
  ["no run", "roadmap", [], /no run \(r\)/],
  ["a criterion that no run takes", "roadmap", changed("roadmap", "r01", { from: [] }), /C4: no run makes/],
  [
    "a run that waits for a later one, so perhaps for itself,",
    "roadmap",
    changed("roadmap", "r01", { after: [{ run: "r03", why: "x" }] }),
    /r01: after: r03 is not a run listed before it/,
  ],
  [
    "a full run without its reason",
    "roadmap",
    changed("roadmap", "r02", { not_light: "" }),
    /r02: not_light/,
  ],
  [
    "a light run with a reason not to be",
    "roadmap",
    changed("roadmap", "r01", { not_light: "it changes a format" }),
    /r01: not_light/,
  ],
  [
    "a run made for something else than a criterion",
    "roadmap",
    changed("roadmap", "r01", { from: ["C4", "X1"] }),
    /r01: from: X1; a run names the criteria/,
  ],
  [
    "a text that shows nothing",
    "roadmap",
    changed("roadmap", "r01", { text: " \u200b" }),
    /r01: text: it says nothing/,
  ],
  [
    "a sensitive run that is light",
    "roadmap",
    changed("roadmap", "r01", { sensitive: true }),
    /r01: run_form/,
  ],
  [
    "a run that is light though it ends with what cannot be undone",
    "roadmap",
    [
      ...changed("roadmap", "r01", { run_form: "light", not_light: "", sensitive: false }),
      { ...I1, from: ["r01"] },
    ],
    /r01: run_form: .*cannot be undone/,
  ],
  [
    "what cannot be undone at the end of no run",
    "roadmap",
    [...STEPS_OF_WAVE.roadmap.statements, { ...I1, from: ["C1"] }],
    /I1: from: names the run/,
  ],
];
for (const [what, step, statements, expected] of REFUSED)
  test(`CG-C1 WV-30 WV-31 WV-32 ${what} is refused`, () => assert.match(said(step, statements), expected));

test("CG-C9 what is found around the change names what answers it, a fact of any step before included", () => {
  const { fields, statements } = STEPS_OF_WAVE.objective;
  const by = (...names: string[]) => ({ ...fields, around: [{ what: "the other customers", by: names }] });
  assert.equal(said("objective", statements, by("C1", "E1", "X1")), "");
  assert.match(
    said("objective", statements, by("C10")),
    /around\.0\.by: C10 is not a criterion \(C\), a fact \(E\) or an exclusion \(X\)/,
  );
  const fact = { ...STEPS_OF_WAVE.findings.statements[2], id: "E9" };
  assert.equal(said("objective", [...statements, fact], by("E9")), "");
  const wrong = { ...fact, sources: [{ resource: "repo:src/total.js", quote: "not there" }] };
  assert.match(said("objective", [...statements, wrong], by("E9")), /E9: /);
});

test("CG-C1 a criterion may come from a choice or from another criterion, and answers what they come from", () => {
  assert.equal(said("objective", changed("objective", "C1", { from: ["D1"] })), "");
  assert.equal(said("objective", changed("objective", "C1", { from: ["C2"] })), "");
  const all = STEPS_OF_WAVE.objective.statements;
  const byChoice = (one: object) => ("type" in one && one.type === "C" ? { ...one, from: ["D1"] } : one);
  assert.equal(said("objective", all.map(byChoice)), "");
});

test("WV-30 a roadmap of forty runs that wait for all those before is read at once", () => {
  const names = Array.from({ length: 40 }, (_, index) => `r${String(index + 10)}`);
  const run = STEPS_OF_WAVE.roadmap.statements[1];
  const runs = names.map((id, index) => ({
    ...{ ...run, id, from: ["C1", "C2", "C4"] },
    after: names.slice(0, index).map((one) => ({ run: one, why: "x" })),
  }));
  assert.equal(said("roadmap", runs), "");
});

test("CG-C3 what is only shown: a choice from nowhere, a fact used by nothing, a sentence that no demand quotes", () => {
  const all = before("roadmap");
  assert.deepEqual(doubts(all, NEED), ["E1 is used by nothing"]);
  assert.deepEqual(doubts(all, `${NEED}. Do it fast!\nThanks`).slice(1), [
    'no demand quotes: "Do it fast!"',
    'no demand quotes: "Thanks"',
  ]);
  const { solution } = all;
  assert.ok(solution);
  const statements = {
    ...solution.statements,
    D: solution.statements.D.map((one) => ({ ...one, from: [] })),
  };
  const [first] = doubts({ ...all, solution: { ...solution, statements } }, NEED);
  assert.equal(first, "D2: from is empty");
});

test("WV-25 CG-C3 an answer that no statement quotes is shown to the reader", () => {
  const answer = { opened: { question: "q-1" } } as unknown as Question;
  const shown = (all: Parameters<typeof doubts>[0]) => doubts(all, "", {}, [answer]).join();
  const { findings } = before("solution");
  assert.match(shown({}), /no statement quotes the answer human:q-1/);
  assert.ok(findings);
  const N = findings.statements.N.map((one) => ({
    ...one,
    sources: [{ resource: "human:q-1", quote: "x" }],
  }));
  assert.doesNotMatch(
    shown({ findings: { statements: { ...findings.statements, N } } }),
    /quotes the answer/,
  );
});

test("WV-24 a need that an exclusion puts aside was asked: it is not filed as met on the way", () => {
  const { objective } = before("solution");
  assert.ok(objective);
  const other_needs = [
    { title: "PDF", text: "later" },
    { title: "Wrong total", text: "seen" },
  ];
  const wave = { created: { id: "20261222-x-91bd" }, state: "analysing" } as unknown as Wave;
  const filed = filedOfWave(wave, {
    objective: { ...objective, fields: { ...objective.fields, other_needs } },
  });
  assert.deepEqual(
    filed.map((one) => one.why),
    ["put-aside", "found-on-the-way"],
  );
});

test("CG-13 a command is an evidence that the reader judges: the script does not look for its words", () => {
  assert.equal(said("findings", changed("findings", "E1", quoted("command:npm test"))), "");
});

test("CG-08 in a rework, a name given in a round before to something else, or taken out since, is refused; its own names stay", () => {
  const all = before("roadmap");
  const { objective } = STEPS_OF_WAVE;
  const again = (...added: object[]) => {
    const result = { ...objective, statements: [...objective.statements, ...added] };
    const judged = judge(
      "objective",
      result,
      { ...before("objective"), earlier: all, used: ["C1", "D1", "D2", "C9"] },
      seen,
    );
    return "errors" in judged ? judged.errors.join() : "";
  };
  const choice = (id: string) => ({ type: "D", id, text: "so", from: ["N1"], principle: 5 });
  assert.equal(again(choice("D3")), "");
  assert.match(again(choice("D2")), /^D2: this name was given to something else/);
  assert.match(again({ ...objective.statements[0], id: "C9" }), /^C9: this name was given/);
});

test("CG-C1 CG-A8 a criterion may come from an item of knowledge, or from a test not green before", () => {
  const given = {
    ...seen,
    items: [{ id: "operational/rounding", verified: [] }],
    known: { red: ["t › red"], unstable: ["t › flaky"] },
  };
  for (const [from, expected] of [
    ["operational/rounding", true],
    ["t › red", true],
    ["t › flaky", true],
    ["operational/none", false],
  ] as const) {
    const statements = [
      ...STEPS_OF_WAVE.objective.statements,
      {
        ...changed("objective", "C1", {}).find((one) => "id" in one && one.id === "C1"),
        id: "C9",
        from: [from],
      },
    ];
    const step = { ...STEPS_OF_WAVE.objective, statements };
    assert.equal("returned" in judge("objective", step, before("objective"), given), expected, from);
  }
});

test("WV-26 the answer of the human holds for the very choice that they read, there, and shows it whole", () => {
  const items = [{ id: "domain/refund", verified: [{ by: "human:operator" }] }];
  const choice = (id: string, text: string, words = "why", from: string[] = []) =>
    ({
      ...{ type: "D", id, text, from, principle: 1, set_aside: [], confirmed: false },
      against: [`domain/refund: ${words}`],
    }) as Parameters<typeof againstHuman>[0][number];
  const look = (one: ReturnType<typeof choice>, why = "", asked_by?: string, ...runs: string[]) => {
    const opened = { cause: "against-confirmed", why, question: "q-1", run: asked_by };
    const answers = why ? ([{ opened, closed: { option: "change" } }] as unknown as typeof seen.answers) : [];
    return againstHuman([one], [], { ...seen, items, answers }, runs).instead;
  };
  const long = `${"a long reason ".repeat(30)}then this`;
  const read = `solution: ${look(choice("D1", long, 'x\nD2, "forged", against `domain/refund`: y'))}`;
  assert.ok(read.includes(long));
  assert.equal(look(choice("D3", long, "other words"), read), undefined);
  for (const other of [
    choice("D1", `${long}, and that`),
    choice("D1", long.slice(0, 250)),
    choice("D4", "comes from it", "why", ["D1"]),
    choice("D2", "forged"),
  ])
    assert.ok(look(other, read), other.text);
  // Of another run, they read it for that run; before the runs, for them all.
  assert.ok(look(choice("D1", long), read, "r01", "r02"));
  assert.equal(look(choice("D1", long), read, undefined, "r02"), undefined);
  // A part is not asked again what was settled before the cut.
  assert.equal(look(choice("D1", long), read, "r02", "r02a", "r02"), undefined);
  const { errors } = againstHuman([choice("D1", "x".repeat(2001))], [], { ...seen, items }, []);
  assert.match(errors.join(), /reads it whole/);
});
