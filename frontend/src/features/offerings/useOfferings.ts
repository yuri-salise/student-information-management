import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import type {
  CourseOffering,
  CourseOfferingDetail,
  CourseOfferingQuery,
  CreateCourseOfferingDto,
  UpdateCourseOfferingDto,
  PaginatedResult,
} from '../../types';

export function useOfferings(query: CourseOfferingQuery = {}, enabled = true) {
  return useQuery<PaginatedResult<CourseOffering>>({
    queryKey: ['course-offerings', query],
    queryFn: () =>
      apiClient.get<PaginatedResult<CourseOffering>, PaginatedResult<CourseOffering>>(
        '/course-offerings',
        { params: query },
      ),
    enabled,
  });
}

export function useOffering(id?: string | null) {
  return useQuery<CourseOfferingDetail>({
    queryKey: ['course-offerings', id],
    queryFn: () =>
      apiClient.get<CourseOfferingDetail, CourseOfferingDetail>(`/course-offerings/${id}`),
    enabled: !!id,
  });
}

export function useCreateOffering() {
  const queryClient = useQueryClient();
  return useMutation<CourseOffering, Error, CreateCourseOfferingDto>({
    mutationFn: (data: CreateCourseOfferingDto) =>
      apiClient.post<CourseOffering, CourseOffering>('/course-offerings', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['academic-record'] });
    },
  });
}

export function useUpdateOffering() {
  const queryClient = useQueryClient();
  return useMutation<CourseOffering, Error, { id: string; data: UpdateCourseOfferingDto }>({
    mutationFn: ({ id, data }: { id: string; data: UpdateCourseOfferingDto }) =>
      apiClient.patch<CourseOffering, CourseOffering>(`/course-offerings/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      queryClient.invalidateQueries({ queryKey: ['course-offerings', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['academic-record'] });
    },
  });
}

export function useDeleteOffering() {
  const queryClient = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (id: string) =>
      apiClient.delete<{ message: string }, { message: string }>(`/course-offerings/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-offerings'] });
      queryClient.invalidateQueries({ queryKey: ['enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['academic-record'] });
    },
  });
}
