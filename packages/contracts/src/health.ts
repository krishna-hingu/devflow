import { z } from 'zod';

export const DependencyStatusSchema = z.enum(['up', 'down', 'disabled']);
export type DependencyStatus = z.infer<typeof DependencyStatusSchema>;

export const LivenessResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('devflow-api'),
  timestamp: z.string().datetime(),
});
export type LivenessResponse = z.infer<typeof LivenessResponseSchema>;

export const ReadinessResponseSchema = z.object({
  status: z.enum(['ready', 'degraded']),
  service: z.literal('devflow-api'),
  timestamp: z.string().datetime(),
  dependencies: z.object({
    mongodb: DependencyStatusSchema,
    redis: DependencyStatusSchema,
  }),
});
export type ReadinessResponse = z.infer<typeof ReadinessResponseSchema>;

export const ApiInfoResponseSchema = z.object({
  data: z.object({
    name: z.literal('DevFlow API'),
    version: z.literal('v1'),
    phase: z.literal('phase-1-skeleton'),
    status: z.literal('operational'),
    timestamp: z.string().datetime(),
  }),
});
export type ApiInfoResponse = z.infer<typeof ApiInfoResponseSchema>;
