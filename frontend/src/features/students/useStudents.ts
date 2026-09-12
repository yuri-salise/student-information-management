import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import type {
  Student,
  StudentQuery,
  CreateStudentDto,
  UpdateStudentDto,
  PaginatedResult,
  Program,
  AcademicRecord,
} from '../../types';

export function useStudents(query: StudentQuery = {}) {
  return useQuery<PaginatedResult<Student>>({
    queryKey: ['students', query],
    queryFn: () => apiClient.get('/students', { params: query }),
  });
}

export function useStudent(id?: string | null) {
  return useQuery<Student>({
    queryKey: ['students', id],
    queryFn: () => apiClient.get(`/students/${id}`),
    enabled: !!id,
  });
}

export function useStudentAcademicRecord(studentId?: string | null) {
  return useQuery<AcademicRecord | null>({
    queryKey: ['students', studentId, 'academic-record'],
    queryFn: async () => {
      if (!studentId) return null;
      try {
        return await apiClient.get<AcademicRecord, AcademicRecord>(
          `/students/${studentId}/academic-record`,
        );
      } catch {
        return null;
      }
    },
    enabled: !!studentId,
  });
}

export function usePrograms() {
  return useQuery<Program[]>({
    queryKey: ['programs'],
    queryFn: () => apiClient.get('/programs'),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateStudent() {
  const queryClient = useQueryClient();
  return useMutation<Student, Error, CreateStudentDto>({
    mutationFn: (data: CreateStudentDto) =>
      apiClient.post<Student, Student>('/students', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateStudent() {
  const queryClient = useQueryClient();
  return useMutation<Student, Error, { id: string; data: UpdateStudentDto }>({
    mutationFn: ({ id, data }: { id: string; data: UpdateStudentDto }) =>
      apiClient.patch<Student, Student>(`/students/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['students', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteStudent() {
  const queryClient = useQueryClient();
  return useMutation<{ message: string; action?: string }, Error, string>({
    mutationFn: (id: string) =>
      apiClient.delete<{ message: string; action?: string }, { message: string; action?: string }>(
        `/students/${id}`,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
