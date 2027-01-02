import type { SessionInfoDto, UserDto, UserPreferences, WorkspaceDto } from '@devflow/contracts';

export interface UserRecord {
  id: string;
  emailNormalized: string;
  name: string;
  passwordHash: string;
  emailVerifiedAt: Date | null;
  timezone: string;
  preferences: UserPreferences;
  status: 'active' | 'disabled';
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkspaceRecord {
  id: string;
  ownerUserId: string;
  name: string;
  slug: string;
  timezone: string;
  onboardedAt: Date | null;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SessionRecord {
  id: string;
  userId: string;
  workspaceId: string;
  tokenHash: string;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  userAgentSummary: string;
  ipPrefix: string;
}

export type ActionTokenType = 'verify_email' | 'reset_password';

export interface ActionTokenRecord {
  id: string;
  userId: string;
  type: ActionTokenType;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

export type AuthAuditEventType =
  | 'auth.registered'
  | 'auth.login_succeeded'
  | 'auth.login_failed'
  | 'auth.logout'
  | 'auth.email_verified'
  | 'auth.password_reset_requested'
  | 'auth.password_reset_completed'
  | 'auth.password_changed'
  | 'auth.session_revoked'
  | 'auth.sessions_revoked_other'
  | 'workspace.updated'
  | 'account.profile_updated'
  | 'account.preferences_updated';

export interface AuthAuditEventRecord {
  id: string;
  userId: string | null;
  workspaceId: string | null;
  eventType: AuthAuditEventType;
  ipPrefix: string;
  userAgentSummary: string;
  createdAt: Date;
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  theme: 'dark',
  reducedMotion: false,
  startOfWeek: 'monday',
  notifications: {
    emailEnabled: false,
    dueReminders: true,
    focusCompletion: true,
    automationRuns: true,
  },
};

export function toUserDto(user: UserRecord): UserDto {
  return {
    id: user.id,
    email: user.emailNormalized,
    name: user.name,
    emailVerified: user.emailVerifiedAt !== null,
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
    timezone: user.timezone,
    preferences: user.preferences,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export function toWorkspaceDto(workspace: WorkspaceRecord): WorkspaceDto {
  return {
    id: workspace.id,
    ownerUserId: workspace.ownerUserId,
    name: workspace.name,
    slug: workspace.slug,
    timezone: workspace.timezone,
    onboardedAt: workspace.onboardedAt ? workspace.onboardedAt.toISOString() : null,
    createdAt: workspace.createdAt.toISOString(),
    updatedAt: workspace.updatedAt.toISOString(),
  };
}

export function toSessionInfoDto(session: SessionRecord, currentSessionId: string): SessionInfoDto {
  return {
    id: session.id,
    createdAt: session.createdAt.toISOString(),
    lastSeenAt: session.lastSeenAt.toISOString(),
    expiresAt: session.expiresAt.toISOString(),
    current: session.id === currentSessionId,
    userAgentSummary: session.userAgentSummary,
    ipPrefix: session.ipPrefix,
  };
}
