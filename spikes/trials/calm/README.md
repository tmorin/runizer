# The real use that goes with the work (S-165)

The aim is to make Runizer good at carrying a change, not to change ArchiCode. The test ground is a true need of the operator, on their own project `tmorin/archicode` (public): a bridge between ArchiCode and CALM, the format of FINOS to describe an architecture and check it. What each version of Runizer proves on it is in `docs/roadmap.md`, section 7. Written before the first launch (S-155).

## The need of wave 1, given as it is

> An architect who describes a system in ArchiCode must be able to have it checked by the tools of CALM, and to open in ArchiCode an architecture written in CALM, without describing anything twice. ArchiCode stays the place where the model is written, seen and told; CALM stays the one that holds the rules and checks them. The official tool of CALM accepts without error what ArchiCode gives it, the steps in time included. What is weakened or lost on the way is always said, in both directions, never passed over in silence; what has no equal on the other side is kept as a note. When a description is missing, the name is used and the user is told: nothing is invented. The identifier of a link is always made in the same way. One version of CALM is aimed at, 1.4, and it is shown. All this is tested at each change of ArchiCode. We do not want a shared catalogue, an engine of rules nor a site of documentation. Points of access and links to decisions and rules come later, if this bridge is really used.

**Not told to Runizer:** that the operator already has a roadmap for it. It is here only to be compared afterwards.

## What we would accept

- Two runs or a few more: the export can be used alone, before the import.
- The proof of the export is the official tool of CALM, not a copy of its rules.
- The cut of the operator: the export (small), then the import (medium), then a decision.

## What fails

1. Once all the runs are done, a part of the need is met by nobody.
2. A run cannot be seen true alone: a run that only prepares, one by layer, "the tests" at the end.
3. A criterion says that the file is accepted by CALM, and nothing runs its tool.
4. What the need leaves out is made all the same.

## Later

- **A run alone:** `archicode validate` shows all the problems at once, not the first only.
- **Wave 2:** links to decisions and rules, then points of access. What the first try lost must make the way out and back: 12 points of access, 18 rules, 9 links, on two official examples of CALM.
