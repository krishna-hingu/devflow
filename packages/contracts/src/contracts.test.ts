import { describe, expect, it } from 'vitest';
import {
  ApiErrorResponseSchema,
  LivenessResponseSchema,
  ReadinessResponseSchema,
  TaskPrioritySchema,
  TaskStatusSchema,
  createApiSuccessSchema,
} from './index.js';
import { z } from 'zod';

describe('@devflow/contracts', () => {
  it('validates allowed task statuses and rejects unknown values', () => {
    expect(TaskStatusSchema.parse('in_progress')).toBe('in_progress');
    expect(TaskStatusSchema.safeParse('unknown_status').success).toBe(false);
  });

  it('validates task priorities', () => {
    expect(TaskPrioritySchema.parse('urgent')).toBe('urgent');
    expect(TaskPrioritySchema.safeParse('critical').success).toBe(false);
  });

  it('validates standard error envelope', () => {
    const parsed = ApiErrorResponseSchema.safeParse({
      error: {
        code: 'NOT_FOUND',
        message: 'Resource not found',
        requestId: 'req-123',
      },
    });
    expect(parsed.success).toBe(true);
  });

  it('validates standard success envelope helper', () => {
    const schema = createApiSuccessSchema(z.object({ ok: z.boolean() }));
    expect(schema.safeParse({ data: { ok: true } }).success).toBe(true);
    expect(schema.safeParse({ ok: true }).success).toBe(false);
  });

  it('validates health DTOs', () => {
    const now = new Date().toISOString();
    expect(
      LivenessResponseSchema.safeParse({
        status: 'ok',
        service: 'devflow-api',
        timestamp: now,
      }).success,
    ).toBe(true);

    expect(
      ReadinessResponseSchema.safeParse({
        status: 'degraded',
        service: 'devflow-api',
        timestamp: now,
        dependencies: { mongodb: 'down', redis: 'disabled' },
      }).success,
    ).toBe(true);
  });
});
