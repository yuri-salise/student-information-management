import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import type {
  Program,
  ProgramQuery,
  CreateProgramDto,
  UpdateProgramDto,
} from '../../types';

export function usePrograms(query?: ProgramQuery) {
  return useQuery<Program[]>({
    queryKey: ['programs', query],
    queryFn: () => apiClient.get<Program[], Program[]>('/programs', { params: query }),
  });
}

export function useProgram(id?: string | null) {
  return useQuery<Program>({
    queryKey: ['programs', id],
    queryFn: () => apiClient.get<Program, Program>(`/programs/${id}`),
    enabled: !!id,
  });
}

export function useCreateProgram() {
  const queryClient = useQueryClient();
  return useMutation<Program, Error, CreateProgramDto>({
    mutationFn: (data: CreateProgramDto) =>
      apiClient.post<Program, Program>('/programs', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateProgram() {
  const queryClient = useQueryClient();
  return useMutation<Program, Error, { id: string; data: UpdateProgramDto }>({
    mutationFn: ({ id, data }: { id: string; data: UpdateProgramDto }) =>
      apiClient.patch<Program, Program>(`/programs/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      queryClient.invalidateQueries({ queryKey: ['programs', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteProgram() {
  const queryClient = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (id: string) =>
      apiClient.delete<{ message: string }, { message: string }>(`/programs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

/** Every department that runs a program, plus the one already in use on a record. */
export function useDepartments(current?: string): string[] {
  const { data = [] } = usePrograms();
  return [...new Set([...data.map((p) => p.department ?? ''), current ?? ''])]
    .filter(Boolean)
    .sort();
}
