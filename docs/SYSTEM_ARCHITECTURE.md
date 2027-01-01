# DevFlow — System Architecture

> **Status:** APPROVED — Architecture baseline v2.0  
> **Date:** 2027-01-01  
> **Applies to:** DevFlow v2 rebuild  
> **Normative references:** `PRD.md`, `FRONTEND_ARCHITECTURE.md`, `BACKEND_ARCHITECTURE.md`, `SECURITY.md`, `DEVELOPMENT_PLAN.md`

This document defines the system boundaries, runtime topology, component responsibilities, major data flows, and architecture decisions. It supersedes v1 frontend-only architecture notes for v2 implementation. Preserve the v1 code/history; build v2 on the `devflow-v2` branch.

---

## 1. Architecture goals

1. Deliver a credible full-stack product for a single developer workspace.
2. Keep the system simple enough to build, test, and understand as a modular monolith.
3. Support event-driven automations, GitHub events, scheduled reminders, and AI planning without introducing microservices.
4. Enforce workspace isolation at every server-side data access boundary.
5. Make asynchronous work observable, idempotent, retryable, and safe.
6. Keep frontend server state, local UI state, and domain data distinct.
7. Enable phase-wise implementation by an AI coding agent without allowing it to invent architecture.

## 2. High-level system context

```mermaid
flowchart LR
  U[Developer] --> WEB[React Web App]
  WEB -->|HTTPS /api/v1| API[Express API]
  GH[GitHub App] -->|Signed webhooks| API
  API --> DB[(MongoDB)]
  API --> REDIS[(Redis)]
  API --> AI[AI Provider Adapter]
  API --> MAIL[Email Provider]
  REDIS --> WORKER[Background Workers]
  WORKER --> DB
  WORKER --> GHAPI[GitHub API]
  WORKER --> AI
  WORKER --> MAIL
```

### Runtime components

- **Web application:** React + TypeScript SPA, served as static assets. It contains public marketing/auth pages and the authenticated developer workspace.
- **API application:** Express 5 modular monolith. It owns authentication, authorization, validation, domain rules, persistence, integration endpoints, and API contracts.
- **MongoDB:** Primary durable store for users, workspaces, projects, tasks, milestones, focus sessions, activity events, automation rules/runs, integrations, and notifications.
- **Redis:** Queue and short-lived coordination store for BullMQ jobs, scheduled work, and bounded rate/lock functions. Redis is not the source of truth for business records.
- **Workers:** Separate process using the same API domain modules; handles outbox events, reminders, automation execution, GitHub event processing, email delivery, and AI jobs.
- **External providers:** GitHub App/API, an email provider, and a configurable AI provider accessed only from the backend.

## 3. Architectural style

Use a **modular monolith with asynchronous workers**.

Do not split projects, tasks, activity, automations, or integrations into separate network services. Keep clear module boundaries inside one API codebase. Extract a service only after measurable operational or team needs justify it.

### Domain modules

- `auth`: registration, login, session, verification, password reset.
- `workspaces`: owner workspace and workspace settings.
- `projects`: project lifecycle and repository association.
- `milestones`: project milestones and completion rules.
- `tasks`: task lifecycle, status transitions, search, filters, tags.
- `focus`: focus sessions and duration calculations.
- `activity`: append-only domain event history and feed queries.
- `notifications`: in-app notifications and optional email delivery.
- `automations`: rules, condition evaluation, action execution, run history.
- `integrations/github`: GitHub App installation, webhook verification, repository/PR mapping.
- `ai-planner`: provider adapter, prompt templates, structured result validation, draft approval.
- `insights`: read-only aggregation queries built from persisted events and sessions.

Every module exposes a small application-service interface. Other modules must not reach into another module's persistence internals.

## 4. Repository and package layout

Use an npm-workspaces monorepo. Do not reorganise files until Phase 0 has preserved the current v1 implementation and a clean v2 branch is checked out.

```text
/
├── AGENTS.md
├── docs/
│   ├── PRD.md
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── FRONTEND_ARCHITECTURE.md
│   ├── BACKEND_ARCHITECTURE.md
│   ├── SECURITY.md
│   └── DEVELOPMENT_PLAN.md
├── apps/
│   ├── web/                 # React + Vite client
│   └── api/                 # Express API + workers
├── packages/
│   └── contracts/           # Shared Zod DTOs, enums, response types
├── infrastructure/
│   ├── docker-compose.yml
│   └── deployment/          # provider-specific files added only when selected
├── scripts/
├── .github/workflows/
├── package.json             # npm workspaces and root scripts
└── README.md
```

The v1 `src/` application may be archived under `archive/devflow-v1/` during Phase 0 if necessary, but do not delete it. Preserve Git history and existing screenshots/notes. The new `apps/web` and `apps/api` are the v2 runtime boundaries.

## 5. Request and data flow

### Synchronous request

```mermaid
sequenceDiagram
  participant Browser
  participant Web as React App
  participant API as Express API
  participant Service as Domain Service
  participant DB as MongoDB
  Browser->>Web: User action
  Web->>API: HTTPS request + session cookie + CSRF token
  API->>API: Authenticate, validate, authorize
  API->>Service: Typed application command
  Service->>DB: Scoped read/write
  DB-->>Service: Persisted result
  Service-->>API: DTO/result
  API-->>Web: Consistent JSON response
  Web-->>Browser: Update TanStack Query cache/UI
```

- Browser input is untrusted.
- API validates path/query/body using Zod.
- Authentication resolves user and workspace from the server-side session.
- Authorization and workspace scope are applied before the persistence operation.
- Domain services enforce state transitions and cross-entity rules.
- Only safe response DTOs leave the API; never serialize raw Mongoose documents containing private fields.

### Domain event and automation flow

```mermaid
sequenceDiagram
  participant API
  participant DB as MongoDB transaction
  participant Outbox as Outbox worker
  participant Queue as Redis/BullMQ
  participant Rule as Automation worker
  participant External as Provider/API
  API->>DB: Update entity + ActivityEvent + OutboxEvent
  DB-->>API: Commit
  API-->>API: Return successful domain response
  Outbox->>DB: Read unpublished outbox event
  Outbox->>Queue: Enqueue idempotent job
  Rule->>Queue: Consume event job
  Rule->>DB: Load enabled rules for workspace
  Rule->>Rule: Match trigger and evaluate allowlisted conditions
  Rule->>DB: Create AutomationRun (idempotency key)
  Rule->>External: Execute allowlisted action if required
  Rule->>DB: Persist result + notification/activity + run state
```

A successful user operation must not be reported as failed merely because an asynchronous email/automation action is delayed. The outbox ensures domain changes and the intent to publish an event are committed consistently. Automation effects are processed asynchronously and expose their own run state.

### GitHub webhook flow

1. Receive the raw request body.
2. Verify `X-Hub-Signature-256` using the installation webhook secret and constant-time comparison.
3. Reject invalid signatures before parsing or enqueueing.
4. Deduplicate using GitHub delivery ID and installation/repository identity.
5. Persist a safe integration event/outbox record.
6. Enqueue processing; map only to explicitly connected repositories and matching workspace.
7. Create activity entries and evaluate opted-in automation rules.

### AI planning flow

1. User submits a brief and constraints.
2. API validates request, rate limit, workspace quota, and provider configuration.
3. Server calls the configured provider through an adapter.
4. Model output is treated as untrusted; parse against a strict Zod schema and enforce task/milestone limits.
5. Save as an expiring plan draft.
6. Client renders editable preview.
7. User explicitly approves; API revalidates and creates project/milestone/task records in a transaction.

AI output never directly executes tools, shell commands, arbitrary HTTP requests, or database writes.

## 6. State and ownership boundaries

- **MongoDB:** durable domain source of truth.
- **TanStack Query:** browser cache of server-owned state; invalidation/refetch after mutations and integration events.
- **React local state:** transient modal, menu, form visibility, drag state, and temporary interaction state.
- **URL state:** shareable page/view/filter/sort/date-range parameters.
- **Redis:** ephemeral queue/lock/cache state only; durable results remain in MongoDB.
- **ActivityEvent:** append-only audit-style product history; not a substitute for application logs.

Do not add a global client state library unless a demonstrated UI coordination problem requires it. Context is suitable for stable auth/theme/provider state, not for duplicating all server data.

## 7. API contract conventions

- Base prefix: `/api/v1`.
- JSON REST API; standard HTTP semantics.
- OpenAPI 3.1 contract generated/maintained from schemas.
- Request schemas validate params, query strings, headers, and bodies.
- Cursor-based pagination for feeds and large lists; hard maximum page size.
- Standard success shape: `{ "data": ..., "meta": ... }` where useful.
- Standard error shape: `{ "error": { "code", "message", "details?", "requestId" } }`.
- Date/time API values use ISO-8601 UTC; display in user/workspace timezone.
- Use stable public IDs (UUID/ULID style) rather than exposing sequential database identifiers.
- Mutations that may be retried accept an idempotency key where appropriate.

## 8. Deployment topology

Preferred production topology:

- `app.<domain>` serves the web client.
- `/api/*` is reverse-proxied to the API under the same site/origin where practical, simplifying secure cookie handling.
- API and worker run as separate processes from the same codebase/image.
- Managed MongoDB replica-set deployment for transactions/backups.
- Managed Redis for queue processing.
- Secrets supplied through the deployment secret manager; never committed.
- GitHub App webhook endpoint is HTTPS-only and separately monitored.

Development topology:

- Vite web dev server with `/api` proxy to Express.
- Express API on a separate local port.
- Docker Compose MongoDB single-node replica set and Redis.
- Mail provider adapter has a local development sink.
- AI provider is disabled by default unless a local environment key is configured.

## 9. Resilience and operational decisions

- Health endpoints: liveness and readiness; readiness verifies required DB/Redis access without leaking secrets.
- Worker processes use bounded concurrency and explicit job timeouts.
- Retries use exponential backoff with jitter; non-retryable validation/auth failures are not retried.
- Failed jobs retain safe diagnostic context and can be inspected/replayed through authorised admin/user flows as applicable.
- Webhook deliveries are deduplicated.
- Automation actions are idempotent and have execution limits.
- Structured logs include request/job IDs and omit credentials, session cookies, raw AI secrets, and sensitive request bodies.
- Backups and restore rehearsal are release requirements.

## 10. Architecture decisions (ADRs)

| ID | Decision | Reason |
|---|---|---|
| ADR-001 | Modular monolith + workers | Easier to understand, test, and deploy than premature microservices. |
| ADR-002 | React SPA + Express REST API | Fits the existing React learning path and makes API boundaries explicit. |
| ADR-003 | MongoDB + Mongoose | Aligns with the intended Node/Express/Mongo learning path; use references and indexes intentionally. |
| ADR-004 | Workspace-scoped ownership from day one | Prevents a later security-sensitive tenancy migration. |
| ADR-005 | TanStack Query for server state | Avoids duplicating backend data in global React state. |
| ADR-006 | Redis + BullMQ for asynchronous work | Keeps automations, reminders, email, and AI requests out of the HTTP request path. |
| ADR-007 | Transactional outbox for domain events | Prevents a committed task update from silently losing its activity/automation event. |
| ADR-008 | AI plan requires user approval | Prevents untrusted generated content from silently changing user data. |
| ADR-009 | GitHub App with least privilege | Provides repository/webhook integration without default access to source contents. |
| ADR-010 | Motion for React for deliberate UI motion | Use the current `motion` package and `motion/react` import; respect reduced motion. |

## 11. Scaling strategy

Do not optimise for speculative scale. First ensure correct ownership, indexes, bounded queries, background jobs, and measurable performance. Add read models, caching, queue partitioning, or service extraction only when measurements justify them. The product begins with a single developer workspace per account; team collaboration is a separate product decision.

## Related approved documents

- [PRD](PRD.md)
- [Frontend Architecture & Design](FRONTEND_ARCHITECTURE.md)
- [Backend Architecture](BACKEND_ARCHITECTURE.md)
- [Security](SECURITY.md)
- [Phased Development Plan](DEVELOPMENT_PLAN.md)
