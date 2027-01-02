import { z } from 'zod';

export const ProjectStatusSchema = z.enum([
  'planned',
  'active',
  'on_hold',
  'completed',
  'archived',
]);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const TaskStatusSchema = z.enum([
  'inbox',
  'todo',
  'in_progress',
  'in_review',
  'blocked',
  'done',
  'cancelled',
]);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const TaskPrioritySchema = z.enum(['low', 'normal', 'high', 'urgent']);
export type TaskPriority = z.infer<typeof TaskPrioritySchema>;

export const FocusSessionStatusSchema = z.enum(['running', 'paused', 'completed', 'discarded']);
export type FocusSessionStatus = z.infer<typeof FocusSessionStatusSchema>;

export const ActivityActorTypeSchema = z.enum(['user', 'system', 'automation', 'github']);
export type ActivityActorType = z.infer<typeof ActivityActorTypeSchema>;
