---
id: ANA-20261222-LANGUAGE
type: analysis
status: decided
authority: decision-support
concern: In which language is the product written, and does it use a workflow framework or its own engine?
---

# The language and the workflow engine

**Decided:** S-88, S-89. Since then the single file is made by Node 26, not by Bun (S-98); what follows is left as it was.

A study asked by the operator; P-1 and P-2 of `ana-20261222-part-1.md` were its hypotheses. Criteria, weights and rules were written before any measure, and none was changed. (L-n) marks what section 7 asks.

## 1. The answer

- **Workflow: our own small engine.** No framework tried did better, even with its own store as the only truth. Shown for parts 1 to 3; to be looked at again at part 4 if a wave needs more than one writer, or waits shared by several runs.
- **Language: TypeScript, if it is read as easily as Python; otherwise Python.** The scores alone do not decide.
- **Why:** the same TypeScript sources come first equal for the operator's own use (run by Node: 95, as Python) and first for a wide public (one file made by Bun: 92.5). There is then no audience to guess, and no later rewrite.
- In any language, part 1 must test for the defects met here (section 5).

## 2. What was tried

One scenario for all: a launch, a bounded loop, a question during which no process stays, three launches in parallel, a script; a JSONL journal; a false harness whose grandchild leaves its session and ignores TERM. The checker has seven tests, with a KILL after each journal line and 30 runs with three random KILLs. Agents wrote nine engines from the scenario alone: own engines in Python, Go and TypeScript (on Node, and as one Bun file); DBOS and LangGraph (Python); go-workflows (Go); XState and python-statemachine. Rust was a probe only. 99 checker runs of 99 passed; the benchmarks then ran alone on the machine. Restate and Temporal need a server: no engine was written (the Restate server alone holds 278 MB, and its licence is not open source). Burr, which keeps a journal close to ours, was read and not tried. The code is in `spikes/trials/language/`.

## 3. The workflow

| Against the own engine | Lines | Packages | What it cost |
| --- | --- | --- | --- |
| Own, Python / TypeScript / Go | 354 / 356 / 660 | 0 | reference |
| DBOS, journal kept | 361 | 11 | resume 7.6 s at 20 000 lines (0.16 s) |
| **DBOS, its store as the only truth** | 411 | 11 | straight path 8.5 s (1.5 s); after a change of the program, a waiting run is not resumed, or ends in error; a step added at the end passes |
| LangGraph, journal kept | 350 | 41 | 77 MB waiting; no rule found for a changed graph |
| go-workflows, journal kept | 752 | 30 linked | 58 % of a core while waiting; "versioning is not supported" |
| XState / python-statemachine | +31 / +46 | 1 | `decide` not shorter; status 0.5 s / 2.1 s at 20 000 lines |

- **The reserve.** The scenario imposes a JSONL journal, which favours an own engine: each framework carried lines only for it (23, 22, about 310). So DBOS was built again with its store as the only truth. It is still longer: it has no "one writer" rule, no wait without a process (a paid edition) in the free edition. All its tests pass, once a defect was corrected (section 5). LangGraph and go-workflows in that form were judged, not built.
- **No framework stops a process tree**, the hardest thing here. None of eleven comparable programs uses a workflow framework.
- **What a framework could bring later:** queues, limits across several runs, timers that last. The scenario has one run and one writer; waves, several repositories and parallel runs were not tried.

## 4. The languages

Own engines, final pass, medians:

| | Python | Go | TypeScript, Node | TypeScript, Bun |
| --- | --- | --- | --- | --- |
| `status`, cold | 27 ms | 2 ms | 31 ms | 18 ms |
| Memory while waiting | 15 MB | 3 MB | 45 MB | 27 MB |
| `status` at 20 000 lines | 0.15 s | 0.12 s | 0.08 s | 0.05 s |
| Stop (longest of three) | 0.27 s | 0.02 s | 0.06 s | 0.04 s |
| What the user receives | a few kB, needs uv or Python | 2.2 MB | a few kB, needs Node | 109 MB |

Every measure is in the good band: **speed separates no language.** Claude Code and OpenCode are themselves files built with Bun (326 MB for Claude Code here): their users may have neither Node nor Python, and 109 MB is no obstacle.

| Score (0 to 2) | Python | Go | TS, Node | TS, Bun | Rust (probe) |
| --- | --- | --- | --- | --- | --- |
| C1 effort (lines, checker runs) | 2 | 1 | 2 | 2 | 1 |
| C3 installing | 1 | 2 | 1 | 2 | 2 |
| C6 reading (blind) | 2 | 0 | 2 | 1 | 1 |
| C7 lasting (blind) | 2 | 2 | 2 | 1 | 2 |
| C2 processes, C4 dependencies | 2 | 2 | 2 | 2 | 1 |
| C5 tests, C8 cost, C9 change | 2 | 2 | 2 | 2 | 2 |
| **Own use** | **95** | 72.5 | **95** | 90 | 70 |
| **Wide public** | 87.5 | 85 | 87.5 | **92.5** | 77.5 |

- **Moving each weight by 5 points** changes no first place in this table.
- **Lines mislead.** Go has 1.86 times the lines of Python, but 1.10 times the bytes (17.1 against 15.5 KB; TypeScript 16.5). With C1 at 2, Go has 85 for own use and **95 for a wide public, first**; C6 up or C7 down by 5 then gives the place back to Bun. The only gain of Go that was measured is its size.
- **C6 is an opinion.** With TypeScript one point lower, Python is alone first for own use (95 against 87.5).
- **Changing later** is cheap after part 1, as files and checker know no language; after part 3 it is a rewrite.
- Rust has no engine: C1, C5, C8 and C9 are those of Go.

## 5. What the trials teach for part 1, in any language

- **The lock.** A kernel lock on a file is shared with a child between fork and exec. Killed at that instant, the engine leaves a lock held, and the next `start` is refused. Go met it at its second full run only: the kill test must run many times. **The Python engine has the same defect, unseen:** a small test with the window widened shows the refusal; the checker missed it, as Python starts in 27 ms and Go in 2. The correction: the lock names its holder; dead, try again; alive, refuse. TypeScript used a file naming the process: no such race, but the kernel does not free it, and two `start` taking it over together were not tried.
- **A lock nobody holds.** Go closed the unused lock file at garbage collection, and the checker did not see it on the own engine.
- **Orphans.** After a kill, launches live on. Resuming first kills all that bears the mark of the run; only the mark finds a grandchild that left its session.
- **A kill during the creation of a store.** go-workflows then failed at every start, and DBOS exited in error. Each file the product creates needs this test.
- **An impossible line** in the journal must be refused by the computation of the state: our TypeScript engine let it through.
- **Also seen, not tested:** a child not yet marked between fork and exec; the number of a dead process given to another; the folder made safe on disk when the journal is created.
- **Stopping is a second path:** one engine waited for a child that its signal handler was killing.

## 6. What is not known

- **macOS was never run.** To read the mark of another process there, Python has a way with its standard library; Go and TypeScript call `ps` or add a package. If that way fails for TypeScript, Python is alone first for own use. The single files for macOS were built, not started.
- One agent wrote each engine: lines and runs measure the agent as much as the language.
- The operator has not seen the weights. C7 was scored from memory.
- Which language is the safer net when agents write the code (Rust, Go, strict TypeScript, Python with a type checker): opinion, no evidence.
- Git, YAML and the real harness were left out of the scenario.

## 7. Questions for the operator

**Decided:** L-5, no trial, Linux only (S-90); L-2, TypeScript (S-88); L-1, our own engine, looked at again at part 4 (S-89).

| # | Question | Recommendation | Why |
| --- | --- | --- | --- |
| L-1 | Our own engine, without framework nor state-machine library, looked at again at part 4? | yes | section 3 |
| L-2 | **Is TypeScript read as easily as Python?** If yes, TypeScript; if no, Python | TypeScript, if yes | one code for both audiences. If no, what the agents write must be readable |
| L-3 | With TypeScript: one dependency for the settings, `yaml` (ISC licence, nothing behind it), instead of `ruamel.yaml`? | yes | tried: the key `on` is read correctly, a key given twice is refused |
| L-4 | The tests of section 5 in part 1, in any language? | yes | each defect was real, and one was unseen |
| L-5 | Run the stop and kill tests on macOS first? | yes | part 1 promises macOS, nothing proves it, and it could change L-2 |
