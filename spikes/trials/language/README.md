# Trial: language and workflow framework

Thrown away later, never taken into the product (S-75). Results: `docs/ana/ana-20261222-language.md`.

- `shared/`: the scenario, the false harness (no model), the checker, the benchmark.
- One folder per engine kept: our own in Python, Go and TypeScript, and DBOS with its store as the only truth. The variants not kept (DBOS and LangGraph beside a journal, go-workflows, XState, python-statemachine) are described in the analysis.
- `results/`: official figures and the scores.

`python3 shared/check.py --engine /abs/engine [--only kill]`, where `engine` is a small executable that starts one of them.
