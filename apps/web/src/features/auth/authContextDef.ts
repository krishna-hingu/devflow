import { createContext, useContext } from 'react';
import type { UserDto, WorkspaceDto } from '@devflow/contracts';

export const AUTH_SESSION_QUERY_KEY = ['auth', 'session'] as const;

export interface AuthContextValue {
  user: UserDto | null;
  workspace: WorkspaceDto | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setSessionData: (data: {
    user: UserDto | null;
    workspace: WorkspaceDto | null;
    csrfToken: string;
  }) => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
