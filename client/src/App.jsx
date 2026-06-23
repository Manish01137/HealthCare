import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';

// Patient
import PatientDashboard from './pages/patient/PatientDashboard';
import FindDoctorsPage from './pages/patient/FindDoctorsPage';
import SymptomCheckerPage from './pages/patient/SymptomCheckerPage';
import BookAppointmentPage from './pages/patient/BookAppointmentPage';
import RemindersPage from './pages/patient/RemindersPage';
import HealthHistoryPage from './pages/patient/HealthHistoryPage';

// Doctor
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import ManageAvailabilityPage from './pages/doctor/ManageAvailabilityPage';
import AppointmentDetailPage from './pages/doctor/AppointmentDetailPage';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import DoctorVerificationPage from './pages/admin/DoctorVerificationPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />

        {/* Patient */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute roles={['patient']}>
              <PatientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctors"
          element={
            <ProtectedRoute roles={['patient']}>
              <FindDoctorsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/symptoms"
          element={
            <ProtectedRoute roles={['patient']}>
              <SymptomCheckerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/book/:doctorId"
          element={
            <ProtectedRoute roles={['patient']}>
              <BookAppointmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reminders"
          element={
            <ProtectedRoute roles={['patient']}>
              <RemindersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute roles={['patient']}>
              <HealthHistoryPage />
            </ProtectedRoute>
          }
        />

        {/* Doctor */}
        <Route
          path="/doctor"
          element={
            <ProtectedRoute roles={['doctor']}>
              <DoctorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/availability"
          element={
            <ProtectedRoute roles={['doctor']}>
              <ManageAvailabilityPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/appointments/:id"
          element={
            <ProtectedRoute roles={['doctor']}>
              <AppointmentDetailPage />
            </ProtectedRoute>
          }
        />

        {/* Admin */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/verify"
          element={
            <ProtectedRoute roles={['admin']}>
              <DoctorVerificationPage />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}
