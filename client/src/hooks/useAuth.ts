import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

export function useAuth() {
  const { data: user, isLoading } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: authApi.me,
    staleTime: Infinity,
    retry: false,
  });
  return { user, isLoading, isAuthenticated: !!user };
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (creds: { username: string; password: string }) =>
      authApi.login(creds.username, creds.password),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...AUTH_QUERY_KEY] }),
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (creds: { username: string; password: string }) =>
      authApi.register(creds.username, creds.password),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...AUTH_QUERY_KEY] }),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...AUTH_QUERY_KEY] }),
  });
}
