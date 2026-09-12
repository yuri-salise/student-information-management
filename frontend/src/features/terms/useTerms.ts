import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import type {
  AcademicTerm,
  CreateAcademicTermDto,
  UpdateAcademicTermDto,
} from '../../types';

export function useTerms() {
  return useQuery<AcademicTerm[]>({
    queryKey: ['academic-terms'],
    queryFn: () => apiClient.get<AcademicTerm[], AcademicTerm[]>('/academic-terms'),
  });
}

export function useCurrentTerm() {
  return useQuery<AcademicTerm | null>({
    queryKey: ['academic-terms', 'current'],
    queryFn: async () => {
      try {
        return await apiClient.get<AcademicTerm, AcademicTerm>('/academic-terms/current');
      } catch (err: any) {
        if (err?.statusCode === 404) return null;
        throw err;
      }
    },
  });
}

export function useTerm(id?: string | null) {
  return useQuery<AcademicTerm>({
    queryKey: ['academic-terms', id],
    queryFn: () => apiClient.get<AcademicTerm, AcademicTerm>(`/academic-terms/${id}`),
    enabled: !!id,
  });
}

export function useCreateTerm() {
  const queryClient = useQueryClient();
  return useMutation<AcademicTerm, Error, CreateAcademicTermDto>({
    mutationFn: (data: CreateAcademicTermDto) =>
      apiClient.post<AcademicTerm, AcademicTerm>('/academic-terms', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-terms'] });
      queryClient.invalidateQueries({ queryKey: ['academic-terms', 'current'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateTerm() {
  const queryClient = useQueryClient();
  return useMutation<AcademicTerm, Error, { id: string; data: UpdateAcademicTermDto }>({
    mutationFn: ({ id, data }: { id: string; data: UpdateAcademicTermDto }) =>
      apiClient.patch<AcademicTerm, AcademicTerm>(`/academic-terms/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['academic-terms'] });
      queryClient.invalidateQueries({ queryKey: ['academic-terms', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['academic-terms', 'current'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteTerm() {
  const queryClient = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (id: string) =>
      apiClient.delete<{ message: string }, { message: string }>(`/academic-terms/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-terms'] });
      queryClient.invalidateQueries({ queryKey: ['academic-terms', 'current'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
