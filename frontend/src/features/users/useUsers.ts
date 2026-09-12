import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import type {
  UserDetails,
  UserQuery,
  CreateUserDto,
  UpdateUserDto,
  ProvisionAccountDto,
  PaginatedResult,
} from '../../types';

export function useUsers(query: UserQuery = {}) {
  return useQuery<PaginatedResult<UserDetails>>({
    queryKey: ['users', query],
    queryFn: () => apiClient.get('/users', { params: query }),
  });
}

export function useUser(id?: string | null) {
  return useQuery<UserDetails>({
    queryKey: ['users', id],
    queryFn: () => apiClient.get(`/users/${id}`),
    enabled: !!id,
  });
}

export function useInstructors() {
  return useQuery<{ id: string; name: string; email: string }[]>({
    queryKey: ['instructors'],
    queryFn: async () => {
      const res = await apiClient.get<PaginatedResult<UserDetails>, PaginatedResult<UserDetails>>(
        '/users',
        {
          params: { role: 'INSTRUCTOR', isActive: true, limit: 100 },
        },
      );
      return (res.data || []).map((u) => ({
        id: u.id,
        name: `${u.firstName} ${u.lastName}`.trim(),
        email: u.email,
      }));
    },
    staleTime: 60 * 1000,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation<UserDetails, Error, CreateUserDto>({
    mutationFn: (data: CreateUserDto) => apiClient.post<UserDetails, UserDetails>('/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['instructors'] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation<UserDetails, Error, { id: string; data: UpdateUserDto }>({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserDto }) =>
      apiClient.patch<UserDetails, UserDetails>(`/users/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['users', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['instructors'] });
    },
  });
}

export function useToggleUserStatus() {
  const queryClient = useQueryClient();
  return useMutation<UserDetails, Error, string>({
    mutationFn: (id: string) => apiClient.patch<UserDetails, UserDetails>(`/users/${id}/status`),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['users', id] });
      queryClient.invalidateQueries({ queryKey: ['instructors'] });
    },
  });
}

export function useProvisionStudentAccount() {
  const queryClient = useQueryClient();
  return useMutation<any, Error, { studentId: string; data: ProvisionAccountDto }>({
    mutationFn: ({ studentId, data }) =>
      apiClient.post(`/students/${studentId}/account`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}
