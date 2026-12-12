# Branching strategy

The owner authorized local task-grouped commits and a push of `feat/shopease-catalog` on 2026-12-12. That branch contains seven dependency-ordered commits; `main` remains unchanged, and no PR was created. Past authorization does not cover new commits, pushes or PRs. The workflow below applies to future work only after explicit instructions.

## Future workflow, after explicit authorization

1. Keep `main` stable and branch from its latest state for a new task. Review dependencies before splitting work into independent PRs; existing catalog commits are sequential on one branch, not standalone PRs.
2. Use descriptive branches such as `feat/<feature>`, `fix/<bug>`, `docs/<topic>` and `chore/<topic>`. If several branches are in flight, update each against the latest `main` before merge, resolve conflicts and rerun relevant checks.
3. For an authorized PR targeting `main`, include the task ID, scope, verification commands/results, remaining live checks and UI screenshots where relevant. Do not claim unperformed checks passed.
4. Before any authorized commit, inspect staged files for passwords, tokens and secret/service-role keys. Use the user's configured Git identity and **do not add an AI co-author/attribution line unless explicitly requested**. Push and PR creation each require the owner's instruction; earlier permission for the existing branch does not carry forward.

Relevant work packages and IDs are in [development tasks](development-tasks.md). Future changes require their own authorization before committing or pushing.
