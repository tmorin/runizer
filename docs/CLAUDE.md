# docs/

Conventions for Runizer's design documents.

## Registers

This table declares paths, never contents: do not list analyses, decisions or statuses here.

| Register | Path | Holds | Ids |
| --- | --- | --- | --- |
| `arc` | `docs/arc/` | canonical: `model.yaml` (ArchiMate 4), `principles.md`, `requirements.md`, generated `views/` | elements `<DOM>-<TYP>-<nn>`, `PR-nn`, `REQ-nnn` |
| `ana` | `docs/ana/` | decision-support analyses; never canonical | `ANA-<YYYYMMDD>-<SLUG>` |
| `spec` | `docs/spec/` | what the product must do: one file per subject; requirements with one actor each, written to be tested | `SPEC-nn`, `CG-nn` common, `WV-nn` wave, `RN-nn` run, `KN-nn` knowledge |
| `adr` | `docs/adr/` | durable architecture decisions | `ADR-nnnn` |
| `design` | `docs/design/` | method: design plan, Statement of Architecture Work | — |
| `dom` | *not declared* | — | — |

## Rules

- `model.yaml` is the only source of the model. Principles and requirements live in their own files and are imported
  by `tools/arc/arc.py`; never copy them into the model.
- `docs/arc/views/` is **generated** (`python3 tools/arc/arc.py views`): never edit it by hand.
- After any change to the `arc` register, `python3 tools/arc/arc.py check` must exit 0.
- An analysis never changes the `arc` register on its own authority: propagation is a separate change.
- Domain codes: `MOT` motivation, `STR` strategy, `BUS` business, `APP` application, `TEC` technology,
  `IMP` implementation and migration, `COM` Common elements with no carrying domain.
