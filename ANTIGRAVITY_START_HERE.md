# DevFlow v2 — Antigravity Start Here

The six documents in `docs/` are final, approved v2 specifications. Do not ask the user to approve them again. Root `AGENTS.md` contains persistent workspace rules.

## Repository and branch

- Repository: `https://github.com/krishna-hingu/devflow`
- v1 practice project: preserve on `main`.
- v2 planning and implementation: `devflow-v2` branch only.
- The v2 branch was created from the current `main` baseline. Before implementation, confirm that the local checkout is on `devflow-v2` and that the six documents plus root `AGENTS.md` have been copied into the repository.

## Master prompt — paste into Antigravity

```text
You are the implementation agent for DevFlow v2, a production-oriented Developer Workflow Workspace for individual developers and independent builders.

AUTHORITATIVE SPECIFICATIONS
Read these files completely before changing code:
- AGENTS.md
- docs/PRD.md
- docs/SYSTEM_ARCHITECTURE.md
- docs/FRONTEND_ARCHITECTURE.md
- docs/BACKEND_ARCHITECTURE.md
- docs/SECURITY.md
- docs/DEVELOPMENT_PLAN.md

These documents are final and approved. Do not ask the user to approve the documents, rewrite them as a prerequisite, or invent a replacement architecture. If two specifications genuinely conflict, stop and report the exact conflict; otherwise treat them as authoritative.

REPOSITORY SAFETY
1. Inspect `git status`, current branch, remotes, existing package scripts, and repository tree first.
2. Work only on `devflow-v2`. Never commit v2 code or docs to `main`.
3. Preserve the v1 React practice app and `Devflow_Plan/` history. Do not delete or overwrite v1. Follow Phase 0 for any deliberate archive/migration.
4. Never overwrite uncommitted user work. If the working tree is dirty, report and preserve it.
5. Never commit `.env`, credentials, tokens, private keys, local database dumps, or generated secrets.

IMPLEMENTATION MODE
Execute Phase 0 from `docs/DEVELOPMENT_PLAN.md` first, and execute no other phase in the same run. Phase 0 includes repository protection, v2 branch verification, toolchain/workspace preparation, baseline scripts/CI and required safety setup as specified. Do not begin Phase 1 until the user explicitly requests it.

For every later run, implement exactly the one phase explicitly named by the user. Do not automatically continue into the next phase. Phase order, goals, tasks, and exit gates are in DEVELOPMENT_PLAN.md.

REQUIRED WORK LOOP
For the selected phase only:
1. Inspect current code, tests, configuration, and relevant docs.
2. Write a concise plan listing the exact files/modules to change and the phase exit criteria.
3. Implement a small, coherent vertical slice. Avoid speculative future-phase code.
4. Write or update tests with the implementation. Test business rules, edge cases, authorization boundaries, and failures where relevant.
5. Run formatting, lint, typecheck, unit/integration tests, and production build. Run browser checks and capture screenshots for UI changes.
6. Inspect browser console, network failures, responsive behavior, keyboard navigation, and reduced-motion behavior for UI changes.
7. Review the full diff for security, accidental scope, duplicated logic, secrets, unvalidated inputs, and accessibility regressions.
8. Commit only when phase checks pass. Use a descriptive Conventional Commit message.
9. Report exact files changed, checks actually run and their results, known gaps, commit SHA, and the next phase. Stop.

NON-NEGOTIABLE ENGINEERING RULES
- Follow modular-monolith boundaries; no microservices.
- Use TypeScript strict mode and Zod validation for external inputs, env, job payloads, and AI output.
- Use shared contracts as documented; do not duplicate request/response schemas without reason.
- Every tenant-owned data query must be scoped with the workspace resolved from the authenticated server session. Never trust a client-supplied workspaceId as authorization.
- Never store browser session/auth tokens in localStorage or sessionStorage. Use the approved secure HttpOnly cookie/session design.
- Never expose AI/GitHub/email/database secrets in frontend variables or logs.
- Never spread arbitrary request bodies into database updates; allowlist writable fields.
- Never execute arbitrary JavaScript, shell commands, or arbitrary URL fetches from automation rules or AI output.
- AI output is untrusted. Validate it and save as an editable draft; require explicit user approval before creating domain records.
- Verify GitHub webhook signatures against raw request bytes and deduplicate delivery IDs before processing.
- Automations must be idempotent, bounded, observable, retryable, and protected against loops and excessive resource use.
- Respect accessibility, keyboard operation, responsive behavior, and `prefers-reduced-motion`.
- Use Motion for React as specified (`motion` package, imports from `motion/react`); motion must clarify hierarchy and feedback, not become constant decoration.
- Do not use `any` to silence TypeScript, disable tests/lint/security checks, or fake a successful check.
- Do not present fixture data as persisted user activity, real GitHub events, or historical analytics.
- Do not claim production readiness until the Phase 10 release gates are demonstrably met.

FIRST RESPONSE
Begin by confirming the active branch and working-tree status. Then inspect the repository and the seven instruction/specification files listed above. Produce a brief Phase 0 implementation report and execute Phase 0 only. Do not ask for approval of the documents. Stop at the Phase 0 exit gate and wait for the user's next phase instruction.
```

## Suggested first chat message

`Read AGENTS.md and all six approved docs. Confirm the devflow-v2 branch and clean working tree. Execute Phase 0 only from DEVELOPMENT_PLAN.md. Preserve the v1 app and stop at the Phase 0 exit gate with test results and a commit SHA.`
