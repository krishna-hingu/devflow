# DevFlow v2 — Antigravity Workspace Rules

The six documents in `docs/` are the approved source of truth. Read them before implementation. `Devflow_Plan/` and the existing `src/` prototype are v1 learning history; preserve them and do not let their old frontend-only scope override v2 requirements.

## Non-negotiable rules

- Work only on the `devflow-v2` branch. Do not commit v2 work to `main`.
- Execute only the phase explicitly requested by the user. Do not autonomously continue to the next phase.
- Inspect Git status before editing. Never overwrite uncommitted user changes.
- Build a modular monolith: `apps/web`, `apps/api`, `packages/contracts`; no premature microservices.
- Use TypeScript strict mode, Zod validation, shared contracts, and the approved stack in `docs/`.
- All tenant-owned database operations must include server-derived `workspaceId`; never trust workspace IDs from request bodies.
- Never store browser auth tokens in localStorage/sessionStorage. Never expose API/provider secrets to Vite client variables.
- Never execute arbitrary JavaScript, shell commands, or arbitrary URLs from automation or AI output.
- AI output is untrusted and may only create editable drafts; require explicit user approval before persistence.
- Verify GitHub webhook signatures over raw request bytes before processing and deduplicate delivery IDs.
- Respect reduced motion, keyboard access, mobile layouts, and all loading/empty/error/success states.
- Use Motion for React (`motion` package, imports from `motion/react`); don't mix with the legacy `framer-motion` package convention.
- Do not add a dependency without explaining its purpose. Pin it in the lockfile.
- Do not use `any` to bypass TypeScript errors. Do not disable lint/typecheck/tests to get a green result.
- Never claim build, tests, Lighthouse, security, or browser verification passed unless actually run and inspected.
- Do not add fake testimonials, fake analytics history, fake GitHub events, or mock data presented as persisted user data.
- Use small changes, tests, focused commits, and Conventional Commit messages.

## Required phase workflow

Inspect → plan → implement one vertical slice → test → build/typecheck/lint → browser verify when UI changes → review diff/security → commit → report → stop.

At the end of every phase, state what passed, what failed, what remains, the commit SHA, and the next phase. Wait for an explicit user instruction before proceeding.

## Source of truth

1. `docs/PRD.md`
2. `docs/SYSTEM_ARCHITECTURE.md`
3. `docs/FRONTEND_ARCHITECTURE.md`
4. `docs/BACKEND_ARCHITECTURE.md`
5. `docs/SECURITY.md`
6. `docs/DEVELOPMENT_PLAN.md`

If code and documents conflict, stop and report the conflict. Do not silently invent a new architecture. Update documents only through a recorded architecture decision and keep all affected docs consistent.
