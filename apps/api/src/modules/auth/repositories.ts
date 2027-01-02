import { randomUUID } from 'node:crypto';
import type { UserPreferences } from '@devflow/contracts';
import {
  ActionTokenModel,
  AuthAuditEventModel,
  SessionModel,
  UserModel,
  WorkspaceModel,
} from './models.js';
import type {
  ActionTokenRecord,
  ActionTokenType,
  AuthAuditEventRecord,
  SessionRecord,
  UserRecord,
  WorkspaceRecord,
} from './types.js';

export interface AuthRepositories {
  users: {
    findByEmail(emailNormalized: string): Promise<UserRecord | null>;
    findById(id: string): Promise<UserRecord | null>;
    create(record: UserRecord): Promise<UserRecord>;
    updateProfile(
      id: string,
      input: { name: string; timezone: string },
    ): Promise<UserRecord | null>;
    updatePreferences(id: string, preferences: UserPreferences): Promise<UserRecord | null>;
    updatePasswordHash(id: string, passwordHash: string): Promise<void>;
    markEmailVerified(id: string, verifiedAt: Date): Promise<UserRecord | null>;
  };
  workspaces: {
    findByOwnerUserId(ownerUserId: string): Promise<WorkspaceRecord | null>;
    findByIdAndOwner(workspaceId: string, ownerUserId: string): Promise<WorkspaceRecord | null>;
    create(record: WorkspaceRecord): Promise<WorkspaceRecord>;
    updateByOwner(
      workspaceId: string,
      ownerUserId: string,
      input: { name: string; timezone: string; onboardedAt?: Date },
    ): Promise<WorkspaceRecord | null>;
  };
  sessions: {
    findActiveByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
    listActiveByUserAndWorkspace(userId: string, workspaceId: string): Promise<SessionRecord[]>;
    create(record: SessionRecord): Promise<SessionRecord>;
    touch(sessionId: string, now: Date): Promise<void>;
    revokeById(sessionId: string, userId: string, workspaceId: string, now: Date): Promise<boolean>;
    revokeAllForUser(userId: string, now: Date, exceptSessionId?: string): Promise<void>;
  };
  actionTokens: {
    create(record: ActionTokenRecord): Promise<ActionTokenRecord>;
    consumeByHash(
      tokenHash: string,
      type: ActionTokenType,
      now: Date,
    ): Promise<ActionTokenRecord | null>;
    invalidateUnused(userId: string, type: ActionTokenType, now: Date): Promise<void>;
  };
  auditEvents: {
    record(event: Omit<AuthAuditEventRecord, 'id' | 'createdAt'>): Promise<void>;
  };
}

export function createMongoAuthRepositories(): AuthRepositories {
  return {
    users: {
      findByEmail: (emailNormalized) => UserModel.findOne({ emailNormalized }).lean().exec(),
      findById: (id) => UserModel.findOne({ id }).lean().exec(),
      async create(record) {
        await UserModel.create(record);
        return record;
      },
      updateProfile: (id, input) =>
        UserModel.findOneAndUpdate(
          { id },
          { $set: { name: input.name, timezone: input.timezone } },
          { returnDocument: 'after' },
        )
          .lean()
          .exec(),
      updatePreferences: (id, preferences) =>
        UserModel.findOneAndUpdate({ id }, { $set: { preferences } }, { returnDocument: 'after' })
          .lean()
          .exec(),
      async updatePasswordHash(id, passwordHash) {
        await UserModel.updateOne({ id }, { $set: { passwordHash } }).exec();
      },
      markEmailVerified: (id, verifiedAt) =>
        UserModel.findOneAndUpdate(
          { id },
          { $set: { emailVerifiedAt: verifiedAt } },
          { returnDocument: 'after' },
        )
          .lean()
          .exec(),
    },
    workspaces: {
      findByOwnerUserId: (ownerUserId) =>
        WorkspaceModel.findOne({ ownerUserId, archivedAt: null }).lean().exec(),
      findByIdAndOwner: (id, ownerUserId) =>
        WorkspaceModel.findOne({ id, ownerUserId, archivedAt: null }).lean().exec(),
      async create(record) {
        await WorkspaceModel.create(record);
        return record;
      },
      updateByOwner(id, ownerUserId, input) {
        const update: Record<string, unknown> = {
          name: input.name,
          timezone: input.timezone,
        };
        if (input.onboardedAt) {
          update['onboardedAt'] = input.onboardedAt;
        }
        return WorkspaceModel.findOneAndUpdate(
          { id, ownerUserId, archivedAt: null },
          { $set: update },
          { returnDocument: 'after' },
        )
          .lean()
          .exec();
      },
    },
    sessions: {
      findActiveByTokenHash: (tokenHash) =>
        SessionModel.findOne({ tokenHash, revokedAt: null }).lean().exec(),
      listActiveByUserAndWorkspace: (userId, workspaceId) =>
        SessionModel.find({ userId, workspaceId, revokedAt: null })
          .sort({ lastSeenAt: -1 })
          .lean()
          .exec(),
      async create(record) {
        await SessionModel.create(record);
        return record;
      },
      async touch(id, now) {
        await SessionModel.updateOne({ id }, { $set: { lastSeenAt: now } }).exec();
      },
      async revokeById(id, userId, workspaceId, now) {
        const result = await SessionModel.updateOne(
          { id, userId, workspaceId, revokedAt: null },
          { $set: { revokedAt: now } },
        ).exec();
        return result.modifiedCount > 0;
      },
      async revokeAllForUser(userId, now, exceptSessionId) {
        const filter: Record<string, unknown> = { userId, revokedAt: null };
        if (exceptSessionId) {
          filter['id'] = { $ne: exceptSessionId };
        }
        await SessionModel.updateMany(filter, { $set: { revokedAt: now } }).exec();
      },
    },
    actionTokens: {
      async create(record) {
        await ActionTokenModel.create(record);
        return record;
      },
      consumeByHash: (tokenHash, type, now) =>
        ActionTokenModel.findOneAndUpdate(
          { tokenHash, type, usedAt: null, expiresAt: { $gt: now } },
          { $set: { usedAt: now } },
          { returnDocument: 'after' },
        )
          .lean()
          .exec(),
      async invalidateUnused(userId, type, now) {
        await ActionTokenModel.updateMany(
          { userId, type, usedAt: null },
          { $set: { usedAt: now } },
        ).exec();
      },
    },
    auditEvents: {
      async record(event) {
        await AuthAuditEventModel.create({
          ...event,
          id: randomUUID(),
          createdAt: new Date(),
        });
      },
    },
  };
}

/**
 * Isolated in-memory repositories strictly for automated unit and API security tests.
 * Never used as a substitute for MongoDB in production or live development auth.
 */
export function createMemoryAuthRepositories(): AuthRepositories & {
  auditLog: AuthAuditEventRecord[];
} {
  const users = new Map<string, UserRecord>();
  const workspaces = new Map<string, WorkspaceRecord>();
  const sessions = new Map<string, SessionRecord>();
  const tokens = new Map<string, ActionTokenRecord>();
  const auditLog: AuthAuditEventRecord[] = [];

  return {
    auditLog,
    users: {
      async findByEmail(emailNormalized) {
        for (const u of users.values()) {
          if (u.emailNormalized === emailNormalized) return { ...u };
        }
        return null;
      },
      async findById(id) {
        const u = users.get(id);
        return u ? { ...u } : null;
      },
      async create(record) {
        users.set(record.id, { ...record });
        return { ...record };
      },
      async updateProfile(id, input) {
        const u = users.get(id);
        if (!u) return null;
        const updated = { ...u, name: input.name, timezone: input.timezone, updatedAt: new Date() };
        users.set(id, updated);
        return { ...updated };
      },
      async updatePreferences(id, preferences) {
        const u = users.get(id);
        if (!u) return null;
        const updated = { ...u, preferences, updatedAt: new Date() };
        users.set(id, updated);
        return { ...updated };
      },
      async updatePasswordHash(id, passwordHash) {
        const u = users.get(id);
        if (!u) return;
        users.set(id, { ...u, passwordHash, updatedAt: new Date() });
      },
      async markEmailVerified(id, verifiedAt) {
        const u = users.get(id);
        if (!u) return null;
        const updated = { ...u, emailVerifiedAt: verifiedAt, updatedAt: new Date() };
        users.set(id, updated);
        return { ...updated };
      },
    },
    workspaces: {
      async findByOwnerUserId(ownerUserId) {
        for (const ws of workspaces.values()) {
          if (ws.ownerUserId === ownerUserId && !ws.archivedAt) return { ...ws };
        }
        return null;
      },
      async findByIdAndOwner(workspaceId, ownerUserId) {
        const ws = workspaces.get(workspaceId);
        if (!ws || ws.ownerUserId !== ownerUserId || ws.archivedAt) return null;
        return { ...ws };
      },
      async create(record) {
        workspaces.set(record.id, { ...record });
        return { ...record };
      },
      async updateByOwner(workspaceId, ownerUserId, input) {
        const ws = workspaces.get(workspaceId);
        if (!ws || ws.ownerUserId !== ownerUserId || ws.archivedAt) return null;
        const updated: WorkspaceRecord = {
          ...ws,
          name: input.name,
          timezone: input.timezone,
          onboardedAt: input.onboardedAt ?? ws.onboardedAt,
          updatedAt: new Date(),
        };
        workspaces.set(workspaceId, updated);
        return { ...updated };
      },
    },
    sessions: {
      async findActiveByTokenHash(tokenHash) {
        for (const s of sessions.values()) {
          if (s.tokenHash === tokenHash && !s.revokedAt) return { ...s };
        }
        return null;
      },
      async listActiveByUserAndWorkspace(userId, workspaceId) {
        return Array.from(sessions.values())
          .filter((s) => s.userId === userId && s.workspaceId === workspaceId && !s.revokedAt)
          .sort((a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime())
          .map((s) => ({ ...s }));
      },
      async create(record) {
        sessions.set(record.id, { ...record });
        return { ...record };
      },
      async touch(sessionId, now) {
        const s = sessions.get(sessionId);
        if (s) sessions.set(sessionId, { ...s, lastSeenAt: now });
      },
      async revokeById(sessionId, userId, workspaceId, now) {
        const s = sessions.get(sessionId);
        if (!s || s.userId !== userId || s.workspaceId !== workspaceId || s.revokedAt) return false;
        sessions.set(sessionId, { ...s, revokedAt: now });
        return true;
      },
      async revokeAllForUser(userId, now, exceptSessionId) {
        for (const [id, s] of sessions.entries()) {
          if (s.userId === userId && !s.revokedAt && id !== exceptSessionId) {
            sessions.set(id, { ...s, revokedAt: now });
          }
        }
      },
    },
    actionTokens: {
      async create(record) {
        tokens.set(record.id, { ...record });
        return { ...record };
      },
      async consumeByHash(tokenHash, type, now) {
        for (const [id, t] of tokens.entries()) {
          if (t.tokenHash === tokenHash && t.type === type && !t.usedAt && t.expiresAt > now) {
            const updated = { ...t, usedAt: now };
            tokens.set(id, updated);
            return { ...updated };
          }
        }
        return null;
      },
      async invalidateUnused(userId, type, now) {
        for (const [id, t] of tokens.entries()) {
          if (t.userId === userId && t.type === type && !t.usedAt) {
            tokens.set(id, { ...t, usedAt: now });
          }
        }
      },
    },
    auditEvents: {
      async record(event) {
        auditLog.push({ ...event, id: randomUUID(), createdAt: new Date() });
      },
    },
  };
}
