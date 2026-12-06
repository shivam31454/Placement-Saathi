import React, { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import useAuthStore from './store/useAuthStore';
import LoadingSpinner from './components/ui/LoadingSpinner';

// Lazy load all page components for better performance
const Login = lazy(() => import('./pages/auth/Login'));
const Signup = lazy(() => import('./pages/auth/Signup'));
const Dashboard = lazy(() => import('./pages/student/Dashboard'));
const TestInstructions = lazy(() => import('./pages/student/TestInstructions'));
const LiveTest = lazy(() => import('./pages/student/LiveTest'));
const TestResult = lazy(() => import('./pages/student/TestResult'));
const ResumeScan = lazy(() => import('./pages/student/ResumeScan'));
const StudyRoadmap = lazy(() => import('./pages/student/StudyRoadmap'));
const InterviewExperiences = lazy(() => import('./pages/student/InterviewExperiences'));
const AIMockInterview = lazy(() => import('./pages/student/AIMockInterview'));
const LearningDashboard = lazy(() => import('./pages/learning/LearningDashboard'));
const SubjectView = lazy(() => import('./pages/learning/SubjectView'));
const PracticeArena = lazy(() => import('./pages/learning/PracticeArena'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const DesignSystem = lazy(() => import('./pages/DesignSystem'));

const AIChatWidget = lazy(() => import('./components/chat/AIChatWidget'));
const ThemeToggle = lazy(() => import('./components/ui/ThemeToggle'));

// Admin Components
const AdminLayout = lazy(() => import('./components/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const StudentManagement = lazy(() => import('./pages/admin/StudentManagement'));
const StudentPerformance = lazy(() => import('./pages/admin/StudentPerformance'));
const AddTest = lazy(() => import('./pages/admin/AddTest'));
const ManageTests = lazy(() => import('./pages/admin/ManageTests'));

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return <div className="flex h-screen items-center justify-center">Loading...</div>;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    // specific redirect based on role
    if (user?.role === 'admin') {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};



function App() {
  const { loadUser } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    const isLight = localStorage.getItem('theme') === 'light';
    if (isLight) {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  }, []);

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Student Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/test/:id/instructions"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <TestInstructions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/test/:id/live"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <LiveTest />
            </ProtectedRoute>
          }
        />
        <Route
          path="/test/result/:id"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <TestResult />
            </ProtectedRoute>
          }
        />
        <Route
          path="/scan-resume"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <ResumeScan />
            </ProtectedRoute>
          }
        />
        <Route
          path="/experiences"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <InterviewExperiences />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mock-interview"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <AIMockInterview />
            </ProtectedRoute>
          }
        />

        {/* Learning & Practice Routes */}
        <Route
          path="/learning"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <LearningDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learning/:subjectId"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <SubjectView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/practice/:topicId"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <PracticeArena />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="students" element={<StudentManagement />} />
          <Route path="student/:id" element={<StudentPerformance />} />
          <Route path="manage-tests" element={<ManageTests />} />
          <Route path="add-test" element={<AddTest />} />
        </Route>

        {/* Landing Page */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/design-system" element={<DesignSystem />} />
      </Routes>
    </AnimatePresence>
  );
}

function GlobalOverlays() {
  const location = useLocation();
  const isLanding = location.pathname === '/';

  return (
    <>
      <AIChatWidget />
      {!isLanding && <ThemeToggle />}
    </>
  );
}

function AppWrapper() {
  return (
    <Router>
      <Suspense fallback={<LoadingSpinner />}>
        <App />
        <GlobalOverlays />
      </Suspense>
    </Router>
  );
}

export default AppWrapper;
