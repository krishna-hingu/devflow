import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { parseEnv } from '../../config/env.js';
import { MemoryEmailAdapter } from '../../infrastructure/email/email.js';
import {
  ActionTokenModel,
  AuthAuditEventModel,
  SessionModel,
  UserModel,
  WorkspaceModel,
} from './models.js';
import { createMongoAuthRepositories } from './repositories.js';

function loadTestMongoUri(): string | undefined {
  if (!process.env['MONGODB_TEST_URI']) {
    const rootEnv = resolve(process.cwd(), '../../.env');
    if (existsSync(rootEnv)) {
      process.loadEnvFile(rootEnv);
    }
  }
  return process.env['MONGODB_TEST_URI'];
}

const TEST_URI = loadTestMongoUri();

function assertIsolatedTestDatabase(): void {
  const dbName = mongoose.connection.name;
  if (dbName !== 'devflow_test') {
    throw new Error(
      `SAFETY ABORT: Refusing to run destructive test cleanup against database "${dbName}". Expected "devflow_test".`,
    );
  }
}

function extractToken(url: string | undefined): string {
  expect(url).toBeTruthy();
  const token = new URL(url!).searchParams.get('token');
  expect(token).toBeTruthy();
  return token!;
}

async function getCsrf(agent: ReturnType<typeof request.agent>): Promise<string> {
  const res = await agent.get('/api/v1/auth/csrf');
  expect(res.status).toBe(200);
  return res.body.data.csrfToken as string;
}

describe.skipIf(!TEST_URI)('Phase 2 — MongoDB Atlas integration tests (devflow_test)', () => {
  const env = parseEnv({
    NODE_ENV: 'test',
    PORT: '4000',
    WEB_ORIGIN: 'http://localhost:5173',
    LOG_LEVEL: 'silent',
    MONGODB_URI: TEST_URI,
    CSRF_SECRET: randomBytes(32).toString('hex'),
    SESSION_SECRET: randomBytes(32).toString('hex'),
    COOKIE_SECURE: 'false',
    COOKIE_SAME_SITE: 'lax',
  });

  beforeAll(async () => {
    await mongoose.connect(TEST_URI!, { serverSelectionTimeoutMS: 10_000 });
    assertIsolatedTestDatabase();
    await Promise.all([
      UserModel.init(),
      WorkspaceModel.init(),
      SessionModel.init(),
      ActionTokenModel.init(),
      AuthAuditEventModel.init(),
    ]);
  }, 20_000);

  beforeEach(async () => {
    assertIsolatedTestDatabase();
    await Promise.all([
      UserModel.deleteMany({}),
      WorkspaceModel.deleteMany({}),
      SessionModel.deleteMany({}),
      ActionTokenModel.deleteMany({}),
      AuthAuditEventModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      assertIsolatedTestDatabase();
      await Promise.all([
        UserModel.deleteMany({}),
        WorkspaceModel.deleteMany({}),
        SessionModel.deleteMany({}),
        ActionTokenModel.deleteMany({}),
        AuthAuditEventModel.deleteMany({}),
      ]);
      await mongoose.disconnect();
    }
  });

  it('refuses destructive cleanup when connected DB is not devflow_test', () => {
    expect(mongoose.connection.name).toBe('devflow_test');
  });

  it('persists User, Workspace, Session across app restart, and enforces ActionToken single-use', async () => {
    const email = new MemoryEmailAdapter();
    const repos = createMongoAuthRepositories();
    const app1 = createApp({ env, authRepos: repos, emailAdapter: email });
    const agent1 = request.agent(app1);

    const csrf1 = await getCsrf(agent1);
    const regRes = await agent1
      .post('/api/v1/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf1)
      .send({
        name: 'Mongo User',
        email: 'mongo-user@example.com',
        password: 'StrongMongoPassword123!',
        timezone: 'Asia/Kolkata',
      });
    expect(regRes.status).toBe(201);
    const userId = regRes.body.data.user.id as string;
    const workspaceId = regRes.body.data.workspace.id as string;

    // Duplicate email rejected by DB check/unique index
    const dupRes = await agent1
      .post('/api/v1/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', regRes.body.data.csrfToken as string)
      .send({
        name: 'Dup User',
        email: 'MONGO-USER@example.com',
        password: 'StrongMongoPassword123!',
      });
    expect(dupRes.status).toBe(409);

    // Unique index enforced directly at MongoDB level
    await expect(
      UserModel.create({
        id: 'dup-id-check',
        emailNormalized: 'mongo-user@example.com',
        name: 'Direct Dup',
        passwordHash: 'hash',
        timezone: 'UTC',
      }),
    ).rejects.toThrow(/duplicate key|E11000/i);

    // Session persists across creating a brand-new Express app instance (simulating restart)
    const setCookies = regRes.headers['set-cookie'] as unknown as string[];
    const rawCookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');
    const app2 = createApp({ env, authRepos: createMongoAuthRepositories(), emailAdapter: email });
    const restartSession = await request(app2)
      .get('/api/v1/auth/session')
      .set('Cookie', rawCookieHeader);
    expect(restartSession.status).toBe(200);
    expect(restartSession.body.data.user.id).toBe(userId);
    expect(restartSession.body.data.workspace.id).toBe(workspaceId);

    // Verify email with persisted single-use ActionToken
    const verifyToken = extractToken(email.sent[0]?.actionUrl);
    const verifyOk = await agent1
      .post('/api/v1/auth/verify-email')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', regRes.body.data.csrfToken as string)
      .send({ token: verifyToken });
    expect(verifyOk.status).toBe(200);

    // Replay rejected
    const verifyReplay = await agent1
      .post('/api/v1/auth/verify-email')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', regRes.body.data.csrfToken as string)
      .send({ token: verifyToken });
    expect(verifyReplay.status).toBe(400);

    // Expired session is revoked and rejected
    await SessionModel.updateMany(
      { userId },
      { $set: { expiresAt: new Date(Date.now() - 10_000) } },
    );
    const expiredCheck = await request(app2)
      .get('/api/v1/workspace')
      .set('Cookie', rawCookieHeader);
    expect(expiredCheck.status).toBe(401);

    // Audit events persisted in MongoDB
    const auditCount = await AuthAuditEventModel.countDocuments({ userId });
    expect(auditCount).toBeGreaterThanOrEqual(2);
  });

  it('rejects expired verification token and completes full password recovery with SHA-256 token hashing', async () => {
    const email = new MemoryEmailAdapter();
    const app = createApp({ env, authRepos: createMongoAuthRepositories(), emailAdapter: email });
    const agent = request.agent(app);

    const csrf1 = await getCsrf(agent);
    const reg = await agent
      .post('/api/v1/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf1)
      .send({
        name: 'Recovery User',
        email: 'recovery@example.com',
        password: 'OldStrongPassword123!',
      });
    expect(reg.status).toBe(201);
    const userId = reg.body.data.user.id as string;
    const csrf2 = reg.body.data.csrfToken as string;

    // Verify raw verification token is NOT stored in MongoDB (only SHA-256 hash)
    const rawVerifyToken = extractToken(email.sent[0]?.actionUrl);
    expect(rawVerifyToken.length).toBeGreaterThanOrEqual(32);
    const storedVerifyDoc = await ActionTokenModel.findOne({ userId, type: 'verify_email' })
      .lean()
      .exec();
    expect(storedVerifyDoc).toBeTruthy();
    expect(storedVerifyDoc?.tokenHash).not.toBe(rawVerifyToken);
    expect(storedVerifyDoc?.tokenHash).toMatch(/^[a-f0-9]{64}$/);

    // Expire verification token directly in MongoDB and verify rejection
    await ActionTokenModel.updateOne(
      { userId, type: 'verify_email' },
      { $set: { expiresAt: new Date(Date.now() - 60_000) } },
    );
    const expiredVerify = await agent
      .post('/api/v1/auth/verify-email')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ token: rawVerifyToken });
    expect(expiredVerify.status).toBe(400);

    // Forgot password returns identical generic message for known & unknown emails
    const fpKnown = await agent
      .post('/api/v1/auth/forgot-password')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ email: 'recovery@example.com' });
    const fpUnknown = await agent
      .post('/api/v1/auth/forgot-password')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ email: 'does-not-exist@example.com' });
    expect(fpKnown.status).toBe(200);
    expect(fpUnknown.status).toBe(200);
    expect(fpKnown.body.data.message).toBe(fpUnknown.body.data.message);

    const firstResetUrl = email.sent.filter((m) => m.subject.includes('Reset')).at(-1)?.actionUrl;
    const expiredResetToken = extractToken(firstResetUrl);
    const storedResetDoc = await ActionTokenModel.findOne({
      userId,
      type: 'reset_password',
      usedAt: null,
    })
      .lean()
      .exec();
    expect(storedResetDoc).toBeTruthy();
    expect(storedResetDoc?.tokenHash).not.toBe(expiredResetToken);
    expect(storedResetDoc?.tokenHash).toMatch(/^[a-f0-9]{64}$/);

    // Expire reset token and verify rejection
    await ActionTokenModel.updateOne(
      { id: storedResetDoc!.id },
      { $set: { expiresAt: new Date(Date.now() - 60_000) } },
    );
    const expiredReset = await agent
      .post('/api/v1/auth/reset-password')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ token: expiredResetToken, newPassword: 'NewStrongPassword456!' });
    expect(expiredReset.status).toBe(400);

    // Issue a fresh valid reset token
    await agent
      .post('/api/v1/auth/forgot-password')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ email: 'recovery@example.com' });
    const validResetUrl = email.sent.filter((m) => m.subject.includes('Reset')).at(-1)?.actionUrl;
    const validResetToken = extractToken(validResetUrl);
    expect(validResetToken).not.toBe(expiredResetToken);

    const resetOk = await agent
      .post('/api/v1/auth/reset-password')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ token: validResetToken, newPassword: 'NewStrongPassword456!' });
    expect(resetOk.status).toBe(200);

    // Replayed reset token rejected
    const resetReplay = await agent
      .post('/api/v1/auth/reset-password')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ token: validResetToken, newPassword: 'ThirdStrongPassword789!' });
    expect(resetReplay.status).toBe(400);

    // Existing session revoked after password reset
    const revokedCheck = await agent.get('/api/v1/workspace');
    expect(revokedCheck.status).toBe(401);

    // Old password fails; new password succeeds
    const oldLogin = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ email: 'recovery@example.com', password: 'OldStrongPassword123!' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await agent
      .post('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrf2)
      .send({ email: 'recovery@example.com', password: 'NewStrongPassword456!' });
    expect(newLogin.status).toBe(200);
  });

  it('enforces strict MongoDB workspace isolation between two users', async () => {
    const email = new MemoryEmailAdapter();
    const app = createApp({ env, authRepos: createMongoAuthRepositories(), emailAdapter: email });
    const agentA = request.agent(app);
    const agentB = request.agent(app);

    const csrfA = await getCsrf(agentA);
    const regA = await agentA
      .post('/api/v1/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrfA)
      .send({ name: 'Atlas A', email: 'atlas-a@example.com', password: 'StrongAtlasUserA123!' });
    const wsA = regA.body.data.workspace.id as string;
    const tokenA = regA.body.data.csrfToken as string;

    const csrfB = await getCsrf(agentB);
    const regB = await agentB
      .post('/api/v1/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrfB)
      .send({ name: 'Atlas B', email: 'atlas-b@example.com', password: 'StrongAtlasUserB123!' });
    const wsB = regB.body.data.workspace.id as string;

    // A tries to mutate B by passing workspaceId in body
    const patchA = await agentA
      .patch('/api/v1/workspace')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', tokenA)
      .send({
        workspaceId: wsB,
        name: 'A Own Workspace',
        timezone: 'UTC',
        completeOnboarding: true,
      });
    expect(patchA.status).toBe(200);
    expect(patchA.body.data.id).toBe(wsA);

    const dbWsB = await WorkspaceModel.findOne({ id: wsB }).lean().exec();
    expect(dbWsB?.name).not.toBe('A Own Workspace');
    expect(dbWsB?.onboardedAt).toBeNull();
  });
});
