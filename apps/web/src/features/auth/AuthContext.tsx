import { useCallback, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { SessionResponse, UserDto, WorkspaceDto } from '@devflow/contracts';
import { apiFetch, setCsrfToken } from '../../shared/api/client';
import { AUTH_SESSION_QUERY_KEY, AuthContext } from './authContextDef';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const sessionQuery = useQuery({
    queryKey: AUTH_SESSION_QUERY_KEY,
    queryFn: async () => {
      const response = await apiFetch<SessionResponse>('/auth/session');
      setCsrfToken(response.data.csrfToken);
      return response.data;
    },
    retry: false,
    staleTime: 60_000,
  });

  const setSessionData = useCallback(
    (data: { user: UserDto | null; workspace: WorkspaceDto | null; csrfToken: string }) => {
      setCsrfToken(data.csrfToken);
      queryClient.setQueryData(AUTH_SESSION_QUERY_KEY, data);
    },
    [queryClient],
  );

  const refreshSession = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: AUTH_SESSION_QUERY_KEY });
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } finally {
      setCsrfToken(null);
      queryClient.clear();
      await queryClient.refetchQueries({ queryKey: AUTH_SESSION_QUERY_KEY });
    }
  }, [queryClient]);

  const user = sessionQuery.data?.user ?? null;
  const workspace = sessionQuery.data?.workspace ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        workspace,
        isLoading: sessionQuery.isLoading,
        isAuthenticated: user !== null && workspace !== null,
        setSessionData,
        refreshSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
