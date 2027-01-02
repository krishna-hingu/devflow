import type { NextFunction, Request, Response } from 'express';
import { AppError } from './errorHandler.js';
import { hashToken } from '../modules/auth/crypto.js';
import type { AuthRepositories } from '../modules/auth/repositories.js';
import type { SessionRecord, UserRecord, WorkspaceRecord } from '../modules/auth/types.js';

export interface AuthContext {
  user: UserRecord;
  workspace: WorkspaceRecord;
  session: SessionRecord;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export interface SessionResolverConfig {
  sessionCookieName: string;
  idleHours: number;
  cookieSecure: boolean;
  cookieSameSite: 'lax' | 'strict';
}

export function clearSessionCookie(res: Response, config: SessionResolverConfig): void {
  res.clearCookie(config.sessionCookieName, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/',
  });
}

export function setSessionCookie(
  res: Response,
  rawToken: string,
  expiresAt: Date,
  config: SessionResolverConfig,
): void {
  res.cookie(config.sessionCookieName, rawToken, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/',
    expires: expiresAt,
  });
}

export function createSessionResolver(
  repos: AuthRepositories | null,
  config: SessionResolverConfig,
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!repos) {
      next();
      return;
    }

    const rawToken = req.cookies?.[config.sessionCookieName] as string | undefined;
    if (!rawToken || typeof rawToken !== 'string') {
      next();
      return;
    }

    try {
      const tokenHash = hashToken(rawToken);
      const session = await repos.sessions.findActiveByTokenHash(tokenHash);
      if (!session) {
        clearSessionCookie(res, config);
        next();
        return;
      }

      const now = new Date();
      const idleCutoff = session.lastSeenAt.getTime() + config.idleHours * 3_600_000;
      if (session.expiresAt.getTime() <= now.getTime() || idleCutoff <= now.getTime()) {
        await repos.sessions.revokeById(session.id, session.userId, session.workspaceId, now);
        clearSessionCookie(res, config);
        next();
        return;
      }

      const user = await repos.users.findById(session.userId);
      if (!user || user.status !== 'active') {
        await repos.sessions.revokeById(session.id, session.userId, session.workspaceId, now);
        clearSessionCookie(res, config);
        next();
        return;
      }

      const workspace = await repos.workspaces.findByIdAndOwner(session.workspaceId, user.id);
      if (!workspace) {
        await repos.sessions.revokeById(session.id, session.userId, session.workspaceId, now);
        clearSessionCookie(res, config);
        next();
        return;
      }

      await repos.sessions.touch(session.id, now);
      req.auth = { user, workspace, session };
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store');
  if (!req.auth) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
    return;
  }
  next();
}
