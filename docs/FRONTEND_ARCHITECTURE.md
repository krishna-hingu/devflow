# DevFlow — Frontend Architecture & Product Design

> **Status:** APPROVED — Frontend baseline v2.0  
> **Date:** 2027-01-01  
> **Product feel:** Premium developer workspace — focused, technical, calm, responsive

This document is the canonical source for frontend structure, navigation, screen responsibilities, design system, motion, accessibility, and UI state. Follow `PRD.md` and `SYSTEM_ARCHITECTURE.md`; do not implement frontend mock data as though it were persistent backend data.

---

## 1. Frontend objectives

- Make DevFlow feel like a polished developer tool, not a generic admin template.
- Make the core Plan → Execute → Connect → Automate → Review loop discoverable.
- Use a consistent app shell with pages that have distinct responsibilities.
- Keep server-owned data in a query/cache layer and UI-only state local.
- Build responsive, keyboard-friendly interactions and complete loading/empty/error/success states.
- Use Motion for React for purposeful transitions and micro-interactions, not constant decoration.

## 2. Technology baseline

- React 19.x + TypeScript.
- Vite for local development/build.
- React Router for route composition and protected routes.
- Tailwind CSS v4 with CSS-first theme tokens.
- Motion for React (`motion` package, import from `motion/react`) for animation.
- TanStack Query for server state, caching, retries, and invalidation.
- React Hook Form + Zod for forms and client-side validation aligned with API schemas.
- Lucide React for icons.
- Recharts for data visualisation in the Insights area when Phase 6/9 reaches it.
- Radix primitives or accessible equivalent for dialog, dropdown, popover, tooltip, and command menu foundations when custom behavior is needed.

Do not add a large component library or charting dependency before the corresponding feature phase. Pin versions through the lockfile and validate compatibility at the implementation phase.

## 3. Information architecture

### Public routes

- `/` — marketing/overview page with product explanation and clear sign-in/get-started actions.
- `/login`
- `/register`
- `/forgot-password`
- `/reset-password`
- `/verify-email`

### Authenticated routes

```text
/app/dashboard
/app/today
/app/projects
/app/projects/new
/app/projects/:projectId
/app/projects/:projectId/settings
/app/tasks
/app/tasks/:taskId
/app/focus
/app/activity
/app/automations
/app/automations/new
/app/automations/:automationId
/app/integrations
/app/insights
/app/notifications
/app/settings/profile
/app/settings/preferences
/app/settings/security
```

`/app/dashboard` and `/app/today` may share a component initially if the content distinction is not useful; do not create duplicate screens solely to fill navigation. The final nav should be compact and based on the user’s daily workflow:

- Today / Dashboard
- Projects
- My Tasks
- Focus
- Activity
- Automations
- Insights
- Integrations (can live under Settings until the integration phase)

Profile, preferences, security and notifications are accessible through the user menu/header. No separate Analytics page that duplicates Dashboard; Insights is the deeper historical analysis area.

## 4. Screen responsibilities and hierarchy

### 4.1 Public landing page

- Hero explains who DevFlow helps and its differentiated loop.
- Show genuine UI previews built from the actual app, not fabricated product screenshots.
- Feature groups: project planning, focus execution, GitHub context, automations, insights.
- Clear CTA to register/sign in.
- No fake testimonials, user counts, company logos, or unsupported claims.
- Motion is subtle; hero animation must not delay content or harm LCP.

### 4.2 Today / Dashboard

Primary question: **What should I do next, and what needs attention?**

Recommended content order:

1. Welcome/context and date/timezone.
2. Today summary: due today, overdue, open high-priority, focus time today.
3. Current focus session card with resume/finish action.
4. Next actions ordered by explicit priority/due-date rules.
5. Upcoming milestone/deadline strip.
6. Recent relevant activity (including GitHub when linked).
7. Optional weekly pulse; do not make the dashboard a second Projects page.

All numbers are API-derived. Zero-data states must explain the next useful action.

### 4.3 Projects

- Search and filters at the top.
- Compact card/list view with name, status, dates, milestone progress, open task count, and connected repository indicator.
- Primary action: New Project, with normal creation and “Plan with AI” entry point when AI phase exists.
- Project detail has a project summary, milestone roadmap, task views, linked repository, and project activity.
- Avoid huge cards with repeated data that already appears in the task list.

### 4.4 My Tasks

- List and Kanban view as core; Calendar view may be introduced in the same phase if task date behavior is tested.
- Quick filters: assigned to me (self in v1), due today, overdue, blocked, high/urgent, completed.
- Filters/sort/page state encoded in URL where reasonable.
- Drag/drop is an enhancement, never the only way to change status.
- Task detail drawer/page contains description, status, priority, date, estimate, milestone, activity, focus history, and PR links when available.

### 4.5 Focus

- Focus screen removes distractions while retaining the active task and project context.
- Large timer, start/pause/resume/finish, break controls, session note, task switch with confirmation.
- Do not make completion dependent on an animation finishing.
- Rehydrate session from server after refresh; never rely solely on an in-memory interval.

### 4.6 Activity

- Chronological feed with meaningful event labels, project/task links, source labels (user, GitHub, automation, system), time, and filter controls.
- Infinite scroll/cursor pagination; do not fetch unlimited history.
- Distinguish product activity from technical server logs.

### 4.7 Automations

- Automation list shows name, trigger summary, enabled state, last run, recent outcome.
- Rule editor uses three readable blocks: **When this happens → Only if → Then do this**.
- Offer templates before blank-canvas construction.
- Preview the rule in plain English before save.
- Run history exposes safe diagnostics, not secrets or raw provider payloads.
- No arbitrary code editor, JavaScript expression execution, or shell action.

### 4.8 Integrations

- Connected/disconnected state, repository selection, granted permissions, last sync, event health, disconnect control.
- Make permissions understandable and show which capabilities are unavailable without additional grants.
- GitHub integration must never expose installation credentials to client code.

### 4.9 Insights

- Date-range and project filters.
- Throughput, cycle time, focus distribution, planned-vs-actual focus, overdue trend, and completion trend.
- Charts include title, unit, date range, empty state, and accessible textual summary.
- Never infer historical progress from current snapshot data alone.

### 4.10 Account and settings

- Profile: name, email status, avatar if supported.
- Preferences: theme, timezone, start-of-week, notification preferences, motion preference.
- Security: active sessions, revoke session, password update, connected identity.

## 5. Frontend code organisation

Organise by feature/domain rather than a large undifferentiated `components/` folder.

```text
apps/web/src/
├── app/
│   ├── router/
│   ├── providers/
│   ├── layouts/
│   └── guards/
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── projects/
│   ├── milestones/
│   ├── tasks/
│   ├── focus/
│   ├── activity/
│   ├── notifications/
│   ├── automations/
│   ├── integrations/
│   ├── insights/
│   └── settings/
├── shared/
│   ├── api/
│   ├── ui/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   └── utils/
├── styles/
└── main.tsx
```

Inside a feature, keep its `components/`, `hooks/`, `api/`, `schemas/`, `types/`, and page/route files close to the feature. Promote a component to `shared/ui` only when it is genuinely reused and domain-neutral. Avoid creating abstractions for one use.

## 6. State and API data strategy

- TanStack Query owns remote API data/cache and mutation lifecycle.
- React Context is reserved for stable cross-cutting state such as authenticated session, theme, and app configuration.
- Local component state owns dialogs, open menus, active form step, drag state, and transient inputs.
- URL search params own shareable filters, sorting, view mode, date ranges, and pagination cursor.
- Form state is owned by React Hook Form; Zod validates at the client and server boundaries.
- Do not duplicate API results in Zustand or a second Context store.
- Mutations invalidate/refetch the correct query keys or update cache with a clearly tested strategy.
- Display optimistic updates only for reversible low-risk actions; destructive/automation actions should wait for server confirmation.

## 7. Design direction

**Visual personality:** Premium developer command center — technical, confident, quiet, precise, and fast.

Keep the established dark-first DevFlow identity, refined for v2:

| Token | Value / intent |
|---|---|
| App background | `#0B0F14` |
| Primary surface | `#11161D` |
| Elevated surface | `#171D26` |
| Border | `#252D38` |
| Primary text | `#F3F4F6` |
| Secondary text | `#A7AFBA` |
| Muted text | `#707986` |
| Primary accent | `#3B82F6` |
| Secondary accent | restrained violet/cyan only for data categories, not every button |
| Success / warning / danger | semantic green / amber / red with text/icon, not color alone |

Use CSS custom properties for semantic tokens and Tailwind v4 `@theme` mappings. Do not scatter literal colours across components. A light theme is a later settings feature; first ship a coherent dark theme with correct contrast.

### Typography

- Use a clean UI sans-serif with a consistent system fallback.
- Small number of type scales: display/page title, section title, body, supporting text, caption.
- Use tabular numerals for timers, percentages, and metrics.
- Do not shrink text to solve layout overflow; reflow the layout instead.

### Layout and spacing

- Desktop shell: fixed/collapsible sidebar approximately 240–256px, compact top bar approximately 56–64px, content width up to 1440px.
- Main content should use `min-w-0`, intentional max-widths, and responsive padding.
- Cards use a restrained radius (10–14px), subtle border, and consistent internal spacing.
- Buttons and inputs share heights, states, and focus styles; comfortable touch targets on mobile.
- Density should feel like a useful desktop workspace, not oversized marketing cards.

### Signature visual details

- Use restrained radial colour glow behind selected hero/empty states, not behind every card.
- Add subtle dot/grid texture only where it improves depth without reducing text contrast.
- Use crisp borders, clear selected states, meaningful badges, and precise icon alignment.
- Use skeletons for content loading when layout is known; don't animate a fake dashboard while data is pending.
- No giant glassmorphism blur panels, neon outlines on every element, or constant pulsing gradients.

## 8. Motion design system

Use the current **Motion for React** package (`npm install motion`; imports from `motion/react`). It is the current continuation of the Framer Motion library. Do not mix package import conventions between `framer-motion` and `motion/react` in the same codebase.

### Motion principles

- Motion communicates hierarchy, cause/effect, and state changes.
- Prefer transforms and opacity; avoid animating layout-heavy properties unnecessarily.
- Important actions remain immediate and usable if animations are disabled.
- Follow `prefers-reduced-motion`; centralise reduced-motion behavior and allow a user preference.
- Do not use infinite animation on dashboard cards, metrics, and decorative background elements.

### Approved motion patterns

| Interaction | Behavior | Typical timing |
|---|---|---:|
| Route content entry | Fade in + translateY 6–10px | 160–220ms |
| List entry | Small stagger by row, capped to visible items | 25–40ms stagger |
| Card hover | TranslateY -2px and subtle border change | 140–180ms |
| Button press | Scale to 0.98 on press, restore on release | 100–140ms |
| Dialog | Fade backdrop; scale 0.98 → 1 and fade content | 160–220ms |
| Drawer/sidebar | TranslateX with opacity/backdrop | 180–240ms |
| Progress | Animate width after real data is received | 350–550ms |
| Toast | Fade/slide from edge; dismiss cleanly | 160–220ms |
| Kanban reorder | Use layout animation only for changed items | 180–260ms |
| Focus session state | Timer updates without pulsing the whole page | No attention-grabbing loop |

Use shared variants/tokens for page transitions, dialogs, menus, list rows, and toasts. Don't invent unique easing/duration values for every component. Keep route transitions compatible with browser navigation, focus management, and screen readers.

## 9. Responsive strategy

### Breakpoints (Tailwind defaults unless measured need requires a token)

- Mobile: below 640px.
- Tablet: 640–1023px.
- Desktop: 1024px and above.
- Wide desktop: 1280px and above.

### Required transformations

- Mobile uses an off-canvas navigation drawer with backdrop and close action; desktop uses a collapsible rail/sidebar.
- Header search becomes a compact search button or flexible input without squeezing profile/actions.
- Four-column metrics become 2 columns or a vertical stack depending on width.
- Data tables become stacked rows/cards or horizontally scrollable only when necessary; never silently clip essential data.
- Kanban supports horizontal scrolling and touch-friendly movement; provide status menu actions as a non-drag alternative.
- Dialogs fit the viewport and scroll internally; buttons stack on narrow screens.
- Long project/task names wrap safely; no horizontal body overflow at 320px.
- Focus mode has a dedicated mobile layout with readable timer controls.

## 10. Accessibility and interaction requirements

- Use semantic HTML and labels; icon-only actions require accessible names.
- All menus, command palette, dialogs, and filters are keyboard accessible.
- Dialogs trap focus, restore focus on close, and close with Escape when safe.
- Visible focus indicator for every interactive control.
- Contrast must meet WCAG AA for normal text and interactive states.
- Status must not be conveyed by colour alone.
- Use `aria-live` sparingly for save/error/timer state announcements.
- Charts require an adjacent summary/table or accessible description.
- Drag-and-drop always has a keyboard/touch-accessible alternative.
- Respect reduced motion and avoid flashing effects.

## 11. UI states and feedback

Every data-backed feature must implement:

- Initial loading / skeleton.
- Empty state with a relevant next action.
- Error state with retry where retry is safe.
- Stale/offline state when useful.
- Success feedback for mutations.
- Disabled/submitting state to prevent accidental duplicate requests.
- Confirmation for destructive actions and irreversible automation changes.

Forms must show field-level validation, server validation errors, pending state, and success/navigation feedback. Do not show success before the API confirms persistence.

## 12. Frontend quality gates

- TypeScript strict mode; no `any` for convenience.
- Shared API client handles credentials, CSRF header, request ID, timeout, and standard error normalization.
- No provider secret or private API token in `VITE_*` variables.
- No `dangerouslySetInnerHTML` for user or AI content.
- Components have one clear responsibility; avoid a giant page component containing data access, business rules, and all markup.
- Unit/component tests cover key interactions; Playwright covers critical journeys and responsive navigation.
- Visual verification at 320px, 375px, 768px, 1024px, 1440px and wide desktop.

## Related approved documents

- [PRD](PRD.md)
- [System Architecture](SYSTEM_ARCHITECTURE.md)
- [Backend Architecture](BACKEND_ARCHITECTURE.md)
- [Security](SECURITY.md)
- [Phased Development Plan](DEVELOPMENT_PLAN.md)
