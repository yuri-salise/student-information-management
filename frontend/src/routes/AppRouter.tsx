import type { FC } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleGuard } from './RoleGuard';
import { AppShell } from '../layouts/AppShell';
import { LoginPage } from '../features/auth/LoginPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { StudentsPage } from '../features/students/StudentsPage';
import { ProgramsPage } from '../features/programs/ProgramsPage';
import { CoursesPage } from '../features/courses/CoursesPage';
import { TermsPage } from '../features/terms/TermsPage';
import { PlaceholderPage } from './PlaceholderPage';
import { NotFoundPage } from './NotFoundPage';
import {
  Layers,
  ClipboardList,
  Award,
  FileText,
} from 'lucide-react';

export const AppRouter: FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected Application Routes */}
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          
          <Route path="/dashboard" element={<DashboardPage />} />

          <Route
            path="/students"
            element={
              <RoleGuard allowedRoles={['ADMIN', 'REGISTRAR', 'INSTRUCTOR']}>
                <StudentsPage />
              </RoleGuard>
            }
          />

          <Route path="/programs" element={<ProgramsPage />} />

          <Route path="/courses" element={<CoursesPage />} />

          <Route path="/terms" element={<TermsPage />} />

          <Route
            path="/offerings"
            element={
              <PlaceholderPage
                title="Course Offerings"
                subtitle="Term course sections, instructors, schedules, and capacity"
                icon={Layers}
                taskReference="Task 9"
              />
            }
          />

          <Route
            path="/enrollments"
            element={
              <PlaceholderPage
                title="Enrollments"
                subtitle="Student registrations and class rosters"
                icon={ClipboardList}
                taskReference="Task 9"
              />
            }
          />

          <Route
            path="/grades"
            element={
              <PlaceholderPage
                title="Grades"
                subtitle="Course grade submissions, status tracking, and evaluations"
                icon={Award}
                taskReference="Task 10"
              />
            }
          />

          <Route
            path="/academic-record"
            element={
              <RoleGuard allowedRoles={['STUDENT', 'ADMIN', 'REGISTRAR']}>
                <PlaceholderPage
                  title="Academic Record"
                  subtitle="Official transcripts, earned credits, and GPA calculation"
                  icon={FileText}
                  taskReference="Task 10"
                  allowedRoles={['STUDENT', 'ADMIN', 'REGISTRAR']}
                />
              </RoleGuard>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Global Fallback 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
};
