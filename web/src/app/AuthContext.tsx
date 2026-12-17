import React, { createContext, useContext } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Account } from '../api/contracts/e1';
import { authApi } from '../api/e4';

interface AuthContextValue {
  account: Account | null;
  isLoading: boolean;
  refetchSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const qc = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        return await authApi.me();
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const refetchSession = async () => {
    await refetch();
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      qc.setQueryData(['auth', 'me'], null);
      qc.clear();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        account: data ?? null,
        isLoading,
        refetchSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
