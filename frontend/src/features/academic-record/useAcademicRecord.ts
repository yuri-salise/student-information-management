import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import type { AcademicRecord } from '../../types';

export function useAcademicRecord(studentId?: string | null) {
  return useQuery<AcademicRecord>({
    queryKey: ['academic-record', studentId],
    queryFn: () =>
      apiClient.get<AcademicRecord, AcademicRecord>(
        `/students/${studentId}/academic-record`,
      ),
    enabled: !!studentId,
  });
}
