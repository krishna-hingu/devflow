import type { NextFunction, Request, Response } from 'express';
import { AppError } from './errorHandler.js';
import { createCsrfPair, verifyCsrfPair } from '../modules/auth/crypto.js';

export interface CsrfConfig {
  cookieName: string;
  secret: string;
  webOrigin: string;
  cookieSecure: boolean;
  cookieSameSite: 'lax' | 'strict';
}

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function issueCsrfCookie(res: Response, config: CsrfConfig): string {
  const { token, cookieValue } = createCsrfPair(config.secret);
  res.cookie(config.cookieName, cookieValue, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/',
  });
  return token;
}

export function getOrIssueCsrfToken(req: Request, res: Response, config: CsrfConfig): string {
  const existing = req.cookies?.[config.cookieName] as string | undefined;
  if (existing) {
    const parts = existing.split('.');
    if (parts.length === 2 && parts[0]) {
      if (verifyCsrfPair(parts[0], existing, config.secret)) {
        return parts[0];
      }
    }
  }
  return issueCsrfCookie(res, config);
}

export function createCsrfMiddleware(config: CsrfConfig) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    const origin = req.header('origin');
    if (origin && origin !== config.webOrigin) {
      next(new AppError(403, 'FORBIDDEN', 'Origin is not allowed.'));
      return;
    }

    const referer = req.header('referer');
    if (!origin && referer) {
      try {
        const refererOrigin = new URL(referer).origin;
        if (refererOrigin !== config.webOrigin) {
          next(new AppError(403, 'FORBIDDEN', 'Referer origin is not allowed.'));
          return;
        }
      } catch {
        next(new AppError(403, 'FORBIDDEN', 'Invalid referer header.'));
        return;
      }
    }

    const headerToken = req.header('x-csrf-token');
    const cookieValue = req.cookies?.[config.cookieName] as string | undefined;
    if (!verifyCsrfPair(headerToken, cookieValue, config.secret)) {
      next(new AppError(403, 'FORBIDDEN', 'Invalid or missing CSRF token.'));
      return;
    }

    next();
  };
}
