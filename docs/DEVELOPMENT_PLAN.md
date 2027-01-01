# DevFlow — Phased Development & Antigravity Execution Plan

> **Status:** APPROVED — Execution baseline v2.0  
> **Date:** 2027-01-01  
> **Execution model:** One phase per implementation run; test and stop at each gate

This is the only approved development sequence for DevFlow v2. Antigravity must use the six approved documents as source of truth and implement the product in controlled, testable phases. Do not generate the entire application in one pass.

---

## 1. Execution strategy

### 1.1 Build a coherent product, not a feature pile

The delivery sequence follows dependencies:

**Foundation → Identity/workspace → Core domain → Daily execution → Focus → Activity/insights → Automations → GitHub → AI planner → Production hardening.**

Each phase must leave the repository in a buildable state. Do not start a later phase until the current phase's exit gate passes.

### 1.2 Release slices

- **Release A — Core full-stack workspace:** Phases 0–6. User can sign in, create projects/tasks/milestones, work through Today/My Tasks, record focus sessions, and review activity/initial insights with persistent data.
- **Release B — Developer workflow automation:** Phases 7–8. User can configure safe automations and connect GitHub activity.
- **Release C — AI planning and production readiness:** Phases 9–10. AI project planning, hardening, deployment, documentation, and final quality review.

Do not describe Release A as having GitHub automation or AI planning before those phases are implemented.

## 2. Phase 0 — Repository protection and implementation setup

### Goal

Preserve the current React practice project and establish a safe v2 implementation branch.

### Tasks

1. Confirm the active branch is `devflow-v2`; never implement v2 on `main`.
2. Verify clean Git status. Do not overwrite uncommitted local work.
3. Read all six files in `docs/` and the root `AGENTS.md`.
4. Treat `Devflow_Plan/` and the current `src/` application as v1 practice-project history; do not treat their old frontend-only scope as v2 requirements.
5. Preserve v1 code in Git history. If reorganising it, move it to `archive/devflow-v1/` in a deliberate commit; do not delete it.
6. Inspect current package versions and toolchain, then establish Node 26 LTS, npm workspaces, TypeScript strict configuration, lint/format/typecheck/test scripts.
7. Add `.env.example`, strengthen `.gitignore`, and add secret scanning/dependency scanning in CI.
8. Add CI workflow for install, lint, typecheck, test, and build.

### Exit gate

- v1 is preserved and recoverable.
- v2 branch is active.
- root scripts run and CI configuration is valid.
- No secrets are committed.
- Six approved documents are present and cross-links work.

## 3. Phase 1 — Monorepo foundation, design system, and application shell

### Goal

Create the new v2 technical skeleton and polished responsive UI foundations without implementing all business features.

### Tasks

1. Create `apps/web`, `apps/api`, `packages/contracts`, and `infrastructure`.
2. Set up npm workspaces and root scripts.
3. Configure Vite + React + TypeScript strict mode in the web app.
4. Configure Tailwind CSS v4 using CSS-first theme tokens.
5. Install and configure Motion for React using `motion` and `motion/react` imports.
6. Establish shared tokens: colour, typography, spacing, radius, shadow, layer/z-index, and motion.
7. Build responsive public layout and authenticated AppShell: sidebar, header, content container, profile menu, command palette shell, mobile drawer.
8. Create shared UI primitives: Button, IconButton, Input, Select, Textarea, Card, Badge, Dialog, Dropdown, Tooltip, Toast, Skeleton, EmptyState, ErrorState.
9. Build a high-quality public landing page, login/register visual screens, and placeholder route shells; do not pretend auth works until Phase 2.
10. Configure API skeleton, validated environment, request ID, security middleware placeholders, `/health/live`, `/health/ready`, Mongo/Redis connection modules.
11. Add responsive navigation, reduced-motion support, keyboard focus, and theme tokens.

### Exit gate

- Web and API start from root scripts.
- All routes render the correct shell/placeholder.
- No horizontal overflow at 320px.
- Motion respects reduced motion.
- CI lint/typecheck/build pass.
- No page contains fake data presented as persisted user content.

## 4. Phase 2 — Authentication, session security, and workspace onboarding

### Goal

Create the account and workspace boundary before any private business data exists.

### Tasks

1. Implement User, Session, and Workspace models/indexes.
2. Register, login, logout, session inspection, email verification, forgot-password, and reset-password.
3. Hash passwords using Argon2id and store opaque session-token hashes.
4. Use HttpOnly/Secure/SameSite cookie session with CSRF defense and origin allowlist.
5. Add route protection and query-cache reset on logout/account switch.
6. Create one personal workspace during onboarding; set timezone and workspace name.
7. Add Profile, Preferences, and Security pages for real account data.
8. Add email adapter with local development sink and production provider interface.
9. Add auth rate limits, safe errors, audit events, and security tests.

### Exit gate

- Register → verify → sign in → refresh → sign out works.
- Session expiry/revocation is enforced by API.
- Credentials never enter localStorage or frontend environment variables.
- User A cannot access User B's workspace through any tested route.
- CSRF, cookie flags, rate limits, and reset-token one-time use are tested.

## 5. Phase 3 — Core domain: projects, milestones, and tasks

### Goal

Replace v1 in-memory Context data with persistent, authorised API-backed domain data.

### Tasks

1. Implement Project, Milestone, Task models and indexes.
2. Implement workspace-scoped repositories and services.
3. Implement project CRUD/archive, milestone CRUD/reorder, task CRUD/status transitions/archive.
4. Implement domain rules for project/milestone/task ownership and progress calculation.
5. Add request/response Zod schemas in `packages/contracts` and API OpenAPI contract.
6. Build frontend data hooks with TanStack Query and shared API client.
7. Build Projects list, Project detail, Milestone timeline, task list, task detail, forms, confirmation flows.
8. Implement loading/error/empty/success states and pagination.
9. Add list filters, search, sorting, and URL-synchronised query state.
10. Add tests for domain transitions, validation, ownership, and CRUD.

### Exit gate

- Create/edit/archive project and create/edit/complete/reopen/archive task survive browser refresh.
- Milestone relationship validation works.
- Project progress is derived from canonical task/milestone data.
- All list and object queries enforce workspace scope.
- API and UI tests pass.

## 6. Phase 4 — Daily execution experience

### Goal

Make DevFlow useful every day, not merely a CRUD demonstration.

### Tasks

1. Build Today dashboard from live API queries: due today, overdue, priority, next actions, upcoming milestones, recent activity placeholders until Phase 6, focus session status.
2. Build My Tasks list and Kanban views; add Calendar only after due-date behavior and mobile layout are tested.
3. Provide keyboard- and touch-accessible status change actions as alternatives to drag-and-drop.
4. Add a command palette for navigation and fast project/task search.
5. Add notification shell and preferences; only real notification sources when available.
6. Define precise empty states that lead to create-project/create-task actions.
7. Add responsive layouts and browser tests for mobile/tablet/desktop.

### Exit gate

- Today answers what needs attention now using live API data.
- Task views use the same API source of truth.
- Filters/sorts are stable and URL state works where specified.
- Command palette is keyboard accessible.
- Critical dashboard/task flows pass Playwright.

## 7. Phase 5 — Focus sessions and time tracking

### Goal

Add a meaningful developer workflow capability connected to task execution.

### Tasks

1. Implement FocusSession model, start/pause/resume/finish/discard services, and indexes.
2. Enforce one active session per user/workspace.
3. Calculate elapsed time server-side; handle pause/resume and refresh recovery.
4. Build Focus screen with timer, task context, break options, and session note.
5. Add session history on task/project pages and weekly focus totals.
6. Add manual correction with limits and activity/audit event.
7. Test browser refresh, duplicate clicks, network retry, timezone, clock drift, and conflicting sessions.

### Exit gate

- Active timer restores accurately after refresh/relogin.
- Double submissions do not create duplicate sessions.
- Server-calculated duration is used in insights.
- Session actions emit activity/outbox events.

## 8. Phase 6 — Activity ledger, notifications, and Insights

### Goal

Provide truthful history and meaningful productivity metrics.

### Tasks

1. Implement append-only ActivityEvent and transactional OutboxEvent.
2. Emit events from successful project, milestone, task, and focus operations.
3. Add outbox dispatch worker and idempotent queue consumption.
4. Implement activity feed filters and cursor pagination.
5. Implement in-app notifications with read/unread state and deduplication.
6. Implement Insights queries for throughput, cycle time, focus time, overdue trend, and estimate-vs-actual.
7. Add charts with accessible text summaries and clearly defined calculations.
8. Implement retention policies and safe payload snapshots.

### Exit gate

- Every supported domain event produces one durable activity event.
- Duplicate outbox/worker delivery does not duplicate product effects.
- Activity survives refresh and is workspace-scoped.
- Insights use recorded history only; no fabricated trends.
- Worker failure/retry behavior is tested.

## 9. Phase 7 — Automation engine v1

### Goal

Deliver DevFlow's signature trigger → conditions → actions capability safely.

### Tasks

1. Implement AutomationRule and AutomationRun models/indexes.
2. Define finite Zod schemas for supported triggers, conditions, and actions.
3. Implement trigger matching, condition evaluator, action registry, and rule versioning.
4. Implement BullMQ execution queue, concurrency/timeout/retry/backoff, idempotency, loop prevention, and run history.
5. Build rule templates and simple automation builder.
6. Add preview/test mode that cannot mutate production data or send external messages.
7. Add first templates: due tomorrow → notify; task blocked → notify; focus session completed → add summary; PR merged → suggest status change (GitHub phase supplies event).
8. Add quotas, safe logs, and user-authorised retry/disable controls.

### Exit gate

- Supported rules work from real domain events.
- Duplicate source events do not repeat actions.
- Infinite loops and forbidden actions are blocked.
- Run statuses and errors are visible and safe.
- No arbitrary script/URL/shell execution exists.

## 10. Phase 8 — GitHub App integration

### Goal

Connect coding activity to DevFlow without over-collecting repository data.

### Tasks

1. Create GitHub App configuration in developer settings (owner supplies credentials; agent does not invent them).
2. Implement installation start/callback, repository selection, connect/disconnect, and permission display.
3. Implement raw-body HMAC webhook signature validation and delivery deduplication.
4. Process required push and pull-request events asynchronously.
5. Link repository to project and PR/branch to task through explicit user mapping or a documented reference convention.
6. Show commits/PR status in project/task activity.
7. Allow GitHub events to trigger approved automation rules.
8. Add invalid signature, replay, disconnected repo, and cross-workspace tests.

### Exit gate

- Only signed events for connected installations are processed.
- Duplicate deliveries do not create duplicate activity/runs.
- Repository ownership and workspace mapping are enforced.
- Requested permissions are least privilege and documented.
- Disconnect stops event processing and revokes stored credentials.

## 11. Phase 9 — AI Project Planner

### Goal

Add useful AI assistance without giving a model authority over the user's workspace.

### Tasks

1. Define provider interface and backend-only secret configuration.
2. Define strict `ProjectPlanSchema` and business rules.
3. Implement project brief → milestone/task draft generation with usage/time limits.
4. Store expiring drafts and display editable preview.
5. Require explicit accept/reject; only accepted drafts create project/milestone/task records.
6. Add provider timeout/error/invalid-response/quota states and usage telemetry.
7. Add tests for prompt injection strings, invalid schema, oversized output, duplicate tasks, invalid dates, and unapproved persistence.
8. Optionally add daily brief/weekly review only after planner quality and cost are measured.

### Exit gate

- AI cannot write domain records directly.
- All output is schema-validated and business-validated.
- User approval is required to persist.
- Provider secrets stay server-side.
- Core DevFlow remains fully usable when AI provider is unavailable.

## 12. Phase 10 — Production hardening, deployment, and portfolio release

### Goal

Turn the complete system into a reliable, demonstrable release candidate.

### Tasks

1. Run full unit, integration, contract, E2E, security, accessibility, and load-smoke suites.
2. Review every API route for workspace authorization and property allowlists.
3. Review auth, session, CSRF, CORS, CSP, rate limiting, secrets, webhooks, queue, and AI limits.
4. Verify logs redact secrets; add request/correlation/job IDs and health checks.
5. Run dependency audit and secret scan; remediate critical/high findings.
6. Add Mongo backups and rehearse restore; add data export and account deletion flows.
7. Validate performance on realistic data volume; add indexes based on explain plans, not guesswork.
8. Run Lighthouse and responsive test matrix; fix actual issues rather than chasing a single score.
9. Deploy web/API/worker, MongoDB, Redis, email, and GitHub App configuration using secure environment secrets.
10. Write README, setup guide, architecture overview, API docs, screenshots, demo data, known limitations, and project case study.
11. Record a short product demo showing the full core loop, automation, GitHub, and AI planner only if each is actually working.

### Exit gate

- CI passes all required jobs on the release commit.
- No unresolved critical/high security issue.
- Restore test passes.
- Core product journeys work in production-like environment.
- Accessibility/performance findings are documented and release-blocking defects fixed.
- README accurately states shipped functionality and limitations.

## 13. Cross-phase engineering rules

- Use Conventional Commits and small commits per coherent task.
- One phase at a time; do not quietly begin the next phase.
- Never replace real API flows with mock data to make a screen appear finished.
- Do not claim tests, build, lint, Lighthouse, or security audit passed unless the command was run and output inspected.
- Every feature includes loading, empty, error, success, disabled, and permission-denied states where applicable.
- Every endpoint validates input and checks workspace authorization.
- Every new dependency must have a reason and version recorded in the lockfile.
- Keep the architecture modular but not fragmented; avoid microservices.
- Prefer a small tested vertical slice over a broad untested scaffold.
- Update relevant docs when an approved decision genuinely changes; record an ADR and update dependent documents consistently.
- Never weaken security, type checking, linting, or tests to make a phase appear complete.

## 14. Antigravity operating procedure

Google Antigravity should use the approved documents as the product and architecture source of truth. Current Antigravity documentation supports persistent workspace instructions via `AGENTS.md` and on-demand agent skills under `.agents/skills/`; legacy Markdown Workflows are deprecated in favour of Skills. Do not create a legacy `.agents/workflows` plan.

### Required operating loop for every implementation task

1. **Inspect:** Read the applicable approved docs, `AGENTS.md`, current repository state, existing tests, package scripts, and Git status. Do not assume a file exists.
2. **Plan:** State the exact files/modules to touch and the acceptance criteria for the current phase only.
3. **Implement:** Work in a small vertical slice; no speculative next-phase code.
4. **Verify:** Run typecheck, lint, unit/integration tests relevant to the change, production build, and browser checks when UI is affected.
5. **Inspect UI:** Use Antigravity's browser tooling to test desktop/mobile behavior, console errors, failed requests, and screenshots where available.
6. **Review:** Inspect the diff for accidental scope, secrets, duplicated logic, unused code, and accessibility regressions.
7. **Commit:** Commit only after tests pass; never push secrets or generated local artifacts.
8. **Report and stop:** Summarise changes, commands/results, known gaps, commit SHA, and next phase. Stop and wait for the user's next implementation instruction; do not advance phases autonomously.

### Master prompt to start Antigravity

```text
You are the implementation agent for DevFlow v2. The repository contains a v1 React learning prototype and archived v1 planning notes. The approved v2 specification is in docs/PRD.md, docs/SYSTEM_ARCHITECTURE.md, docs/FRONTEND_ARCHITECTURE.md, docs/BACKEND_ARCHITECTURE.md, docs/SECURITY.md, and docs/DEVELOPMENT_PLAN.md. Root AGENTS.md contains persistent engineering rules.

First inspect the repository, active Git branch, working tree, package scripts, and all six approved documents. Do not modify code yet. Produce a concise implementation-readiness report: current repo state, what should be preserved, proposed v2 structure, prerequisites, risks, and exact Phase 0 tasks. Do not ask the user to approve or rewrite the approved documents. Do not start Phase 1 or any later phase until the user explicitly asks you to execute Phase 0.

After that, implement exactly one explicitly requested phase from DEVELOPMENT_PLAN.md. Never generate the entire product in one pass. Before coding, list the phase tasks and acceptance criteria. Keep the app buildable, write tests with the feature, run verification commands, inspect browser behavior for UI changes, review the diff, and commit only after passing checks. At the end, report exact files changed, test/build results, limitations, and commit SHA, then stop. Never claim a check passed unless you ran it and inspected the output.
```

### Suggested first message to Antigravity

Use the Master prompt above. Its first task is repository inspection and Phase 0 readiness only; implementation begins only after that audit is reviewed locally.

## 15. Final delivery principle

DevFlow is not finished when the UI looks impressive. A phase is finished only when the acceptance criteria, tests, data ownership, error states, and security constraints for that phase are satisfied. “Production-oriented” is the target; “production-ready” may only be claimed after Phase 10 gates are met.

## Related approved documents

- [PRD](PRD.md)
- [System Architecture](SYSTEM_ARCHITECTURE.md)
- [Frontend Architecture & Design](FRONTEND_ARCHITECTURE.md)
- [Backend Architecture](BACKEND_ARCHITECTURE.md)
- [Security](SECURITY.md)
