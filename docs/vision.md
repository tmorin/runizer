---
id: VISION
status: draft
---

# Vision

**Runizer takes a software change from the need to a verified result, on its own.** The human gives the need, and is called only for what the agents cannot decide.

The board "Runizer en bref" shows the same thing in French, for reading. This document is the reference in the repository; the specifications (`docs/spec/`) say it precisely.

## 1. For whom, and why

The human who owns a piece of software and has it changed by agents.

| They want | They fear |
| --- | --- |
| the annoyance gone, or the new thing working, for real | a "done" that is not |
| to leave, and come back to something they can trust | a stop found hours later |
| to still understand and own their software | becoming a stranger in their own code |

What is scarce is their **attention**: neither the tokens nor the time to type. Runizer takes away the part of the work that brings them nothing: launching, watching, relaunching, reading the text of machines.

## 2. The idea

- **A need opens a wave:** findings, diagnosis, objective, solution, roadmap. **Runs** carry it out, each delivering one change, tested and reviewed. The wave then says whether the objective is reached.
- **Each run makes the next one better:** what was learnt enters a shared **knowledge**, kept short and proven.

## 3. What it holds to

1. **Autonomous first.** The human is in the loop on escalation only: a question that stands alone, with options and a recommendation.
2. **What a script can do, a script does.** What an agent does, another agent validates.
3. **Proven, not claimed.** What counts is what is observed on the files and by commands, never what an agent says.
4. **Work loops until it passes, and always ends.** When it no longer progresses, the cause is looked for, and decides the answer.
5. **The project has the last word** on what is committed, and how. Nothing leaves the machine unless it says so.
6. **Any harness.** Claude Code and OpenCode first.
7. **Measured,** so that the human can improve it. Runizer never changes its own settings.

## 4. What it is not

- Not for exploring, nor for what nobody can observe: then, talk to the agent.
- Not a security barrier: this belongs to the harness.
- Not a tool that merges, nor one that decides in place of a human who does not answer.

## 5. How we will know it works

*To be confirmed by the operator: nothing here was decided.*

| Sign | Measured by |
| --- | --- |
| the human is called less | questions per wave, launches made again by hand |
| "done" is true | objectives said to be reached, then found false |
| it gets better | share of the work done again, from one wave to the next |
