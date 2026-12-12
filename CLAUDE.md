# Unictive Project Guidelines

## Goal
Build the ShopEase product catalog for a hiring assessment. For human-facing feature behavior and setup, use `README.md`, `docs/feature-status.md`, `docs/data-structure.md`, `docs/api-contract.md`, `docs/ui-spec.md`, `docs/development-tasks.md`, `docs/development-task-breakdown.md`, `docs/branching-strategy.md`, and `supabase/README.md`. Favor clear, maintainable, testable code. Never infer that simulated HTTP tests verify the live API, RLS, or Storage mapping.

## Git and task workflow
- Keep `main` stable. The completed catalog work has been committed on `feat/shopease-catalog` and pushed only after explicit user authorization; do not infer authorization for further commits, pushes or PRs.
- For later tasks, group related changes on focused branches such as `feat/<feature>`, `fix/<bug>`, `docs/<topic>`, or `chore/<topic>`; do not assume commits on the existing catalog branch are independent PR branches.
- Create each eventual branch from the latest `main`. If multiple branches are in progress, update each with the latest `main` before its PR is merged, resolve conflicts, and rerun relevant checks.
- Aim for one PR per task or feature targeting `main` when the user authorizes commits and PRs. Include the task ID, change summary, verification steps, and UI screenshots when applicable.
- Do not commit feature work directly to `main`. Do not create a remote, push, or open a PR without the user's instruction. Refer to `docs/branching-strategy.md` for the human-facing eventual workflow.
- Do not commit until the user explicitly asks. Use the user's configured Git identity, and do not add AI co-author or attribution lines unless the user asks for them.

## Architecture and quality
- Follow the existing Angular project structure. Separate pages, genuinely reusable UI components, API services, data models, and route protection by responsibility.
- Build reusable components such as form inputs or product cards when reuse is justified. Avoid unnecessary abstractions for a small project.
- Keep form validation and form state in the login feature, not in a generic input component. Keep presentation components separate from API calls where practical.
- Load displayed product data from the chosen API. Use sample data only in clearly identified tests or mocks, never as though it were a real API response.
- Handle relevant loading, error, and empty states. Restrict home and product detail to authenticated users; logging out must clear the application's session.
- Use Tailwind CSS for the UI. Make pages responsive and ensure forms work with a keyboard and present readable errors.
- Define completion criteria and relevant verification for each task (tests, build, or manual checks). Report actual results; never claim a check passed if it was not run.

## Open decisions and scope
- Follow the UI reference and current documented behavior in `docs/ui-spec.md`; discuss new visual requirements before expanding the agreed scope.
- Use the agreed Supabase Auth email/password endpoint and `public.products` REST API, accessed through Angular services and `HttpClient` without `supabase-js`. Keep secret/service-role keys, private credentials, and tokens out of Git. The owner explicitly authorized publishing the assessment-only demo login `admin@gmail.com` / `admin123` in documentation; do not treat that exception as permission to expose other credentials. Use `supabase/README.md` for SQL order and live RLS verification; never present an unverified live check as complete.
- The 1–30 looping exercise is a separate TypeScript task, not a website feature. Work on it only if requested.
- Update the design and task documents when scope, APIs, or acceptance criteria change. Discuss new requirements before implementing features outside the agreed scope.
