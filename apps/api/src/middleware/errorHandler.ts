import type { NextFunction, Request, Response } from 'express';
import type { ApiErrorDetail, ApiErrorResponse, ErrorCode } from '@devflow/contracts';
import type { AppLogger } from '../infrastructure/logging/logger.js';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: ApiErrorDetail[];

  constructor(statusCode: number, code: ErrorCode, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  const body: ApiErrorResponse = {
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} was not found.`,
      requestId: req.requestId ?? 'unknown',
    },
  };
  res.status(404).json(body);
}

export function createErrorHandler(logger: AppLogger) {
  return (err: unknown, req: Request, res: Response, _next: NextFunction): void => {
    const requestId = req.requestId ?? 'unknown';

    if (err instanceof AppError) {
      const errorPayload: ApiErrorResponse['error'] = {
        code: err.code,
        message: err.message,
        requestId,
      };
      if (err.details) {
        errorPayload.details = err.details;
      }
      res.status(err.statusCode).json({ error: errorPayload } satisfies ApiErrorResponse);
      return;
    }

    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Malformed JSON request body.',
          requestId,
        },
      } satisfies ApiErrorResponse);
      return;
    }

    logger.error(
      {
        requestId,
        err: err instanceof Error ? { name: err.name, message: err.message } : 'UnknownError',
      },
      'Unhandled API error',
    );

    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred.',
        requestId,
      },
    } satisfies ApiErrorResponse);
  };
}
