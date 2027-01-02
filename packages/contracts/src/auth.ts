import { z } from 'zod';

export const ThemePreferenceSchema = z.enum(['dark', 'light', 'system']);
export type ThemePreference = z.infer<typeof ThemePreferenceSchema>;

export const StartOfWeekSchema = z.enum(['monday', 'sunday']);
export type StartOfWeek = z.infer<typeof StartOfWeekSchema>;

export const NotificationPreferencesSchema = z.object({
  emailEnabled: z.boolean().default(false),
  dueReminders: z.boolean().default(true),
  focusCompletion: z.boolean().default(true),
  automationRuns: z.boolean().default(true),
});
export type NotificationPreferences = z.infer<typeof NotificationPreferencesSchema>;

export const UserPreferencesSchema = z.object({
  theme: ThemePreferenceSchema.default('dark'),
  reducedMotion: z.boolean().default(false),
  startOfWeek: StartOfWeekSchema.default('monday'),
  notifications: NotificationPreferencesSchema.default({
    emailEnabled: false,
    dueReminders: true,
    focusCompletion: true,
    automationRuns: true,
  }),
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const UserDtoSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(1),
  emailVerified: z.boolean(),
  emailVerifiedAt: z.string().datetime().nullable(),
  timezone: z.string().min(1),
  preferences: UserPreferencesSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type UserDto = z.infer<typeof UserDtoSchema>;

export const WorkspaceDtoSchema = z.object({
  id: z.string().min(1),
  ownerUserId: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  timezone: z.string().min(1),
  onboardedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkspaceDto = z.infer<typeof WorkspaceDtoSchema>;

export const SessionInfoDtoSchema = z.object({
  id: z.string().min(1),
  createdAt: z.string().datetime(),
  lastSeenAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  current: z.boolean(),
  userAgentSummary: z.string(),
  ipPrefix: z.string(),
});
export type SessionInfoDto = z.infer<typeof SessionInfoDtoSchema>;

const PasswordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters.')
  .max(128, 'Password must be at most 128 characters.');

const TimezoneSchema = z.string().min(1).max(64);

export const RegisterRequestSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Enter a valid email address.').max(254),
  password: PasswordSchema,
  timezone: TimezoneSchema.optional(),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(254),
  password: z.string().min(1, 'Password is required.').max(128),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const VerifyEmailRequestSchema = z.object({
  token: z.string().trim().min(16).max(256),
});
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequestSchema>;

export const ForgotPasswordRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(254),
});
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequestSchema>;

export const ResetPasswordRequestSchema = z.object({
  token: z.string().trim().min(16).max(256),
  newPassword: PasswordSchema,
});
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequestSchema>;

export const UpdateProfileRequestSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  timezone: TimezoneSchema,
});
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const UpdatePreferencesRequestSchema = UserPreferencesSchema.partial();
export type UpdatePreferencesRequest = z.infer<typeof UpdatePreferencesRequestSchema>;

export const ChangePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(128),
  newPassword: PasswordSchema,
});
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;

export const UpdateWorkspaceRequestSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters.').max(80),
  timezone: TimezoneSchema,
  completeOnboarding: z.boolean().optional(),
});
export type UpdateWorkspaceRequest = z.infer<typeof UpdateWorkspaceRequestSchema>;

export const CsrfResponseSchema = z.object({
  data: z.object({
    csrfToken: z.string().min(1),
  }),
});
export type CsrfResponse = z.infer<typeof CsrfResponseSchema>;

export const SessionResponseSchema = z.object({
  data: z.object({
    user: UserDtoSchema.nullable(),
    workspace: WorkspaceDtoSchema.nullable(),
    csrfToken: z.string().min(1),
  }),
});
export type SessionResponse = z.infer<typeof SessionResponseSchema>;

export const AuthMessageResponseSchema = z.object({
  data: z.object({
    message: z.string().min(1),
  }),
});
export type AuthMessageResponse = z.infer<typeof AuthMessageResponseSchema>;

export const SessionsListResponseSchema = z.object({
  data: z.object({
    sessions: z.array(SessionInfoDtoSchema),
  }),
});
export type SessionsListResponse = z.infer<typeof SessionsListResponseSchema>;
