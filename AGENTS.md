# Working instructions

## Read before working

1. Read this file and inspect the working tree, current branch, and existing changes.
2. Open the [shared context repository](https://github.com/lhducc/fraud-guard-detection-context) and follow its AGENTS.md reading order. While main is absent use the task's linked context revision or matching context branch. The initial setup branch alone lacks subsequent decisions.
3. Read the assigned task and record the code and context revisions used. If context is unavailable, report the access blocker instead of guessing requirements.
4. Read api/openapi.yaml for any API work and use the contract revision agreed in the task.

Use confirmed, current decisions without asking the user to repeat them. Ask only about missing requirements, conflicting sources, or decisions outside the assigned scope. Shared context defines agreed intent; code and test results establish what is actually implemented. Report differences explicitly.

## Branches and delivery

- Use `<type>/<task-id>-<short-description>`, for example `chore/FG-001-project-setup`.
- Types: feat, fix, refactor, docs, test, chore. Task IDs use FG followed by a hyphen and at least three digits. Descriptions use lowercase English words separated by hyphens.
- Create each task branch from the latest main after inspecting the working tree. Never discard, stash, or move another task's uncommitted work without agreement. Use an isolated checkout when needed.
- Push only to the task branch and open a pull request targeting main. Stop for review; merge requires explicit authorization and the agreed checks.
- Never push directly or force-push to main, including when requested during a task. Do not bypass branch protection.
- If main does not exist, publish the setup task branch and report that PR creation is blocked. Do not initialize main as an exception.

## Documentation and API

### Frontend integration

- Maintain one product implementation per flow. Edit the existing routes, forms and components in place. Keep customer copy free of development labels, sample credentials and simulation controls.
- Connect available operations through the agreed contract. For missing operations use empty states, minimal local data or development-only navigation in the same flow. No separate frontend, mock server or duplicate service. Never fall back to local success after a real request fails.
- Guard local authentication and verification shortcuts with `import.meta.env.DEV`. Fail closed in production. Never grant real access, persist credentials, or claim a message, payment or write succeeded without server confirmation.
- At each pending boundary add a standalone `// TODO(API): area.action - required behavior` with a unique stable key. From frontend run `pnpm api:pending` before handoff. Remove the marker and fallback together only after integration and verification. Use the generated report instead of maintaining a second list.

### Project conventions

- Backend modules must use Controller → Service interface → ServiceImpl → Repository, including simple CRUD. Never inject implementations or repositories into controllers. Run the architecture tests with Maven verify.
- Frontend code lives by feature. Use shared tokens and Storybook components. Read the relevant guide and approved business rules before implementing features.

- Keep durable project context in the shared context repository. Update existing documents before creating new ones. Keep scratch notes outside tracked project files.
- Keep the authoritative API specification here; do not duplicate it in the context repository.
- Agree contract changes with FE and BE before implementing them. Do not invent endpoints, payloads, errors, authentication, or stack choices.
- Record affected operationIds, the exact contract revision, compatibility impact, and related PRs in the shared task.
- Do not describe planned checks as passing checks. At handoff, record implementation evidence, checks actually run, blockers, and the next step.
