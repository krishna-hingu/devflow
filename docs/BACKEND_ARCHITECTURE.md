# DevFlow — Backend Architecture

> **Status:** APPROVED — Backend baseline v2.0  
> **Date:** 2027-01-01  
> **Stack:** Node.js 26 LTS, TypeScript, Express 5, MongoDB, Mongoose, Redis, BullMQ

This document defines backend modules, data ownership, persistence models, APIs, events, workers, integrations, and operational boundaries. The backend is a modular monolith; do not build microservices for the first release.

---

## 1. Runtime and dependencies

### Core stack

- Node.js 26 Active LTS at implementation start; pin the selected 26.x patch in `.nvmrc`/tooling and update through controlled dependency maintenance.
- TypeScript strict mode.
- Express 5.x for HTTP routing and middleware.
- MongoDB Atlas (replica-set deployment in production) and Mongoose.
- Redis + BullMQ for scheduled/background jobs.
- Zod for request, environment, configuration, and AI output validation.
- Shared `packages/contracts` for request/response schemas and domain enums.
- Pino for structured logs.
- Helmet, explicit CORS policy, rate limiting, cookie handling, and CSRF protection.
- OpenAPI 3.1 documentation.
- Vitest + Supertest for unit/integration tests.

Use current compatible patch versions at the time each phase begins. Commit the lockfile. Never use `latest` without a lockfile or use a package just because an agent suggested it.

## 2. Service structure

```text
apps/api/src/
├── app.ts                    # Express app composition; no listen()
├── server.ts                 # Process startup/shutdown
├── worker.ts                 # BullMQ worker startup/shutdown
├── config/                   # Zod-validated environment/config
├── middleware/               # Auth, CSRF, request ID, validation, errors
├── infrastructure/
│   ├── database/
│   ├── redis/
│   ├── queue/
│   ├── email/
│   ├── github/
│   ├── ai/
│   └── logging/
├── modules/
│   ├── auth/
│   ├── workspaces/
│   ├── projects/
│   ├── milestones/
│   ├── tasks/
│   ├── focus/
│   ├── activity/
│   ├── notifications/
│   ├── automations/
│   ├── integrations/
│   ├── ai-planner/
│   └── insights/
└── tests/
```

Each module may contain `routes`, `schemas`, `controller`, `service`, `repository`, `model`, and tests. Do not create all these files mechanically when a module does not need them; keep a clear separation of HTTP concerns, business rules, and persistence.

### Request pipeline

1. Request ID and safe logging context.
2. Security headers and request size limits.
3. CORS/origin checks and cookie parsing.
4. CSRF validation for state-changing browser requests.
5. Route-level rate limit where needed.
6. Authentication and workspace context resolution.
7. Validate params/query/body with Zod.
8. Authorize object/function/property access.
9. Controller maps HTTP to application service.
10. Service enforces domain invariants and repository operations.
11. Centralised error handler returns standard error envelope.

Webhook routes use their own raw-body verification sequence before JSON parsing. Health routes are minimal and do not expose secrets or database internals.

## 3. Data model and ownership

Use stable UUID/ULID-style public IDs. Mongoose documents may use internal ObjectIds, but do not expose them as authorization credentials. Every tenant-owned record includes `workspaceId`, even when also carrying `userId`, `projectId`, or `taskId`.

### User

- `id`, `emailNormalized` (unique), `name`, `passwordHash`, `emailVerifiedAt`, `avatarUrl?`, `timezone`, `createdAt`, `updatedAt`, `status`.
- Never return `passwordHash` in API DTOs.
- Account deletion/export flows are designed before public launch.

### Session

- `id`, `userId`, `workspaceId`, `tokenHash`, `createdAt`, `lastSeenAt`, `expiresAt`, `revokedAt?`, `userAgentSummary?`, `ipPrefix?`.
- Raw opaque session token is returned only once in an HttpOnly cookie; store only a cryptographic hash.

### Workspace

- `id`, `ownerUserId`, `name`, `slug`, `timezone`, `preferences`, `createdAt`, `updatedAt`, `archivedAt?`.
- V1 has one owner and no team membership UI. `workspaceId` is still mandatory on every business query.

### Project

- `id`, `workspaceId`, `name`, `description`, `status` (`planned|active|on_hold|completed|archived`), `startAt?`, `targetAt?`, `color?`, `icon?`, `createdById`, `createdAt`, `updatedAt`, `archivedAt?`, `githubIntegrationId?`, `repositoryFullName?`.
- Index: `{ workspaceId: 1, status: 1, updatedAt: -1 }`; text/search indexes selected based on actual query requirements.

### Milestone

- `id`, `workspaceId`, `projectId`, `name`, `description?`, `status`, `targetAt?`, `sortOrder`, `createdAt`, `updatedAt`, `completedAt?`.
- Index: `{ workspaceId: 1, projectId: 1, sortOrder: 1 }`.

### Task

- `id`, `workspaceId`, `projectId`, `milestoneId?`, `title`, `description?`, `status`, `priority`, `dueAt?`, `estimateMinutes?`, `tags[]`, `sortOrder`, `createdById`, `createdAt`, `updatedAt`, `completedAt?`, `archivedAt?`, `githubBranch?`, `githubPullRequestRefs[]`.
- Status values: `inbox|todo|in_progress|in_review|blocked|done|cancelled`.
- Priority values: `low|normal|high|urgent`.
- Indexes: `{ workspaceId: 1, projectId: 1, status: 1, sortOrder: 1 }`; `{ workspaceId: 1, dueAt: 1, status: 1 }`; `{ workspaceId: 1, updatedAt: -1 }`.
- Validate project/milestone ownership and status transitions in the service, not only in the UI.

### FocusSession

- `id`, `workspaceId`, `userId`, `projectId?`, `taskId?`, `status` (`running|paused|completed|discarded`), `startedAt`, `pausedAt?`, `endedAt?`, `plannedMinutes?`, `actualSeconds`, `note?`, `createdAt`, `updatedAt`.
- Server calculates elapsed time from trusted timestamps and pause intervals. Client timer display is a projection, not authoritative duration.
- Index: `{ workspaceId: 1, userId: 1, startedAt: -1 }`; ensure at most one active running session per user/workspace through service guard and an appropriate partial unique index/lock strategy.

### ActivityEvent (append-only)

- `id`, `workspaceId`, `actorType` (`user|system|automation|github`), `actorId?`, `source`, `eventType`, `entityType`, `entityId?`, `projectId?`, `safeSnapshot`, `metadata`, `createdAt`, `correlationId?`.
- Do not store secrets, full webhook bodies, raw AI prompts, or unnecessary personal data.
- Index: `{ workspaceId: 1, createdAt: -1, _id: -1 }`; additional entity indexes as required.
- Do not mutate past events to reflect current entity state.

### OutboxEvent

- `id`, `workspaceId`, `eventType`, `aggregateType`, `aggregateId`, `payload`, `createdAt`, `publishedAt?`, `attempts`, `lastErrorCode?`.
- Written in the same MongoDB transaction as the domain mutation and ActivityEvent when the event must not be lost.
- Worker publishes to BullMQ and marks it published. Reprocessing is safe.

### AutomationRule

- `id`, `workspaceId`, `name`, `description?`, `enabled`, `triggerType`, `conditions` (typed JSON schema), `actions[]` (allowlisted action schemas), `createdById`, `createdAt`, `updatedAt`, `lastRunAt?`.
- Only supported condition/action types can be stored. No eval, script, shell, or arbitrary URL actions.

### AutomationRun

- `id`, `workspaceId`, `ruleId`, `sourceEventId`, `idempotencyKey` (unique), `status` (`queued|running|succeeded|failed|skipped|retrying`), `startedAt?`, `finishedAt?`, `attempt`, `safeLog[]`, `errorCode?`, `nextRetryAt?`.
- Index: unique `{ workspaceId: 1, idempotencyKey: 1 }`; `{ workspaceId: 1, ruleId: 1, createdAt: -1 }`.

### Integration

- `id`, `workspaceId`, `provider` (`github`), `installationId`, `accountLogin`, `repositoryIds[]`, `grantedPermissions`, `encryptedCredentialRef?`, `connectedAt`, `lastEventAt?`, `status`.
- Keep provider tokens server-side and encrypted; never return them to the client.

### Notification

- `id`, `workspaceId`, `userId`, `category`, `title`, `body`, `href?`, `sourceEventId?`, `readAt?`, `createdAt`, `dedupeKey?`.
- Unique dedupe key within workspace/user where a notification is generated from a repeatable source event.

### AiPlanDraft

- `id`, `workspaceId`, `userId`, `provider`, `model`, `inputSummary`, `validatedPlan`, `status` (`pending_review|accepted|rejected|expired`), `usageMetadata`, `expiresAt`, timestamps.
- Do not persist raw sensitive prompt data unless required; retain only what is necessary to show and approve the draft.

## 4. Core domain rules

- Every project/task/milestone lookup includes `workspaceId` in the database filter.
- A task's project and milestone must belong to the same workspace; milestone must belong to the same project.
- Deleting a project is normally archive-first; hard deletion is a separate confirmed operation with a documented cascade strategy.
- `done` status sets `completedAt`; reopening clears or preserves completion history according to a documented event policy (do not erase historical ActivityEvent records).
- Progress is derived from tasks/milestones by one shared domain function; the frontend never posts a calculated progress value.
- Focus duration is calculated server-side.
- Each meaningful domain mutation produces one activity event and, when needed, one outbox event.
- Automation actions re-enter domain services; they do not update collections directly.

## 5. REST API contract

Base: `/api/v1`. Use Zod schemas and OpenAPI 3.1. Examples below describe route groups, not permission to implement every endpoint in Phase 1.

### Authentication / workspace

- `GET /auth/csrf`
- `GET /auth/session`
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/verify-email`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET/PATCH /workspace`

### Projects / milestones / tasks

- `GET/POST /projects`
- `GET/PATCH/DELETE /projects/:projectId`
- `GET/POST /projects/:projectId/milestones`
- `PATCH/DELETE /milestones/:milestoneId`
- `GET/POST /tasks`
- `GET/PATCH/DELETE /tasks/:taskId`
- `POST /tasks/:taskId/complete`
- `POST /tasks/:taskId/reopen`
- `GET /search?q=...`

### Focus / activity / notifications / insights

- `POST /focus-sessions`
- `GET /focus-sessions/active`
- `POST /focus-sessions/:sessionId/pause`
- `POST /focus-sessions/:sessionId/resume`
- `POST /focus-sessions/:sessionId/complete`
- `GET /focus-sessions`
- `GET /activity`
- `GET /notifications`
- `POST /notifications/:notificationId/read`
- `POST /notifications/read-all`
- `GET /insights/overview`
- `GET /insights/throughput`
- `GET /insights/focus`

### Automation / integrations / AI

- `GET/POST /automations`
- `GET/PATCH/DELETE /automations/:automationId`
- `POST /automations/:automationId/test`
- `POST /automations/:automationId/enable`
- `POST /automations/:automationId/disable`
- `GET /automations/:automationId/runs`
- `POST /automation-runs/:runId/retry` (only eligible failed runs)
- `POST /integrations/github/install`
- `GET /integrations/github/callback`
- `GET/PATCH/DELETE /integrations/github/:integrationId`
- `POST /webhooks/github` (signature verification before processing)
- `POST /ai/project-plans`
- `GET /ai/project-plans/:draftId`
- `POST /ai/project-plans/:draftId/accept`
- `POST /ai/project-plans/:draftId/reject`

Use cursor pagination for activity, tasks, notifications, and automation runs. All list endpoints have filter allowlists and a maximum page size. Never accept raw MongoDB filters, sort expressions, or arbitrary field paths from the client.

## 6. Background jobs and scheduling

Use BullMQ queues with bounded concurrency and typed job payloads:

- `outbox-dispatch`: publish durable outbox events.
- `automation-execution`: evaluate and execute rule actions.
- `scheduled-reminders`: due-soon/overdue evaluation and daily schedules.
- `github-events`: process verified, deduplicated GitHub webhook deliveries.
- `email-delivery`: verification, reset, and user-configured notification email.
- `ai-generation`: optionally process AI requests asynchronously if latency/limits require it.

Job handlers must:

- Validate job payloads again.
- Check workspace/rule/resource state at execution time.
- Be idempotent.
- Enforce per-workspace limits and execution timeout.
- Use retry only for transient errors; exponential backoff with jitter.
- Persist final outcome and safe diagnostics.
- Avoid sending duplicate email/notifications on retry.
- Never execute arbitrary shell commands, dynamic JavaScript, or arbitrary network targets.

## 7. Automation engine design

### Execution pipeline

1. Receive a domain/outbox event.
2. Resolve the event's workspace from trusted persisted data.
3. Find enabled rules matching the event type and workspace.
4. Validate rule version and supported schema.
5. Evaluate allowlisted conditions against a bounded event context.
6. Create a run record with a unique idempotency key (`ruleId + sourceEventId + ruleVersion`).
7. Execute each allowed action through an application service.
8. Persist action results and run status.
9. Emit safe notification/activity where required.

### Safety constraints

- No user-authored code execution.
- No free-form `fetch(url)` or outbound HTTP step in v1.
- No delete-user/project/task actions in the first automation release.
- Maximum actions per rule, runs per workspace/time window, and chain depth.
- Detect automation-generated event loops using source/run correlation and a maximum chain depth.
- Rule edits create a new version; a queued run records the version it used.
- Test/preview mode must not mutate real data or send real email.

## 8. GitHub integration implementation

- Use a GitHub App installation, not a broad personal access token stored in the browser.
- Request the minimum repository permissions required for metadata and pull-request metadata; do not request Contents read/write by default.
- Subscribe only to required push and pull-request events.
- Verify `X-Hub-Signature-256` over raw bytes with HMAC-SHA256 and constant-time comparison.
- Store and deduplicate GitHub delivery IDs.
- Store only safe payload fields needed for event context; do not persist entire webhook payloads without a defined retention/privacy purpose.
- Map installation/repository IDs to a workspace and project; reject events for unknown/disconnected repositories.
- Provide disconnect/revocation and permission status.
- Webhook processing is asynchronous after successful verification and durable receipt.

## 9. AI provider architecture

Create a provider interface so the product domain does not depend on one model SDK:

- `generateProjectPlan(input, context) -> unknown provider output`.
- Validate/normalise output into a strict `ProjectPlanSchema`.
- Apply business checks: max milestones/tasks, valid date ordering, no unsupported statuses, bounded estimates, no duplicated IDs, dependencies form an acyclic graph if dependencies are supported.
- Store a draft and usage metadata.
- User explicitly approves/rejects/edits before persistence.
- Timeout, retry, output token, cost, and per-workspace usage limits.
- Provider keys remain in backend environment/secret store.
- Prompt-injection attempts inside user descriptions or imported external metadata are treated as content, not instructions to the agent/tooling.
- No AI-generated shell or arbitrary automation code.

## 10. Validation, errors, and documentation

- Validate all external values with Zod: params, query, JSON body, webhook events after signature verification, environment config, worker job payloads, and AI output.
- Use typed domain errors mapped centrally to safe HTTP codes.
- No unhandled promise rejection or per-route ad hoc error envelope.
- OpenAPI describes path/query/body, response, auth requirement, and common errors.
- API docs are generated/checked in CI so code/schema drift is caught.

## 11. Testing strategy

- Unit: domain transition rules, progress calculation, date/time rules, condition evaluator, automation idempotency keys, AI plan schema/business checks.
- Integration: repositories and services against a MongoDB replica-set test instance; authentication/session, cross-workspace access, event/outbox persistence, job retry behavior.
- API: Supertest for status codes, envelopes, validation errors, cookies/CSRF, authorization, pagination and rate limits.
- Contract: API response/request types match `packages/contracts` and OpenAPI.
- Webhook: valid signature, invalid signature, replay/deduplication, unknown installation, payload schema mismatch.
- Worker: transient retry, terminal failure, duplicate delivery, automation loop prevention.
- All tests use isolated workspaces and cleanup.

## 12. Operational requirements

- Structured Pino logs with requestId/correlationId/jobId; redact headers/cookies/secrets.
- `GET /health/live` for process liveness and `GET /health/ready` for required dependencies.
- Graceful shutdown closes HTTP server, workers, MongoDB, and Redis connections.
- Connection pool and request/job timeouts are configured.
- Backups, restore test, data export, and account deletion flows are release criteria.
- Do not cache private workspace data across users without explicit workspace-scoped cache keys.

## Related approved documents

- [PRD](PRD.md)
- [System Architecture](SYSTEM_ARCHITECTURE.md)
- [Frontend Architecture & Design](FRONTEND_ARCHITECTURE.md)
- [Security](SECURITY.md)
- [Phased Development Plan](DEVELOPMENT_PLAN.md)
