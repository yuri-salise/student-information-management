import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import type {
  Course,
  CourseQuery,
  CreateCourseDto,
  UpdateCourseDto,
  PaginatedResult,
} from '../../types';

export function useCourses(query: CourseQuery = {}) {
  return useQuery<PaginatedResult<Course>>({
    queryKey: ['courses', query],
    queryFn: () => apiClient.get<PaginatedResult<Course>, PaginatedResult<Course>>('/courses', { params: query }),
  });
}

export function useCourse(id?: string | null) {
  return useQuery<Course>({
    queryKey: ['courses', id],
    queryFn: () => apiClient.get<Course, Course>(`/courses/${id}`),
    enabled: !!id,
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  return useMutation<Course, Error, CreateCourseDto>({
    mutationFn: (data: CreateCourseDto) =>
      apiClient.post<Course, Course>('/courses', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateCourse() {
  const queryClient = useQueryClient();
  return useMutation<Course, Error, { id: string; data: UpdateCourseDto }>({
    mutationFn: ({ id, data }: { id: string; data: UpdateCourseDto }) =>
      apiClient.patch<Course, Course>(`/courses/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['courses', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (id: string) =>
      apiClient.delete<{ message: string }, { message: string }>(`/courses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
