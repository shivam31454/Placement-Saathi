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
const DesignSystem = import.meta.env.DEV ? lazy(() => import('./pages/DesignSystem')) : null;
const Licenses = lazy(() => import('./pages/Licenses'));
const NotFound = lazy(() => import('./pages/NotFound'));

const AIChatWidget = lazy(() => import('./components/chat/AIChatWidget'));
const StudentLayout = lazy(() => import('./components/layout/StudentLayout'));

// Admin Components
const AdminLayout = lazy(() => import('./components/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const StudentManagement = lazy(() => import('./pages/admin/StudentManagement'));
const StudentPerformance = lazy(() => import('./pages/admin/StudentPerformance'));
const AddTest = lazy(() => import('./pages/admin/AddTest'));
const ManageTests = lazy(() => import('./pages/admin/ManageTests'));

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return <LoadingSpinner fullScreen message="Checking session..." />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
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

        {/* Standalone Student Routes */}
        <Route
          path="/test/:id/live"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <LiveTest />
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

        {/* Student & Learning Routes wrapped in StudentLayout */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/test/:id/instructions" element={<TestInstructions />} />
          <Route path="/test/result/:id" element={<TestResult />} />
          <Route path="/scan-resume" element={<ResumeScan />} />
          <Route path="/roadmap" element={<StudyRoadmap />} />
          <Route path="/experiences" element={<InterviewExperiences />} />
          <Route path="/learning" element={<LearningDashboard />} />
          <Route path="/learning/:subjectId" element={<SubjectView />} />
          <Route path="/practice/:topicId" element={<PracticeArena />} />
        </Route>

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

        {/* Public & Design System Routes */}
        <Route path="/" element={<LandingPage />} />
        {import.meta.env.DEV && <Route path="/design-system" element={<DesignSystem />} />}
        <Route path="/licenses" element={<Licenses />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
}

function AppWrapper() {
  return (
    <Router>
      <Suspense fallback={<LoadingSpinner />}>
        <App />
        <AIChatWidget />
      </Suspense>
    </Router>
  );
}

export default AppWrapper;
