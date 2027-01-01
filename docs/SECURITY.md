# DevFlow — Security Requirements & Threat Model

> **Status:** APPROVED — Security baseline v2.0  
> **Date:** 2027-01-01  
> **Applies to:** Browser app, API, workers, MongoDB, Redis, AI provider, GitHub App, and email provider

Security is a design constraint, not a final polish phase. This document is a minimum baseline, not a certification or guarantee that an implementation is secure. The API should be reviewed against the OWASP API Security Top 10 and the application should undergo a release security review.

---

## 1. Security objectives

- Protect user accounts, workspace data, integration credentials, AI usage, and automation execution.
- Prevent cross-workspace data access and mass assignment.
- Protect cookie-based sessions, browser requests, webhooks, queues, and external integrations.
- Limit abuse, resource exhaustion, duplicate actions, and runaway automations.
- Make security behavior testable and observable without logging secrets.
- Default to least privilege and safe failure.

## 2. Assets to protect

1. Password hashes, session tokens, password-reset and email-verification tokens.
2. User profile and workspace metadata.
3. Projects, milestones, tasks, focus history, activity, notifications, and insights.
4. GitHub App installation identity/credentials and repository metadata.
5. AI provider API keys, prompts, generated drafts, and usage/cost information.
6. Automation definitions, queued jobs, execution logs, and action permissions.
7. MongoDB/Redis credentials, deployment secrets, backups, and logs.

## 3. Trust boundaries and threat actors

- Anonymous Internet user vs authenticated user.
- One workspace vs another workspace.
- Browser-supplied IDs/fields vs server-resolved ownership.
- User-generated text vs system instructions / executable configuration.
- GitHub webhook sender vs verified GitHub App delivery.
- AI provider output vs validated application data.
- API process vs background worker/queue messages.
- Developer/local environment vs production environment.

Threats include account takeover, object-level authorization failures, injection, XSS/CSRF, brute force, scraping/resource exhaustion, webhook spoof/replay, automation loops, SSRF, prompt injection, dependency compromise, and leaked environment secrets.

## 4. Authentication and sessions

### Passwords

- Store only Argon2id hashes using a unique salt per password and parameters meeting current OWASP guidance; calibrate cost for deployment hardware and re-evaluate over time.
- Never log or return passwords, hashes, reset tokens, or verification tokens.
- Enforce sane password length limits and a breached/common password policy when a suitable source is available; do not invent brittle complexity rules.
- Login/reset/verification endpoints are rate-limited and use generic responses where account enumeration is a risk.

### Session design

- Use opaque, cryptographically random session tokens; store only a secure hash in the Session record.
- Browser session cookie: `HttpOnly`, `Secure` in production, explicit `SameSite=Lax` or stricter when compatible, `Path=/`, host-only scope. Prefer a `__Host-` prefix when deployment topology supports it.
- Never store session IDs, JWTs, refresh tokens, or credentials in localStorage/sessionStorage.
- Rotate session on login, password change, privilege/security change, and sensitive reauthentication.
- Revoke on logout, password reset, account disable, and user-requested session revocation.
- Apply absolute and idle expiry. Check expiry/revocation server-side.
- Use CSRF tokens for state-changing cookie-authenticated requests; SameSite is defense-in-depth, not the only CSRF control.
- Check `Origin` (and safe `Referer` fallback where appropriate) against an exact allowlist for state-changing browser requests.

### Account recovery

- Verification/reset tokens are random, hashed at rest, single-use, short-lived, and invalidated after use.
- Do not reveal whether an email exists in forgot-password responses.
- Invalidate/revoke sessions after password reset and notify the account owner.

## 5. Authorization and workspace isolation

This is a non-negotiable requirement.

- Resolve `userId` and `workspaceId` from the authenticated server-side session, never from an untrusted request body as the authority.
- Every query/mutation for a tenant-owned record must include `workspaceId` in the persistence filter.
- Verify parent-child ownership: task and milestone must belong to the requested project and same workspace.
- Every ID-based endpoint checks object-level access (BOLA/IDOR prevention).
- Allowlist mutable fields; never spread request bodies directly into Mongoose updates.
- Do not accept raw MongoDB operators, object filters, field paths, or sort expressions from clients.
- Return DTOs that omit internal hashes, tokens, provider credentials, and internal moderation/diagnostic properties.
- Background jobs carry trusted workspace/entity references but still re-check entity state and workspace ownership at execution time.
- Integration events are mapped through installation/repository ownership before any workspace mutation.

Required tests: user A cannot list, read, search, update, delete, export, or trigger automations against user B's data by changing an identifier, query, nested identifier, webhook repository reference, or job payload.

## 6. Input validation and injection defense

- Zod-validate route params, query, body, headers where relevant, environment variables, webhook payloads after verification, worker payloads, and AI outputs.
- Limit string lengths, array counts, pagination page sizes, nested object depth, file sizes (if uploads are added), and request body bytes.
- Use parameterised/structured Mongoose operations; never concatenate user data into query operators or aggregation stages.
- Sanitize user-controlled Markdown/HTML before any rich rendering; prefer plain text. Never use `dangerouslySetInnerHTML` for user or AI content.
- Escape text by default in React.
- Restrict uploaded files if introduced: allowlisted types, content sniffing, size limits, private storage, malware scanning as appropriate, and non-executable storage.
- Prevent SSRF: do not provide arbitrary URL-fetch automation actions; outbound provider hosts are allowlisted and redirects are validated/disabled where appropriate.

## 7. Browser and HTTP security

- HTTPS only in production; redirect HTTP to HTTPS at the edge.
- Helmet security headers; strict Content Security Policy appropriate for the deployed asset/provider origins; `frame-ancestors 'none'` unless an explicit embed requirement exists.
- HSTS only after HTTPS is configured correctly across the intended hostnames.
- Exact CORS origin allowlist, credentials only where required; never combine wildcard origin with credentials.
- Secure cookies and explicit cookie attributes.
- CSRF token on state-changing cookie-authenticated endpoints and origin verification.
- Avoid unsafe inline scripts; use CSP nonces/hashes if inline scripts become necessary.
- Use secure cache-control on private authenticated responses where appropriate.
- Do not expose debug stacks, environment data, internal database IDs, or provider messages to clients.

## 8. Rate limits and abuse controls

Different limits for different workload classes:

- Global API request limits and per-IP / per-session controls.
- Login, registration, verification, and password-reset limits.
- Search and large list pagination limits.
- AI generation per-user/workspace quotas, concurrency limits, max input/output size, timeout, and provider budget cap.
- Automation rule create/update/test/retry and run-volume limits.
- Focus-session operations should reject impossible/duplicate transitions.
- GitHub webhook ingress must have body-size limits and duplicate delivery handling; do not apply ordinary user auth to GitHub's signed webhook endpoint.
- Email send rate and duplicate suppression.

Use server-side limits even if the UI disables buttons or caps inputs.

## 9. Automation engine security

- Automation conditions/actions are a finite typed allowlist.
- Never execute `eval`, `Function`, shell commands, SQL/Mongo text, arbitrary scripts, user-supplied JavaScript, or arbitrary outbound URLs.
- No destructive delete actions in the first automation release.
- Validate rule shape on save and again at execution.
- Re-check workspace/entity ownership and current state when a queued job executes.
- Enforce concurrency, per-workspace quotas, max action count, max chain depth, job timeout, retry caps, and idempotency.
- Use `originAutomationRunId`/correlation data to prevent trigger loops.
- Test/preview mode cannot mutate actual entities, send email, or trigger external provider effects.
- Automation run logs are redacted and safe for display.
- Manual retry is permission-checked and limited to eligible states.

## 10. GitHub integration security

- Use a GitHub App with least-privilege repository permissions; do not ask for source contents access unless a specific later feature requires it.
- Store private keys and installation tokens only server-side, encrypted at rest where persisted, with rotation/revocation procedures.
- Verify `X-Hub-Signature-256` over the exact raw request bytes using HMAC-SHA256 and constant-time comparison before processing.
- Deduplicate GitHub delivery IDs; replayed events must not repeat actions.
- Enforce payload-size limits and validate event type/action/schema.
- Map repository/installation IDs to a connected workspace; do not trust workspace IDs supplied in webhook payloads.
- Do not render raw Markdown/HTML from PR titles/descriptions without escaping/sanitization.
- Disconnect revokes/clears credentials and stops future processing.

## 11. AI security and privacy

- AI provider keys exist only in server environment/secret storage.
- Model output is untrusted; parse against strict schemas and enforce domain limits.
- AI planner creates a draft only; explicit user approval is required to persist project/milestone/task records.
- User project descriptions, task text, imported GitHub metadata, and external content are data, not trusted instructions. They must never grant the model tool permissions or override system constraints.
- No tool that executes shell commands, writes arbitrary files, or performs unrestricted network requests is exposed to the planner.
- Apply per-workspace quotas, request/time/token limits, provider timeout, cost tracking, and abuse controls.
- Minimise prompt data; do not include credentials, private integration tokens, or unrelated user records.
- Log provider/model, timing, token/cost metadata, schema validation outcome, and safe error code—not secrets or raw sensitive prompt content by default.
- Provide a provider adapter and clear failure states; AI unavailability must not block core project/task workflows.

## 12. Secrets, configuration, and supply chain

- Parse and validate environment configuration at process startup; fail closed if required secrets are missing/invalid.
- Commit `.env.example` with placeholders only; `.env`, private keys, tokens, and database dumps are gitignored.
- Frontend `VITE_*` variables are public; never put secrets there.
- Use a deployment secret manager; rotate credentials after suspected exposure.
- Pin dependencies through lockfile; review direct/transitive dependencies and use automated vulnerability scanning.
- GitHub Actions use least-privilege tokens and pinned actions where practical; never print secrets.
- Avoid unreviewed packages and install scripts suggested by an AI agent.

## 13. Logging, monitoring, and privacy

- Structured logs include requestId/correlationId and event identifiers.
- Redact Authorization, Cookie, Set-Cookie, passwords, reset tokens, webhook secrets, AI keys, GitHub tokens, and sensitive request bodies.
- Separate operational logs from user-facing ActivityEvent records.
- Retain only data required for product function, support, and security; define retention/cleanup for sessions, AI drafts, old automation runs, and integration metadata.
- Provide account data export and account deletion before claiming full production readiness.
- Avoid storing precise location, sensitive personal data, or private repository contents unless a later feature explicitly requires and documents it.

## 14. Threat-driven test checklist

- Authentication: brute force, enumeration response, session rotation, expiry, revocation, reset-token replay.
- CSRF: missing/invalid token, disallowed Origin, cookie attributes.
- Authorization: cross-workspace IDOR/BOLA across all entity endpoints, nested resources, search, exports, notifications, and jobs.
- Property-level access: mass assignment of `workspaceId`, `ownerUserId`, role/status/system fields, provider tokens, `createdAt`.
- Injection: `$` operators, prototype pollution-shaped payloads, oversized arrays/strings, malformed dates, untrusted HTML/Markdown.
- Resource exhaustion: huge list limits, high-volume search, AI/automation request burst, webhook body flood.
- Webhook: invalid signature, missing signature, altered body, duplicate delivery, unknown installation, disconnected repository.
- Automation: infinite loop, duplicate outbox event, retry duplication, expired entity, invalid rule version, forbidden action.
- AI: oversized prompt, invalid JSON, schema violations, prompt injection text, provider timeout, quota exhaustion, unapproved draft persistence.
- Operations: secret leakage in logs, error stack leakage, backup restore, graceful worker shutdown.

## 15. Release security gates

- No known critical/high vulnerabilities unresolved.
- All cross-workspace authorization tests pass.
- Auth/session/CSRF/webhook/automation test suites pass.
- Secrets scanning and dependency audit run in CI.
- Production HTTPS, cookie flags, CORS, CSP, rate limits, and secret manager are verified.
- Backup and restore runbook is exercised.
- Incident contact and credential rotation process documented.
- An independent manual security review is recommended before real users or sensitive data are onboarded.

## References

- [OWASP API Security Top 10 (2023)](https://owasp.org/www-project-api-security/)
- [OWASP API1 — Broken Object Level Authorization](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)

## Related approved documents

- [PRD](PRD.md)
- [System Architecture](SYSTEM_ARCHITECTURE.md)
- [Frontend Architecture & Design](FRONTEND_ARCHITECTURE.md)
- [Backend Architecture](BACKEND_ARCHITECTURE.md)
- [Phased Development Plan](DEVELOPMENT_PLAN.md)
