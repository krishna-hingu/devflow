import mongoose, { Schema } from 'mongoose';
import type {
  ActionTokenRecord,
  AuthAuditEventRecord,
  SessionRecord,
  UserRecord,
  WorkspaceRecord,
} from './types.js';

const NotificationPrefsSchema = new Schema(
  {
    emailEnabled: { type: Boolean, default: false, required: true },
    dueReminders: { type: Boolean, default: true, required: true },
    focusCompletion: { type: Boolean, default: true, required: true },
    automationRuns: { type: Boolean, default: true, required: true },
  },
  { _id: false },
);

const UserPreferencesSchema = new Schema(
  {
    theme: { type: String, enum: ['dark', 'light', 'system'], default: 'dark', required: true },
    reducedMotion: { type: Boolean, default: false, required: true },
    startOfWeek: { type: String, enum: ['monday', 'sunday'], default: 'monday', required: true },
    notifications: { type: NotificationPrefsSchema, required: true, default: () => ({}) },
  },
  { _id: false },
);

const UserSchema = new Schema<UserRecord>(
  {
    id: { type: String, required: true, unique: true },
    emailNormalized: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    passwordHash: { type: String, required: true },
    emailVerifiedAt: { type: Date, default: null },
    timezone: { type: String, required: true, default: 'UTC' },
    preferences: { type: UserPreferencesSchema, required: true, default: () => ({}) },
    status: { type: String, enum: ['active', 'disabled'], required: true, default: 'active' },
  },
  { timestamps: true, versionKey: false },
);

const WorkspaceSchema = new Schema<WorkspaceRecord>(
  {
    id: { type: String, required: true, unique: true },
    ownerUserId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    timezone: { type: String, required: true, default: 'UTC' },
    onboardedAt: { type: Date, default: null },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

const SessionSchema = new Schema<SessionRecord>(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    workspaceId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    createdAt: { type: Date, required: true },
    lastSeenAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    revokedAt: { type: Date, default: null },
    userAgentSummary: { type: String, required: true },
    ipPrefix: { type: String, required: true },
  },
  { versionKey: false },
);
SessionSchema.index({ userId: 1, workspaceId: 1, revokedAt: 1 });

const ActionTokenSchema = new Schema<ActionTokenRecord>(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    type: { type: String, enum: ['verify_email', 'reset_password'], required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    usedAt: { type: Date, default: null },
    createdAt: { type: Date, required: true },
  },
  { versionKey: false },
);
ActionTokenSchema.index({ userId: 1, type: 1, usedAt: 1 });

const AuthAuditEventSchema = new Schema<AuthAuditEventRecord>(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, default: null, index: true },
    workspaceId: { type: String, default: null, index: true },
    eventType: { type: String, required: true },
    ipPrefix: { type: String, required: true },
    userAgentSummary: { type: String, required: true },
    createdAt: { type: Date, required: true, index: true },
  },
  { versionKey: false },
);

export const UserModel =
  (mongoose.models['User'] as mongoose.Model<UserRecord> | undefined) ??
  mongoose.model<UserRecord>('User', UserSchema);

export const WorkspaceModel =
  (mongoose.models['Workspace'] as mongoose.Model<WorkspaceRecord> | undefined) ??
  mongoose.model<WorkspaceRecord>('Workspace', WorkspaceSchema);

export const SessionModel =
  (mongoose.models['Session'] as mongoose.Model<SessionRecord> | undefined) ??
  mongoose.model<SessionRecord>('Session', SessionSchema);

export const ActionTokenModel =
  (mongoose.models['ActionToken'] as mongoose.Model<ActionTokenRecord> | undefined) ??
  mongoose.model<ActionTokenRecord>('ActionToken', ActionTokenSchema);

export const AuthAuditEventModel =
  (mongoose.models['AuthAuditEvent'] as mongoose.Model<AuthAuditEventRecord> | undefined) ??
  mongoose.model<AuthAuditEventRecord>('AuthAuditEvent', AuthAuditEventSchema);
