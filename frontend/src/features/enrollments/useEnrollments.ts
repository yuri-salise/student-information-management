import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import type {
  Enrollment,
  EnrollmentQuery,
  CreateEnrollmentDto,
  UpdateEnrollmentDto,
  BulkEnrollmentDto,
  BulkEnrollmentResult,
  PaginatedResult,
} from '../../types';

export function useEnrollments(query: EnrollmentQuery = {}, enabled = true) {
  return useQuery<PaginatedResult<Enrollment>>({
    queryKey: ['enrollments', query],
    queryFn: () =>
      apiClient.get<PaginatedResult<Enrollment>, PaginatedResult<Enrollment>>('/enrollments', {
        params: query,
      }),
    enabled,
  });
}

export function useEnrollment(id?: string | null) {
  return useQuery<Enrollment>({
    queryKey: ['enrollments', id],
    queryFn: () => apiClient.get<Enrollment, Enrollment>(`/enrollments/${id}`),
    enabled: !!id,
  });
}

export function useCreateEnrollment() {
  const queryClient = useQueryClient();
  return useMutation<Enrollment, Error, CreateEnrollmentDto>({
    mutationFn: (data: CreateEnrollmentDto) =>
      apiClient.post<Enrollment, Enrollment>('/enrollments', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['academic-record'] });
    },
  });
}

export function useUpdateEnrollment() {
  const queryClient = useQueryClient();
  return useMutation<Enrollment, Error, { id: string; data: UpdateEnrollmentDto }>({
    mutationFn: ({ id, data }: { id: string; data: UpdateEnrollmentDto }) =>
      apiClient.patch<Enrollment, Enrollment>(`/enrollments/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['enrollments', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['academic-record'] });
    },
  });
}

export function useDeleteEnrollment() {
  const queryClient = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (id: string) =>
      apiClient.delete<{ message: string }, { message: string }>(`/enrollments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['academic-record'] });
    },
  });
}

export function useBulkEnrollment() {
  const queryClient = useQueryClient();
  return useMutation<BulkEnrollmentResult, Error, BulkEnrollmentDto>({
    mutationFn: (data: BulkEnrollmentDto) =>
      apiClient.post<BulkEnrollmentResult, BulkEnrollmentResult>('/enrollments/bulk', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['academic-record'] });
    },
  });
}
