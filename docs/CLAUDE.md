# docs/

| Place | Holds | Ids |
| --- | --- | --- |
| `vision.html` | the vision, in English. The artifact "Runizer en bref" is the same page in French: when one changes, the other is updated | — |
| `decisions.md` | the decisions of the operator, the only list | `S-nn`, `PR-nn` |
| `spec/` | what the product must do; each requirement has one actor and can be tested | `CG-nn` common, `RN-nn` run, `KN-nn` knowledge, `AG-nn` agents, `FM-nn` formats, `EN-nn` engine, `HA-nn` link with the harness, `GD-nn` guides of the activities, `SC-nn` scenarios |
| `roadmap.md` | what comes now, and the work packages of version 0.1 in order. Accepted (S-145) | `WP-nn` |
| `later.md` | all that comes after 0.1, set aside and not kept in agreement with the rest (S-149). An id not found in `spec/` is there | `WV-nn` wave, and others |
| `dev/` | how the product is made: C4 model, tech stack, principles and requirements of development, words of the code, interfaces. **Drafts** | `DP-nn` principle, `DR-nn` requirement |
| `ana/` | the reasons, and what was compared | `ANA-<YYYYMMDD>-<SLUG>` |

- **Order of authority:** decisions, vision, specifications, roadmap, development (`dev/`), analyses. `later.md` has none. An analysis that differs from a specification is out of date; `ana-20261222-settings.md` (section 2, settings that go together) and `ana-20261222-metrics.md` (sections 2 and 4, what is measured) are the exceptions: a specification refers to them.
- A decision is written in `decisions.md` first, then carried where it applies.
- Ids are never renumbered nor used again.
