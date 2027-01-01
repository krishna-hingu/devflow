# DevFlow — Product Requirements Document (PRD)

> **Status:** APPROVED — Product baseline v2.0  
> **Date:** 2027-01-01  
> **Product:** DevFlow — Developer Workflow Workspace  
> **Audience:** Product, design, frontend, backend, QA, security, and Antigravity implementation agents

This is the canonical product definition for DevFlow v2. It supersedes the v1 learning-project scope in `Devflow_Plan/`. The v1 application remains a useful React practice prototype and must be preserved in Git history; it is not the architecture or feature boundary for v2.

---

## 1. Product vision

**DevFlow helps independent developers plan projects, execute focused work, connect their coding activity, and automate repetitive development workflows from one personal workspace.**

DevFlow is not intended to be another generic to-do list. Its product loop is:

**Plan → Execute → Connect code activity → Automate → Review.**

A developer should be able to turn an idea into a manageable plan, work through tasks, record focused effort, see relevant GitHub activity, automate recurring routines, and understand what is moving or blocked.

### Product positioning

- **Category:** Personal developer workflow / productivity workspace.
- **Primary audience:** Individual software developers, self-directed learners, freelancers, and indie builders managing multiple projects.
- **Initial account model:** One owner per workspace. The data model is workspace-scoped so a future team model is possible, but team collaboration is not part of the first release.
- **Core promise:** Bring project planning, execution, code context, focus, and practical automation together without the complexity of an enterprise project-management suite.

### Product principles

1. **Developer-specific, not generic PM:** GitHub activity, focus sessions, project briefs, task execution, and developer-oriented automations are first-class concepts.
2. **One source of truth:** Project, task, focus, activity, and automation data must have clear ownership and relationships.
3. **Automation is explainable:** Every automation has a visible trigger, conditions, actions, run history, and retry/error state.
4. **AI proposes; the user decides:** AI-generated plans are drafts until reviewed and explicitly accepted.
5. **Useful before impressive:** Motion and visual effects reinforce hierarchy and feedback; they must not obscure information or slow the application.
6. **Secure by default:** Every resource is scoped to the authenticated workspace on the server.

## 2. User problem and jobs to be done

A developer working on personal, learning, portfolio, freelance, or indie projects often spreads work across notes, task trackers, GitHub, timers, and reminders. This creates context switching and makes it difficult to answer:

- What should I work on today?
- Which tasks are blocked, overdue, or high priority?
- What is happening in a project and in its connected repository?
- How much focused time did I spend, and what did it produce?
- Which repetitive actions could be automated safely?
- What did I complete this week, and what should I do next?

### Primary jobs

- **Plan a project:** Capture a project brief and break it into milestones and actionable tasks.
- **Execute work:** Manage tasks in list and board views, set priorities and dates, and move work through a clear lifecycle.
- **Stay focused:** Start, pause, resume, and complete a focus session associated with a task or project.
- **Keep context:** See project/task changes and connected GitHub events in one activity stream.
- **Automate routines:** Create rules such as “when a task becomes blocked, notify me” or “when a linked pull request is merged, suggest completing the task.”
- **Review progress:** Understand throughput, cycle time, focus time, overdue work, and weekly progress using recorded history rather than fabricated estimates.

## 3. Personas

### Persona A — Independent developer

Manages several personal or client projects, wants an uncluttered daily view, tracks tasks and focus time, and benefits from GitHub-linked activity.

### Persona B — Developer learning by building

Works on learning and portfolio projects, wants to translate a goal into a practical backlog, understand progress, and maintain a consistent weekly routine.

### Persona C — Freelance / indie builder

Juggles deliverables and deadlines, needs lightweight project organisation, reminders, and repeatable automations without team-administration overhead.

## 4. Product areas and feature requirements

Priority notation: **P0 = required for the first coherent full-stack release; P1 = differentiating follow-on capability; P2 = explicitly deferred.**

### 4.1 Public site and account access — P0

- Public landing page explaining the product and its core workflow.
- Sign up, sign in, sign out, email verification, forgot-password, and reset-password flows.
- Authenticated application routes must not render private data before session verification.
- Account profile and essential preferences: name, timezone, theme, and notification preferences.
- No fake customer logos, testimonials, performance claims, or fabricated user counts.

### 4.2 Workspace and onboarding — P0

- Create one personal workspace during onboarding.
- Set workspace name and timezone.
- Guided first-use flow: create/import a project, add a first task, and optionally start a focus session.
- Every project, task, activity record, focus session, automation, integration, and notification belongs to a workspace.
- Workspace membership/team invites are deferred to P2.

### 4.3 Projects and milestones — P0

- Create, view, update, archive, and delete projects with confirmation for destructive actions.
- Project fields: name, description, status, start date, target date, colour/icon, optional repository link.
- Project detail page includes overview, milestones, task views, linked repository summary, and recent activity.
- Create, edit, reorder, complete, and reopen milestones.
- Project progress is calculated from task/milestone state using a documented rule; never store a second manually editable progress number.
- Project deletion must explain the effect on associated tasks, milestones, and events before confirmation. Prefer archive over permanent deletion in normal use.

### 4.4 Tasks and work views — P0

- Create, view, update, complete/reopen, archive, and delete tasks.
- Task fields: title, description, project, optional milestone, status, priority, due date, estimate, tags, and timestamps.
- Status lifecycle: `inbox`, `todo`, `in_progress`, `in_review`, `blocked`, `done`, `cancelled`.
- Priority: `low`, `normal`, `high`, `urgent`.
- List view with search, filters, sorting, and pagination.
- Kanban view grouped by status with accessible drag-and-drop plus non-drag status controls.
- Calendar view for due dates; tasks without a due date remain accessible in list/board views.
- Task detail drawer or page with metadata, activity, linked pull requests, and focus history.
- Search/filter/sort state should be reflected in URL query parameters when shareable/bookmarkable.
- Task status and project progress must update from canonical task data; no duplicated count/progress state.

### 4.5 Today dashboard — P0

The dashboard answers **“What should I know and do today?”**, not “show me every project again.”

- Today summary: tasks due today, overdue tasks, open tasks, recent completions, and active focus session.
- “Next best actions” list ordered by explicit priority and due date rules; explain the ordering.
- Focus session quick start.
- Upcoming milestones/deadlines.
- Recent meaningful activity, including GitHub events when integration is enabled.
- Empty, loading, stale, and error states for each data section.
- All metrics derived from API data and persisted event/session history.

### 4.6 Focus and time tracking — P0

- Start a focus session linked to an optional task/project.
- Pause, resume, finish, and discard with explicit confirmation for discard.
- Configurable focus and break durations; a sensible default preset is supplied.
- Persist sessions server-side; the server is authoritative for start/end times and duration calculations.
- Allow manual correction with an audit event and reasonable bounds.
- Focus history by task/project and weekly totals.
- Timer UI must recover correctly after refresh or reconnect by querying server session state.

### 4.7 Activity timeline — P0

- Append-only activity records for meaningful project, milestone, task, focus, automation, integration, and account actions.
- Activity includes actor/source, entity reference, workspace, event type, safe display payload, and timestamp.
- Filter by project, entity type, source, and date range; cursor pagination.
- A deleted entity may be displayed from a safe snapshot in its event; private payloads and secrets must never be copied into activity metadata.
- Activity records are not the same as application logs.

### 4.8 Notifications — P0

- In-app notification centre with unread count, read/unread state, deep link, and category.
- Initial notification sources: due reminders, task assignment to self (data-model ready), automation runs, focus completion, and GitHub integration events.
- Email delivery is an optional channel controlled by preferences; in-app notifications remain the baseline.
- Notification delivery must be idempotent and rate-limited.

### 4.9 Automation centre — P1 (flagship differentiator)

A simple, understandable trigger → conditions → actions rule builder.

**Initial triggers**

- `task.created`
- `task.status_changed`
- `task.due_soon` / `task.overdue` (scheduled evaluation)
- `focus_session.completed`
- `github.pull_request.opened`
- `github.pull_request.merged`
- `daily.schedule`

**Initial conditions**

- Project, task status, priority, tags, due-date window, linked repository, event actor/source.
- Conditions are schema-defined; no arbitrary JavaScript or executable expressions.

**Initial actions**

- Create an in-app notification.
- Create a task from a constrained template.
- Update a task status when the rule explicitly allows it.
- Add a safe activity note.
- Send an email notification when configured.
- Generate a daily/weekly digest (digest generation may be staged after basic rules).

**Requirements**

- Rule templates for common developer routines.
- Enable/disable, duplicate, edit, and delete rules.
- Explain each rule in plain language before saving.
- Run history: queued, running, succeeded, failed, skipped, retrying; show timestamp, matched condition, safe output, and error summary.
- Idempotency, bounded retries, loop prevention, per-workspace quotas, and manual retry for eligible failures.
- Destructive or externally visible actions require explicit configuration and clear preview.

### 4.10 GitHub integration — P1 (flagship differentiator)

- Connect a GitHub account/repository through a GitHub App installation flow.
- Request the minimum permissions needed for repository metadata, pull-request metadata, and webhook events. Do not request source-code read access unless a later approved feature truly requires it.
- Receive push and pull-request webhook events; verify signatures before processing.
- Deduplicate deliveries and store safe event summaries.
- Link a DevFlow project to a repository and a task to a branch/pull request by explicit user action or well-defined reference convention.
- Show commits/PR events in project/task activity.
- A merged pull request may trigger a suggested status update or a user-configured automation; never silently mark unrelated tasks complete.
- Disconnect/revoke integration and remove stored credentials/installation references safely.

### 4.11 AI project planner — P1 (flagship differentiator)

- User enters a project goal/brief, target outcome, optional stack, constraints, and target date.
- AI returns a structured draft: project summary, milestones, tasks, suggested priority, estimated effort, dependencies, and risks.
- Validate all output against strict schemas and business rules.
- User reviews, edits, removes, and approves the draft before any project/task records are created.
- Provider is accessed only by the backend; provider keys never reach the browser.
- Record generation metadata and cost/usage counters without logging secrets or unnecessary personal content.
- Include retry, rate-limit, timeout, provider-error, and invalid-output states.

### 4.12 Insights — P1

- Weekly task throughput, median cycle time, overdue trend, focus time by project, estimate-versus-actual, and activity trend.
- Date-range filters and project filters.
- Every chart derives from real recorded dates/events/sessions; no invented historical trend from current task status.
- State the calculation definitions in the UI or help text.

## 5. Primary end-to-end journeys

1. **First use:** Landing → sign up → verify email → create workspace → onboarding → create project → add milestone → create task → dashboard.
2. **Daily execution:** Dashboard → open next task → start focus session → pause/resume → complete task → activity updated → dashboard refreshed.
3. **Project planning:** New project → enter brief → request AI plan → review/edit proposed milestones and tasks → approve → project and tasks created.
4. **Code connection:** Connect GitHub App → choose repository → link project → receive verified PR webhook → display event → optional matching automation runs.
5. **Automation:** Choose template → configure trigger/condition/action → test/preview → enable → trigger event → inspect run result → retry or disable if needed.
6. **Weekly review:** Insights → inspect throughput and focus history → inspect overdue/blocked tasks → adjust next week's priorities.

## 6. Non-functional requirements

- Responsive and usable from 320px mobile through wide desktop.
- Keyboard-accessible navigation, dialogs, menus, command palette, filters, and drag/drop alternatives.
- Respect `prefers-reduced-motion` and provide a reduced-motion UI setting.
- Common workspace list APIs should be cursor-paginated and bounded.
- No cross-workspace reads or writes; automated tests must prove isolation.
- User data survives sign-out/sign-in and browser refresh.
- Errors are actionable and do not expose stack traces, tokens, or internal details.
- Background automations are observable, idempotent, retryable, and bounded.
- AI output is always treated as untrusted input until schema and business-rule validation pass.
- Production readiness is a release gate, not a visual claim.

## 7. Success measures and release criteria

### Product measures

- New user can create a workspace, project, milestone, and task without assistance.
- New user can start and finish a focus session linked to a task.
- A user can identify overdue/priority work from Today without opening every project.
- A user can configure and understand at least one automation without reading implementation documentation.
- GitHub events are correctly linked to the intended repository/project and never duplicated after webhook redelivery.
- AI plan is not persisted until user confirmation.

### Engineering release gates

- Core user journeys pass automated end-to-end tests.
- All API inputs are validated; errors use a consistent envelope.
- Workspace isolation tests cover list, read, update, delete, search, exports, and background jobs.
- No critical/high security finding remains open at release.
- Build, lint, typecheck, unit, integration, and E2E checks pass in CI.
- Lighthouse/accessibility/performance checks are run and documented; no unsupported score is claimed in marketing.
- Backup restore and data export are tested before calling the app production-ready.

## 8. Explicitly out of scope for the first product release

- Multi-user teams, invites, roles/permissions UI, comments/mentions, and real-time collaboration.
- Billing, subscription plans, marketplace, and public API keys.
- Replacing Jira/Linear/GitHub Projects.
- A full AI coding agent that edits repositories or executes shell commands.
- Training or hosting a foundation model.
- Arbitrary user-defined JavaScript automation, shell execution, custom webhooks to arbitrary URLs, or unrestricted HTTP actions.
- Native desktop/mobile applications.
- Slack, Discord, calendar, and every third-party integration at once.

These are future opportunities only after the core product is reliable and actual usage justifies them.

## 9. Product acceptance statement

DevFlow v2 is successful when a solo developer can plan a real project, execute tasks with focus/time context, connect relevant GitHub events, automate a safe recurring workflow, and review meaningful productivity history in one dependable workspace. It must remain understandable, secure, and testable—not merely visually impressive.

## 10. Canonical decisions

- Product name: **DevFlow**.
- Product descriptor: **Developer Workflow Workspace**.
- Core loop: **Plan → Execute → Connect → Automate → Review**.
- Initial user: individual developer / independent builder.
- First backend: Node.js + Express + MongoDB.
- AI: optional P1 assistive capability, always approval-based.
- Automations and GitHub integration: P1 differentiators built on a reliable P0 core.
- This PRD is approved and is not awaiting further product approval.

## Related approved documents

- [System Architecture](SYSTEM_ARCHITECTURE.md)
- [Frontend Architecture & Design](FRONTEND_ARCHITECTURE.md)
- [Backend Architecture](BACKEND_ARCHITECTURE.md)
- [Security](SECURITY.md)
- [Phased Development Plan](DEVELOPMENT_PLAN.md)
