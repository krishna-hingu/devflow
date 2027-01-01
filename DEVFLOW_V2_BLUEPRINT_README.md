# DevFlow v2 — Approved Product Blueprint

This folder contains **six final, approved planning documents**, persistent Antigravity workspace rules, and a copy-ready Antigravity start prompt.

## Canonical documents

1. `docs/PRD.md` — product vision, users, product loop, feature priorities, requirements, scope, and acceptance criteria.
2. `docs/SYSTEM_ARCHITECTURE.md` — system boundaries, runtime topology, modules, event flow, API conventions, deployment, and architecture decisions.
3. `docs/FRONTEND_ARCHITECTURE.md` — routes, screen responsibilities, component structure, server state, design direction, responsive behavior, accessibility, and Motion system.
4. `docs/BACKEND_ARCHITECTURE.md` — API modules, models, endpoints, queues, automation engine, GitHub integration, AI planner, testing, and operations.
5. `docs/SECURITY.md` — threat model, authentication, session handling, workspace isolation, validation, browser security, automations, GitHub, AI, and release gates.
6. `docs/DEVELOPMENT_PLAN.md` — phased implementation plan (Phase 0–10), exit gates, Antigravity operating procedure, and master execution prompt.

## Antigravity files

- `AGENTS.md` — persistent project-wide implementation rules.
- `ANTIGRAVITY_START_HERE.md` — copy-ready master prompt and first task.

## Repository strategy

- Repository: `https://github.com/krishna-hingu/devflow`
- `main` remains the original React practice project and must be preserved.
- `devflow-v2` is the dedicated rebuild branch.
- Copy `AGENTS.md`, `ANTIGRAVITY_START_HERE.md`, and the `docs/` folder into the root of the `devflow-v2` checkout before launching Antigravity.
- Antigravity starts with Phase 0 only, then stops at the exit gate. Each later phase is executed separately when explicitly requested.

All six documents are APPROVED baselines dated 2027-01-01. They are not drafts waiting for product approval. Implementation status must be reported honestly; the documents describe the target product, not features already shipped.
