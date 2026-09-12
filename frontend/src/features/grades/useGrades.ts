import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import type {
  Grade,
  GradeQuery,
  CreateGradeDto,
  UpdateGradeDto,
  PaginatedResult,
} from '../../types';

export function useGrades(query: GradeQuery = {}) {
  return useQuery<PaginatedResult<Grade>>({
    queryKey: ['grades', query],
    queryFn: () =>
      apiClient.get<PaginatedResult<Grade>, PaginatedResult<Grade>>('/grades', {
        params: query,
      }),
  });
}

export function useGrade(id?: string | null) {
  return useQuery<Grade>({
    queryKey: ['grades', id],
    queryFn: () => apiClient.get<Grade, Grade>(`/grades/${id}`),
    enabled: !!id,
  });
}

export function useCreateGrade() {
  const queryClient = useQueryClient();
  return useMutation<Grade, Error, CreateGradeDto>({
    mutationFn: (data: CreateGradeDto) =>
      apiClient.post<Grade, Grade>('/grades', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grades'] });
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      queryClient.invalidateQueries({ queryKey: ['academic-record'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateGrade() {
  const queryClient = useQueryClient();
  return useMutation<Grade, Error, { id: string; data: UpdateGradeDto }>({
    mutationFn: ({ id, data }: { id: string; data: UpdateGradeDto }) =>
      apiClient.patch<Grade, Grade>(`/grades/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['grades'] });
      queryClient.invalidateQueries({ queryKey: ['grades', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      queryClient.invalidateQueries({ queryKey: ['academic-record'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
