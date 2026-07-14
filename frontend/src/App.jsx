import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Rooms from './pages/Rooms';
import RoomForm from './pages/RoomForm';
import RoomDetails from './pages/RoomDetails';
import Vacancies from './pages/Vacancies';
import CalendarView from './pages/CalendarView';
import Documents from './pages/Documents';
import Students from './pages/Students';
import StudentForm from './pages/StudentForm';
import AdmissionWizard from './pages/AdmissionWizard';
import PastStudents from './pages/PastStudents';
import Fees from './pages/Fees';
import Settings from './pages/Settings';
import Backups from './pages/Backups';
import Reports from './pages/Reports';
import Diagnostics from './pages/Diagnostics';
import SetupWizard from './pages/SetupWizard';

import ErrorBoundary from './components/ErrorBoundary';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { checkingSetup, setupRequired } = useAuth();

  if (checkingSetup) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#0F172A',
        color: '#F8FAFC',
        fontFamily: 'Inter, sans-serif'
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '4px solid #334155',
          borderTop: '4px solid #3B82F6',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          marginBottom: '1rem'
        }} />
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
        <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>Verifying system integrity...</p>
      </div>
    );
  }

  // If database setup is required, block all normal routing and force Setup Wizard
  if (setupRequired) {
    return (
      <ErrorBoundary>
        <Routes>
          <Route path="/setup" element={<SetupWizard />} />
          <Route path="*" element={<Navigate to="/setup" replace />} />
        </Routes>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <Routes>
        {/* Public route */}
        <Route path="/login" element={<Login />} />
        <Route path="/setup" element={<SetupWizard />} />

        {/* Protected routes wrapped in Layout */}
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          {/* Dashboard - All Roles */}
          <Route element={<ProtectedRoute allowedRoles={['Owner', 'Manager', 'Accountant', 'Receptionist']} />}>
            <Route path="/dashboard" element={<Dashboard />} />
          </Route>

          {/* Core Hostel Ops - Owner, Manager, Receptionist */}
          <Route element={<ProtectedRoute allowedRoles={['Owner', 'Manager', 'Receptionist']} />}>
            <Route path="/rooms" element={<Rooms />} />
            <Route path="/rooms/new" element={<RoomForm />} />
            <Route path="/rooms/:id" element={<RoomDetails />} />
            <Route path="/rooms/:id/edit" element={<RoomForm />} />
            <Route path="/vacancies" element={<Vacancies />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/students" element={<Students />} />
            <Route path="/students/new" element={<AdmissionWizard />} />
            <Route path="/students/:id/edit" element={<StudentForm />} />
            <Route path="/past-students" element={<PastStudents />} />
          </Route>

          {/* Calendar - Owner, Manager, Receptionist, Accountant */}
          <Route element={<ProtectedRoute allowedRoles={['Owner', 'Manager', 'Receptionist', 'Accountant']} />}>
            <Route path="/calendar" element={<CalendarView />} />
          </Route>

          {/* Finance - Owner, Accountant */}
          <Route element={<ProtectedRoute allowedRoles={['Owner', 'Accountant']} />}>
            <Route path="/fees" element={<Fees />} />
          </Route>

          {/* Reports - Owner, Manager, Accountant */}
          <Route element={<ProtectedRoute allowedRoles={['Owner', 'Manager', 'Accountant']} />}>
            <Route path="/reports" element={<Reports />} />
          </Route>

          {/* Admin/Owner Only */}
          <Route element={<ProtectedRoute allowedRoles={['Owner']} />}>
            <Route path="/settings" element={<Settings />} />
            <Route path="/backups" element={<Backups />} />
            <Route path="/diagnostics" element={<Diagnostics />} />
          </Route>
        </Route>

        {/* Default redirect */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}
