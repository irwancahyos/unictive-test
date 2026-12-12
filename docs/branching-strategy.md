# Branching strategy

This is the **proposed workflow when the owner authorizes Git history changes**, not an instruction to commit now. As of 2026-12-12 the assessment work is uncommitted on `main` at the owner's request. Do not create branches, commit, push or open PRs merely because this document exists. The connected remote does not imply permission to publish work.

## Future workflow, after explicit authorization

1. Inventory the current uncommitted files and group changes by dependency and task ID. Review the diff first; do not assume a mixed working tree can be split mechanically into independent PRs. In particular, routes, auth, SQL and product pages may depend on earlier changes.
2. Agree on branch/commit boundaries before moving the current work. Keep `main` stable once Git workflow starts; create each feature branch from the latest `main`. Preserve the current working files while splitting them—do not discard or overwrite them to force a clean branch.
3. Use descriptive branches such as `feat/login`, `feat/product-home`, `feat/product-detail`, `fix/<bug>`, `docs/<topic>` and `chore/<topic>`. Make each PR independently reviewable and order dependent PRs explicitly. If several branches are in flight, update each against the latest `main` before merge, resolve conflicts and rerun relevant checks.
4. For an authorized PR targeting `main`, include the task ID, scope, verification commands/results, remaining live checks and UI screenshots where relevant. Do not claim unperformed checks passed.
5. Before any authorized commit, inspect staged files for passwords, tokens and secret/service-role keys. Use the user's configured Git identity and **do not add an AI co-author/attribution line unless explicitly requested**. Push and PR creation each require the owner's instruction; commit permission alone is not permission to publish.

Relevant work packages and IDs are in [development tasks](development-tasks.md). Until the owner asks, continue to work without commits on the existing working tree.
