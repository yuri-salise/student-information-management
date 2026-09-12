import type { FC } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleGuard } from './RoleGuard';
import { AppShell } from '../layouts/AppShell';
import { LoginPage } from '../features/auth/LoginPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { StudentsPage } from '../features/students/StudentsPage';
import { UsersPage } from '../features/users/UsersPage';
import { ProgramsPage } from '../features/programs/ProgramsPage';
import { CoursesPage } from '../features/courses/CoursesPage';
import { TermsPage } from '../features/terms/TermsPage';
import { OfferingsPage } from '../features/offerings/OfferingsPage';
import { EnrollmentsPage } from '../features/enrollments/EnrollmentsPage';
import { GradesPage } from '../features/grades/GradesPage';
import { AcademicRecordPage } from '../features/academic-record/AcademicRecordPage';
import { NotFoundPage } from './NotFoundPage';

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

          <Route
            path="/users"
            element={
              <RoleGuard allowedRoles={['ADMIN', 'REGISTRAR']}>
                <UsersPage />
              </RoleGuard>
            }
          />

          <Route path="/programs" element={<ProgramsPage />} />

          <Route path="/courses" element={<CoursesPage />} />

          <Route path="/terms" element={<TermsPage />} />

          <Route path="/offerings" element={<OfferingsPage />} />

          <Route path="/enrollments" element={<EnrollmentsPage />} />

          <Route path="/grades" element={<GradesPage />} />
 
           <Route
             path="/academic-record"
             element={
               <RoleGuard allowedRoles={['STUDENT', 'ADMIN', 'REGISTRAR', 'INSTRUCTOR']}>
                 <AcademicRecordPage />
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
