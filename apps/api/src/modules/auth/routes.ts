import { randomUUID } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import {
  ChangePasswordRequestSchema,
  ForgotPasswordRequestSchema,
  LoginRequestSchema,
  RegisterRequestSchema,
  ResetPasswordRequestSchema,
  UpdatePreferencesRequestSchema,
  UpdateProfileRequestSchema,
  UpdateWorkspaceRequestSchema,
  VerifyEmailRequestSchema,
  type ApiErrorResponse,
  type AuthMessageResponse,
  type CsrfResponse,
  type SessionResponse,
  type SessionsListResponse,
} from '@devflow/contracts';
import type { z } from 'zod';
import type { AppEnv } from '../../config/env.js';
import type { EmailAdapter } from '../../infrastructure/email/email.js';
import {
  clearSessionCookie,
  requireAuth,
  setSessionCookie,
  type SessionResolverConfig,
} from '../../middleware/auth.js';
import { getOrIssueCsrfToken, issueCsrfCookie, type CsrfConfig } from '../../middleware/csrf.js';
import { AppError } from '../../middleware/errorHandler.js';
import {
  createWorkspaceSlug,
  extractIpPrefix,
  generateOpaqueToken,
  getDummyPasswordHash,
  hashPassword,
  hashToken,
  isCommonPassword,
  normalizeEmail,
  summarizeUserAgent,
  verifyPassword,
} from './crypto.js';
import type { AuthRepositories } from './repositories.js';
import { DEFAULT_USER_PREFERENCES, toSessionInfoDto, toUserDto, toWorkspaceDto } from './types.js';

const VERIFY_TOKEN_TTL_MS = 24 * 3_600_000;
const RESET_TOKEN_TTL_MS = 30 * 60_000;

function parseBody<TSchema extends z.ZodTypeAny>(schema: TSchema, body: unknown): z.infer<TSchema> {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Please check the submitted fields.',
      result.error.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        issue: issue.message,
      })),
    );
  }
  return result.data;
}

function getClientMeta(req: Request) {
  return {
    ipPrefix: extractIpPrefix(req.ip ?? req.socket.remoteAddress),
    userAgentSummary: summarizeUserAgent(req.header('user-agent')),
  };
}

function requireRepos(repos: AuthRepositories | null): AuthRepositories {
  if (!repos) {
    throw new AppError(
      503,
      'SERVICE_UNAVAILABLE',
      'Authentication database is not configured. Set MONGODB_URI to enable accounts.',
    );
  }
  return repos;
}

export interface AuthRouterOptions {
  env: AppEnv;
  repos: AuthRepositories | null;
  email: EmailAdapter;
  csrfConfig: CsrfConfig;
  sessionConfig: SessionResolverConfig;
}

export function createAuthRouters(options: AuthRouterOptions) {
  const { env, repos, email, csrfConfig, sessionConfig } = options;

  const authRateLimiter = rateLimit({
    windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
    max: env.AUTH_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req: Request, res: Response) => {
      const body: ApiErrorResponse = {
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Please try again later.',
          requestId: req.requestId ?? 'unknown',
        },
      };
      res.status(429).json(body);
    },
  });

  async function issueNewSession(
    req: Request,
    res: Response,
    activeRepos: AuthRepositories,
    userId: string,
    workspaceId: string,
  ) {
    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + env.SESSION_TTL_HOURS * 3_600_000);
    const meta = getClientMeta(req);

    const session = await activeRepos.sessions.create({
      id: randomUUID(),
      userId,
      workspaceId,
      tokenHash,
      createdAt: now,
      lastSeenAt: now,
      expiresAt,
      revokedAt: null,
      userAgentSummary: meta.userAgentSummary,
      ipPrefix: meta.ipPrefix,
    });

    setSessionCookie(res, rawToken, expiresAt, sessionConfig);
    return session;
  }

  async function createAndSendVerificationEmail(
    activeRepos: AuthRepositories,
    userId: string,
    userEmail: string,
    userName: string,
  ) {
    const now = new Date();
    await activeRepos.actionTokens.invalidateUnused(userId, 'verify_email', now);
    const rawToken = generateOpaqueToken(32);
    await activeRepos.actionTokens.create({
      id: randomUUID(),
      userId,
      type: 'verify_email',
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(now.getTime() + VERIFY_TOKEN_TTL_MS),
      usedAt: null,
      createdAt: now,
    });
    const verifyUrl = `${env.WEB_ORIGIN}/verify-email?token=${encodeURIComponent(rawToken)}`;
    await email.sendEmailVerification(userEmail, userName, verifyUrl);
  }

  const authRouter = Router();

  authRouter.get('/csrf', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const csrfToken = getOrIssueCsrfToken(req, res, csrfConfig);
    res.status(200).json({ data: { csrfToken } } satisfies CsrfResponse);
  });

  authRouter.get('/session', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const csrfToken = getOrIssueCsrfToken(req, res, csrfConfig);
    if (!req.auth) {
      res.status(200).json({
        data: { user: null, workspace: null, csrfToken },
      } satisfies SessionResponse);
      return;
    }
    res.status(200).json({
      data: {
        user: toUserDto(req.auth.user),
        workspace: toWorkspaceDto(req.auth.workspace),
        csrfToken,
      },
    } satisfies SessionResponse);
  });

  authRouter.post('/register', authRateLimiter, async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const input = parseBody(RegisterRequestSchema, req.body);

      if (isCommonPassword(input.password)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Please choose a less common password.', [
          { field: 'password', issue: 'Password is too common.' },
        ]);
      }

      const emailNormalized = normalizeEmail(input.email);
      const existing = await activeRepos.users.findByEmail(emailNormalized);
      if (existing) {
        throw new AppError(409, 'CONFLICT', 'An account with this email already exists.');
      }

      const now = new Date();
      const userId = randomUUID();
      const workspaceId = randomUUID();
      const timezone = input.timezone ?? 'UTC';
      const passwordHash = await hashPassword(input.password);

      const user = await activeRepos.users.create({
        id: userId,
        emailNormalized,
        name: input.name,
        passwordHash,
        emailVerifiedAt: null,
        timezone,
        preferences: DEFAULT_USER_PREFERENCES,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });

      const defaultWsName = `${input.name}'s Workspace`.slice(0, 80);
      const workspace = await activeRepos.workspaces.create({
        id: workspaceId,
        ownerUserId: userId,
        name: defaultWsName,
        slug: createWorkspaceSlug(defaultWsName, workspaceId),
        timezone,
        onboardedAt: null,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      });

      await createAndSendVerificationEmail(activeRepos, user.id, user.emailNormalized, user.name);
      await issueNewSession(req, res, activeRepos, user.id, workspace.id);
      const csrfToken = issueCsrfCookie(res, csrfConfig);
      const meta = getClientMeta(req);
      await activeRepos.auditEvents.record({
        userId: user.id,
        workspaceId: workspace.id,
        eventType: 'auth.registered',
        ...meta,
      });

      res.setHeader('Cache-Control', 'no-store');
      res.status(201).json({
        data: {
          user: toUserDto(user),
          workspace: toWorkspaceDto(workspace),
          csrfToken,
        },
      } satisfies SessionResponse);
    } catch (err) {
      next(err);
    }
  });

  authRouter.post('/login', authRateLimiter, async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const input = parseBody(LoginRequestSchema, req.body);
      const emailNormalized = normalizeEmail(input.email);
      const meta = getClientMeta(req);

      const user = await activeRepos.users.findByEmail(emailNormalized);
      const hashToCheck = user ? user.passwordHash : await getDummyPasswordHash();
      const valid = await verifyPassword(hashToCheck, input.password);

      if (!user || !valid || user.status !== 'active') {
        await activeRepos.auditEvents.record({
          userId: user?.id ?? null,
          workspaceId: null,
          eventType: 'auth.login_failed',
          ...meta,
        });
        throw new AppError(401, 'UNAUTHORIZED', 'Invalid email or password.');
      }

      const workspace = await activeRepos.workspaces.findByOwnerUserId(user.id);
      if (!workspace) {
        throw new AppError(500, 'INTERNAL_ERROR', 'Account workspace is missing.');
      }

      // Rotate any existing session on login
      if (req.auth) {
        await activeRepos.sessions.revokeById(
          req.auth.session.id,
          req.auth.user.id,
          req.auth.workspace.id,
          new Date(),
        );
      }

      await issueNewSession(req, res, activeRepos, user.id, workspace.id);
      const csrfToken = issueCsrfCookie(res, csrfConfig);
      await activeRepos.auditEvents.record({
        userId: user.id,
        workspaceId: workspace.id,
        eventType: 'auth.login_succeeded',
        ...meta,
      });

      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({
        data: {
          user: toUserDto(user),
          workspace: toWorkspaceDto(workspace),
          csrfToken,
        },
      } satisfies SessionResponse);
    } catch (err) {
      next(err);
    }
  });

  authRouter.post('/logout', async (req, res, next) => {
    try {
      const meta = getClientMeta(req);
      if (repos && req.auth) {
        await repos.sessions.revokeById(
          req.auth.session.id,
          req.auth.user.id,
          req.auth.workspace.id,
          new Date(),
        );
        await repos.auditEvents.record({
          userId: req.auth.user.id,
          workspaceId: req.auth.workspace.id,
          eventType: 'auth.logout',
          ...meta,
        });
      }
      clearSessionCookie(res, sessionConfig);
      issueCsrfCookie(res, csrfConfig);
      res.setHeader('Cache-Control', 'no-store');
      res
        .status(200)
        .json({ data: { message: 'Signed out successfully.' } } satisfies AuthMessageResponse);
    } catch (err) {
      next(err);
    }
  });

  authRouter.post('/verify-email', authRateLimiter, async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const input = parseBody(VerifyEmailRequestSchema, req.body);
      const now = new Date();
      const consumed = await activeRepos.actionTokens.consumeByHash(
        hashToken(input.token),
        'verify_email',
        now,
      );
      if (!consumed) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Verification link is invalid or has expired.');
      }

      const updatedUser = await activeRepos.users.markEmailVerified(consumed.userId, now);
      if (!updatedUser) {
        throw new AppError(404, 'NOT_FOUND', 'Account not found.');
      }

      await activeRepos.actionTokens.invalidateUnused(consumed.userId, 'verify_email', now);
      const workspace = await activeRepos.workspaces.findByOwnerUserId(consumed.userId);
      const meta = getClientMeta(req);
      await activeRepos.auditEvents.record({
        userId: consumed.userId,
        workspaceId: workspace?.id ?? null,
        eventType: 'auth.email_verified',
        ...meta,
      });

      res.status(200).json({
        data: { message: 'Email verified successfully.' },
      } satisfies AuthMessageResponse);
    } catch (err) {
      next(err);
    }
  });

  authRouter.post('/resend-verification', authRateLimiter, requireAuth, async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const user = req.auth!.user;
      if (user.emailVerifiedAt) {
        res.status(200).json({
          data: { message: 'Your email is already verified.' },
        } satisfies AuthMessageResponse);
        return;
      }
      await createAndSendVerificationEmail(activeRepos, user.id, user.emailNormalized, user.name);
      res.status(200).json({
        data: { message: 'Verification email sent.' },
      } satisfies AuthMessageResponse);
    } catch (err) {
      next(err);
    }
  });

  authRouter.post('/forgot-password', authRateLimiter, async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const input = parseBody(ForgotPasswordRequestSchema, req.body);
      const emailNormalized = normalizeEmail(input.email);
      const meta = getClientMeta(req);

      const user = await activeRepos.users.findByEmail(emailNormalized);
      if (user && user.status === 'active') {
        const now = new Date();
        await activeRepos.actionTokens.invalidateUnused(user.id, 'reset_password', now);
        const rawToken = generateOpaqueToken(32);
        await activeRepos.actionTokens.create({
          id: randomUUID(),
          userId: user.id,
          type: 'reset_password',
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(now.getTime() + RESET_TOKEN_TTL_MS),
          usedAt: null,
          createdAt: now,
        });
        const resetUrl = `${env.WEB_ORIGIN}/reset-password?token=${encodeURIComponent(rawToken)}`;
        await email.sendPasswordReset(user.emailNormalized, user.name, resetUrl);
        await activeRepos.auditEvents.record({
          userId: user.id,
          workspaceId: null,
          eventType: 'auth.password_reset_requested',
          ...meta,
        });
      }

      // Generic response to prevent account enumeration
      res.status(200).json({
        data: {
          message: 'If an account exists for that email, a password reset link has been sent.',
        },
      } satisfies AuthMessageResponse);
    } catch (err) {
      next(err);
    }
  });

  authRouter.post('/reset-password', authRateLimiter, async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const input = parseBody(ResetPasswordRequestSchema, req.body);

      if (isCommonPassword(input.newPassword)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Please choose a less common password.', [
          { field: 'newPassword', issue: 'Password is too common.' },
        ]);
      }

      const now = new Date();
      const consumed = await activeRepos.actionTokens.consumeByHash(
        hashToken(input.token),
        'reset_password',
        now,
      );
      if (!consumed) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Reset link is invalid or has expired.');
      }

      const user = await activeRepos.users.findById(consumed.userId);
      if (!user) {
        throw new AppError(404, 'NOT_FOUND', 'Account not found.');
      }

      const newHash = await hashPassword(input.newPassword);
      await activeRepos.users.updatePasswordHash(user.id, newHash);
      await activeRepos.actionTokens.invalidateUnused(user.id, 'reset_password', now);
      await activeRepos.sessions.revokeAllForUser(user.id, now);
      clearSessionCookie(res, sessionConfig);

      const meta = getClientMeta(req);
      await activeRepos.auditEvents.record({
        userId: user.id,
        workspaceId: null,
        eventType: 'auth.password_reset_completed',
        ...meta,
      });
      await email.sendPasswordChangedNotice(user.emailNormalized, user.name);

      res.status(200).json({
        data: { message: 'Password updated. Please sign in with your new password.' },
      } satisfies AuthMessageResponse);
    } catch (err) {
      next(err);
    }
  });

  const workspaceRouter = Router();
  workspaceRouter.use(requireAuth);

  workspaceRouter.get('/', (req, res) => {
    res.status(200).json({
      data: toWorkspaceDto(req.auth!.workspace),
    });
  });

  workspaceRouter.patch('/', async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const input = parseBody(UpdateWorkspaceRequestSchema, req.body);
      const auth = req.auth!;

      // Server-derived workspaceId strictly from session — ignores any client-supplied workspaceId
      const updateInput: { name: string; timezone: string; onboardedAt?: Date } = {
        name: input.name,
        timezone: input.timezone,
      };
      if (input.completeOnboarding && !auth.workspace.onboardedAt) {
        updateInput.onboardedAt = new Date();
      }

      const updated = await activeRepos.workspaces.updateByOwner(
        auth.workspace.id,
        auth.user.id,
        updateInput,
      );
      if (!updated) {
        throw new AppError(404, 'NOT_FOUND', 'Workspace not found.');
      }

      const meta = getClientMeta(req);
      await activeRepos.auditEvents.record({
        userId: auth.user.id,
        workspaceId: auth.workspace.id,
        eventType: 'workspace.updated',
        ...meta,
      });

      res.status(200).json({ data: toWorkspaceDto(updated) });
    } catch (err) {
      next(err);
    }
  });

  const accountRouter = Router();
  accountRouter.use(requireAuth);

  accountRouter.patch('/profile', async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const input = parseBody(UpdateProfileRequestSchema, req.body);
      const auth = req.auth!;

      const updated = await activeRepos.users.updateProfile(auth.user.id, {
        name: input.name,
        timezone: input.timezone,
      });
      if (!updated) {
        throw new AppError(404, 'NOT_FOUND', 'Account not found.');
      }

      const meta = getClientMeta(req);
      await activeRepos.auditEvents.record({
        userId: auth.user.id,
        workspaceId: auth.workspace.id,
        eventType: 'account.profile_updated',
        ...meta,
      });

      res.status(200).json({ data: toUserDto(updated) });
    } catch (err) {
      next(err);
    }
  });

  accountRouter.patch('/preferences', async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const input = parseBody(UpdatePreferencesRequestSchema, req.body);
      const auth = req.auth!;

      const merged = {
        theme: input.theme ?? auth.user.preferences.theme,
        reducedMotion: input.reducedMotion ?? auth.user.preferences.reducedMotion,
        startOfWeek: input.startOfWeek ?? auth.user.preferences.startOfWeek,
        notifications: {
          emailEnabled:
            input.notifications?.emailEnabled ?? auth.user.preferences.notifications.emailEnabled,
          dueReminders:
            input.notifications?.dueReminders ?? auth.user.preferences.notifications.dueReminders,
          focusCompletion:
            input.notifications?.focusCompletion ??
            auth.user.preferences.notifications.focusCompletion,
          automationRuns:
            input.notifications?.automationRuns ??
            auth.user.preferences.notifications.automationRuns,
        },
      };

      const updated = await activeRepos.users.updatePreferences(auth.user.id, merged);
      if (!updated) {
        throw new AppError(404, 'NOT_FOUND', 'Account not found.');
      }

      const meta = getClientMeta(req);
      await activeRepos.auditEvents.record({
        userId: auth.user.id,
        workspaceId: auth.workspace.id,
        eventType: 'account.preferences_updated',
        ...meta,
      });

      res.status(200).json({ data: toUserDto(updated) });
    } catch (err) {
      next(err);
    }
  });

  accountRouter.post('/change-password', authRateLimiter, async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const input = parseBody(ChangePasswordRequestSchema, req.body);
      const auth = req.auth!;

      const valid = await verifyPassword(auth.user.passwordHash, input.currentPassword);
      if (!valid) {
        throw new AppError(401, 'UNAUTHORIZED', 'Current password is incorrect.');
      }

      if (isCommonPassword(input.newPassword)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Please choose a less common password.', [
          { field: 'newPassword', issue: 'Password is too common.' },
        ]);
      }

      const now = new Date();
      const newHash = await hashPassword(input.newPassword);
      await activeRepos.users.updatePasswordHash(auth.user.id, newHash);
      await activeRepos.sessions.revokeAllForUser(auth.user.id, now);

      // Rotate to a brand-new session
      await issueNewSession(req, res, activeRepos, auth.user.id, auth.workspace.id);
      const csrfToken = issueCsrfCookie(res, csrfConfig);
      const meta = getClientMeta(req);
      await activeRepos.auditEvents.record({
        userId: auth.user.id,
        workspaceId: auth.workspace.id,
        eventType: 'auth.password_changed',
        ...meta,
      });
      await email.sendPasswordChangedNotice(auth.user.emailNormalized, auth.user.name);

      res.status(200).json({
        data: { message: 'Password updated and other sessions signed out.', csrfToken },
      });
    } catch (err) {
      next(err);
    }
  });

  accountRouter.get('/sessions', async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const auth = req.auth!;
      const sessions = await activeRepos.sessions.listActiveByUserAndWorkspace(
        auth.user.id,
        auth.workspace.id,
      );
      res.status(200).json({
        data: {
          sessions: sessions.map((s) => toSessionInfoDto(s, auth.session.id)),
        },
      } satisfies SessionsListResponse);
    } catch (err) {
      next(err);
    }
  });

  accountRouter.delete('/sessions/:sessionId', async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const auth = req.auth!;
      const sessionId = String(req.params['sessionId'] ?? '');
      const revoked = await activeRepos.sessions.revokeById(
        sessionId,
        auth.user.id,
        auth.workspace.id,
        new Date(),
      );
      if (!revoked) {
        throw new AppError(404, 'NOT_FOUND', 'Session not found.');
      }

      if (sessionId === auth.session.id) {
        clearSessionCookie(res, sessionConfig);
      }

      const meta = getClientMeta(req);
      await activeRepos.auditEvents.record({
        userId: auth.user.id,
        workspaceId: auth.workspace.id,
        eventType: 'auth.session_revoked',
        ...meta,
      });

      res.status(200).json({
        data: { message: 'Session revoked.' },
      } satisfies AuthMessageResponse);
    } catch (err) {
      next(err);
    }
  });

  accountRouter.post('/sessions/revoke-others', async (req, res, next) => {
    try {
      const activeRepos = requireRepos(repos);
      const auth = req.auth!;
      await activeRepos.sessions.revokeAllForUser(auth.user.id, new Date(), auth.session.id);

      const meta = getClientMeta(req);
      await activeRepos.auditEvents.record({
        userId: auth.user.id,
        workspaceId: auth.workspace.id,
        eventType: 'auth.sessions_revoked_other',
        ...meta,
      });

      res.status(200).json({
        data: { message: 'All other sessions signed out.' },
      } satisfies AuthMessageResponse);
    } catch (err) {
      next(err);
    }
  });

  return { authRouter, workspaceRouter, accountRouter };
}
