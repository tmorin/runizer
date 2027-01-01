# docs/

| Place | Holds | Ids |
| --- | --- | --- |
| `vision.html` | the vision, in English | — |
| `decisions.md` | the decisions of the operator, the only list | `S-nn`, `PR-nn` |
| `spec/` | what the product must do; each requirement has one actor and can be tested | `CG-nn` common, `RN-nn` run, `KN-nn` knowledge, `AG-nn` agents, `FM-nn` formats, `EN-nn` engine, `HA-nn` link with the harness, `GD-nn` guides of the activities, `SC-nn` scenarios |
| `roadmap.md` | the versions, the wave first, and the work packages in order. Accepted (S-161) | `WP-nn` |
| `dev/` | how the product is made: C4 model, tech stack, principles and requirements of development, words of the code, interfaces. **Drafts**. `version-<n>.md`: the plan of the version being made, removed once it is finished | `DP-nn` principle, `DR-nn` requirement |
| `ana/` | the reasons, and what was compared | `ANA-<YYYYMMDD>-<SLUG>` |

- **Order of authority:** decisions, vision, specifications, roadmap, development (`dev/`), analyses. An analysis that differs from a specification is out of date; `ana-20261222-settings.md` (section 2, settings that go together) and `ana-20261222-metrics.md` (sections 2 and 4, what is measured) are the exceptions: a specification refers to them.
- A decision is written in `decisions.md` first, then carried where it applies.
- Ids are never renumbered nor used again: code, tests and commits cite them.
