# runnizer

Runnizer : mener un changement logiciel du besoin au résultat vérifié, avec tout harnais. Le projet est en **conception** : aucun code produit pour l'instant.

## Où sont les choses

- `docs/conception/` : plan de conception (`00-plan-de-conception.md`) et pièces de démarche.
- `docs/arc/` : registre canonique — `model.yaml` (modèle ArchiMate 4), `principes.md` (PR-nn), `exigences.md` (EX-nnn).
- `docs/ana/` : analyses (aide à la décision, jamais canoniques). `docs/adr/` : décisions.
- Conventions des registres : `docs/CLAUDE.md`.

## Règles

- Démarche : TOGAF ADM adapté et ArchiMate 4 (plan, section 2). Chaque livrable est relu par un sous-agent neuf de contre-revue.
- Le cœur ignore le harnais (PR-16) : rien de propre à Claude Code ou OpenCode hors des adaptateurs.
- Ne jamais réutiliser les identifiants d'abonnement d'un utilisateur dans un outil tiers : clé API ou harnais officiel.
- Tests : aucun token en CI (serveur LLM simulé) ; les e2e réels tournent seulement en local, jetons et clés dans `pass`, jamais dans le dépôt.
- Documentation en français ; identifiants stables, jamais renumérotés.
- Commits au format **Conventional Commits** (`docs:`, `feat:`, `fix:`, `chore:`, `test:`, `refactor:`…, portée facultative).

## Plugins du projet

`.claude/settings.json` active depuis la marketplace officielle : `plugin-dev`, `skill-creator`, `security-guidance`.
