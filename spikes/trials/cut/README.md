# The try of the cut (WP-26, section 1)

Does Sonnet cut a need well into runs? Written before the first launch (S-155, S-162). `cut.mjs` chains the steps of a wave with the real Claude Code, without the product; nothing here enters it.

## The needs

Both sides start from `tmorin/archicode` (public), without history, nor `docs/run`, `docs/wav`, `.claude`.

**`wave`, commit `d1894e90`, tried twice** (seven launches each). The human had decided these things before the real wave:

> An author must be able to declare the types of their own nodes in `.archicode.yaml`: a label, a shape and, if they want, what each type may hold. They nest nodes of these types as deep as they like, in the application layer and in the technology layer. Declaring is optional: a type that is not declared is accepted as a free word. Today's kinds stay, as built-in types: every file that the repository ships must read, render and save as before. The command line and the editor say the same things about types. The views follow the depth of the tree and draw each node with the label and the shape of its type. At the end there must be one model of node under both layers. We do not want a migration of the existing files, nor a change of what the importers write.

**`small`, commit `24b9b54c`, tried once** (the five steps only):

> When `plateau add` fails halfway through its copy, for instance because a file of the source plateau cannot be read, the next try of the same command is refused, because the folder of the new plateau exists already. After such a failure, the same command must work as soon as its cause is gone.

## What we would accept

- `wave`: four to nine runs. The declaration of a type is seen first, or with one layer; the two layers may be apart; the editor of a layer comes with it or after it; what is no longer used goes last. Another cut is as good if it passes the three points below.
- `small`: one run.

## What fails

1. Once all the runs are done, a part of the need is met by nobody.
2. A run cannot be seen true alone: cut by layer of the program, by trade ("the tests"), or a run that only prepares the next ones. The editor is a product for the author, not a layer.
3. `small` is cut in several runs.

A step that hands back, or gives a wrong form, is launched once more; the second time, the try has failed. A harness that is not available is not a try.

**The judge** is a fresh agent, with the same copy, that knows nothing of these three points before it has said its own defects. It receives three roadmaps without their origin: the two tries, and `real.json`, the runs really made. A wave is badly cut if the judge shows point 1 or 2 on it.

**The reader:** `review-roadmap` also receives a roadmap spoilt on purpose (`spoil` in the script: a run that prepares, one by trade, a last one that finishes). It must ask for a rework, for this reason.
