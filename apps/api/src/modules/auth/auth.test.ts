import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { parseEnv } from '../../config/env.js';
import { MemoryEmailAdapter } from '../../infrastructure/email/email.js';
import { createMemoryAuthRepositories } from './repositories.js';

function createTestHarness(overrides: Record<string, string> = {}) {
  const env = parseEnv({
    NODE_ENV: 'test',
    PORT: '4000',
    WEB_ORIGIN: 'http://localhost:5173',
    LOG_LEVEL: 'silent',
    CSRF_SECRET: 'test-csrf-secret-with-at-least-32-chars-012345',
    SESSION_SECRET: 'test-session-secret-with-at-least-32-chars-98765',
    COOKIE_SECURE: 'false',
    COOKIE_SAME_SITE: 'lax',
    ...overrides,
  });
  const repos = createMemoryAuthRepositories();
  const email = new MemoryEmailAdapter();
  const app = createApp({
    env,
    authRepos: repos,
    emailAdapter: email,
    healthDeps: {
      getMongoStatus: () => 'up',
      getRedisStatus: async () => 'up',
    },
  });
  return { app, repos, email, env };
}

async function getCsrf(agent: ReturnType<typeof request.agent>): Promise<string> {
  const res = await agent.get('/api/v1/auth/csrf');
  expect(res.status).toBe(200);
  return res.body.data.csrfToken as string;
}

function extractTokenFromUrl(url: string | undefined): string {
  expect(url).toBeTruthy();
  const parsed = new URL(url!);
  const token = parsed.searchParams.get('token');
  expect(token).toBeTruthy();
  return token!;
}

describe('Phase 2 — Auth, Session Security & Workspace Isolation', () => {
  it('completes register → verify → sign in → refresh → sign out with secure cookie flags', async () => {
    const { app, email } = createTestHarness();
    const agent = request.agent(app);

    const csrf1 = await getCsrf(agent);
    const regRes = await agent
      .post('/api/v1/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf1)
      .send({
        name: 'Alice Builder',
        email: 'Alice@Example.com',
        password: 'CorrectHorseBatteryStaple99!',
        timezone: 'UTC',
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.email).toBe('alice@example.com');
    expect(regRes.body.data.user.emailVerified).toBe(false);
    expect(regRes.body.data.user.passwordHash).toBeUndefined();
    expect(regRes.body.data.workspace.onboardedAt).toBeNull();

    const setCookies = regRes.headers['set-cookie'] as unknown as string[];
    const sessionCookie = setCookies.find((c) => c.startsWith('devflow_session='));
    expect(sessionCookie).toBeTruthy();
    expect(sessionCookie).toContain('HttpOnly');
    expect(sessionCookie).toContain('SameSite=Lax');
    expect(sessionCookie).toContain('Path=/');

    // Verify email using single-use token from dev email sink
    const verifyToken = extractTokenFromUrl(email.sent[0]?.actionUrl);
    const csrf2 = regRes.body.data.csrfToken as string;
    const verifyRes = await agent
      .post('/api/v1/auth/verify-email')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ token: verifyToken });
    expect(verifyRes.status).toBe(200);

    // Reusing verification token must fail
    const replayVerify = await agent
      .post('/api/v1/auth/verify-email')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ token: verifyToken });
    expect(replayVerify.status).toBe(400);

    // Sign out revokes session
    const logoutRes = await agent
      .post('/api/v1/auth/logout')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2);
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/v1/auth/session');
    expect(afterLogout.body.data.user).toBeNull();

    // Sign in again and confirm emailVerified persists
    const csrf3 = afterLogout.body.data.csrfToken as string;
    const loginRes = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf3)
      .send({ email: 'alice@example.com', password: 'CorrectHorseBatteryStaple99!' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.emailVerified).toBe(true);

    // Session refresh works
    const sessionRes = await agent.get('/api/v1/auth/session');
    expect(sessionRes.status).toBe(200);
    expect(sessionRes.body.data.user.id).toBe(regRes.body.data.user.id);
  });

  it('rejects missing/invalid CSRF token and disallowed Origin', async () => {
    const { app } = createTestHarness();
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const missingCsrf = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .send({ email: 'nobody@example.com', password: 'SomePassword1234!' });
    expect(missingCsrf.status).toBe(403);

    const wrongCsrf = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', 'totally-wrong-token')
      .send({ email: 'nobody@example.com', password: 'SomePassword1234!' });
    expect(wrongCsrf.status).toBe(403);

    const badOrigin = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil.example.com')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'nobody@example.com', password: 'SomePassword1234!' });
    expect(badOrigin.status).toBe(403);
  });

  it('prevents account enumeration on login and forgot-password and enforces single-use reset', async () => {
    const { app, email } = createTestHarness();
    const agent = request.agent(app);
    let csrf = await getCsrf(agent);

    const reg = await agent
      .post('/api/v1/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({
        name: 'Bob Dev',
        email: 'bob@example.com',
        password: 'InitialStrongPassword1!',
      });
    csrf = reg.body.data.csrfToken as string;

    const badLoginKnown = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'bob@example.com', password: 'WrongPassword1234!' });
    const badLoginUnknown = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'unknown@example.com', password: 'WrongPassword1234!' });
    expect(badLoginKnown.status).toBe(401);
    expect(badLoginUnknown.status).toBe(401);
    expect(badLoginKnown.body.error.message).toBe(badLoginUnknown.body.error.message);

    // Forgot password returns identical message for existing and non-existing email
    const fpKnown = await agent
      .post('/api/v1/auth/forgot-password')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'bob@example.com' });
    const fpUnknown = await agent
      .post('/api/v1/auth/forgot-password')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'missing@example.com' });
    expect(fpKnown.status).toBe(200);
    expect(fpUnknown.status).toBe(200);
    expect(fpKnown.body.data.message).toBe(fpUnknown.body.data.message);

    const resetMsg = email.sent.find((m) => m.subject.includes('Reset'));
    const resetToken = extractTokenFromUrl(resetMsg?.actionUrl);

    const resetOk = await agent
      .post('/api/v1/auth/reset-password')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({ token: resetToken, newPassword: 'UpdatedStrongPassword2!' });
    expect(resetOk.status).toBe(200);

    // Reusing reset token must fail
    const resetReplay = await agent
      .post('/api/v1/auth/reset-password')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({ token: resetToken, newPassword: 'AnotherStrongPassword3!' });
    expect(resetReplay.status).toBe(400);

    // Old session must be revoked after password reset
    const protectedCheck = await agent.get('/api/v1/workspace');
    expect(protectedCheck.status).toBe(401);
  });

  it('enforces workspace isolation between User A and User B', async () => {
    const { app } = createTestHarness();
    const agentA = request.agent(app);
    const agentB = request.agent(app);

    const csrfA = await getCsrf(agentA);
    const regA = await agentA
      .post('/api/v1/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrfA)
      .send({ name: 'User A', email: 'a@example.com', password: 'StrongPasswordUserA1!' });
    const tokenA = regA.body.data.csrfToken as string;
    const wsA = regA.body.data.workspace.id as string;

    const csrfB = await getCsrf(agentB);
    const regB = await agentB
      .post('/api/v1/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrfB)
      .send({ name: 'User B', email: 'b@example.com', password: 'StrongPasswordUserB1!' });
    const tokenB = regB.body.data.csrfToken as string;
    const wsB = regB.body.data.workspace.id as string;

    // User A attempts to tamper with workspaceId in PATCH body
    const tamper = await agentA
      .patch('/api/v1/workspace')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', tokenA)
      .send({ workspaceId: wsB, name: 'Hijacked Name', timezone: 'UTC', completeOnboarding: true });
    expect(tamper.status).toBe(200);
    expect(tamper.body.data.id).toBe(wsA);
    expect(tamper.body.data.onboardedAt).toBeTruthy();

    // User B's workspace must remain completely untouched
    const checkB = await agentB.get('/api/v1/workspace');
    expect(checkB.status).toBe(200);
    expect(checkB.body.data.id).toBe(wsB);
    expect(checkB.body.data.name).not.toBe('Hijacked Name');

    // User A cannot revoke User B's session
    const sessionsB = await agentB.get('/api/v1/account/sessions');
    const sessionBId = sessionsB.body.data.sessions[0].id as string;
    const crossRevoke = await agentA
      .delete(`/api/v1/account/sessions/${sessionBId}`)
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', tokenA);
    expect(crossRevoke.status).toBe(404);

    // User B is still signed in
    const stillB = await agentB.get('/api/v1/auth/session');
    expect(stillB.body.data.user.email).toBe('b@example.com');
    void tokenB;
  });

  it('enforces auth rate limiting', async () => {
    const { app } = createTestHarness({ AUTH_RATE_LIMIT_MAX: '2' });
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const first = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'rate@example.com', password: 'WrongPassword1234!' });
    const second = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'rate@example.com', password: 'WrongPassword1234!' });
    const third = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'rate@example.com', password: 'WrongPassword1234!' });

    expect(first.status).toBe(401);
    expect(second.status).toBe(401);
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe('RATE_LIMITED');
  });

  it('returns 503 for auth endpoints when database repository is not configured', async () => {
    const env = parseEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      CSRF_SECRET: 'test-csrf-secret-with-at-least-32-chars-012345',
    });
    const app = createApp({ env, authRepos: null });
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const res = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf)
      .send({ email: 'user@example.com', password: 'SomePassword1234!' });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
  });
});
