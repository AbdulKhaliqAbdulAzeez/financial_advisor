// ============================================================
//  App.tsx — Root application with routing, auth + persistent profile
// ============================================================

import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import './index.css';
import { ChatIntake } from './components/ChatIntake';
import { Dashboard } from './components/Dashboard';
import { PostIntakeChat } from './components/PostIntakeChat';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { NotFoundPage } from './components/NotFoundPage';
import { LoginPage } from './components/auth/LoginPage';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useProfileState } from './hooks/useProfileState';

function AppRoutes() {
  const { isAuthenticated, user, logout } = useAuth();
  const { profile, isDone, setProfile, clearProfile } = useProfileState(user?.id ?? 'guest');
  const navigate = useNavigate();

  // If user has a completed profile, jump straight to dashboard on first load
  useEffect(() => {
    if (isAuthenticated && isDone && profile) {
      // Only auto-redirect when sitting on /intake — not on other pages
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChatComplete = (completed: Parameters<typeof setProfile>[0]) => {
    setProfile(completed);
    navigate('/dashboard');
  };

  const handleReset = () => {
    clearProfile();
    navigate('/intake');
  };

  return (
    <Routes>
      {/* Public home */}
      <Route path="/" element={<LandingPage />} />

      {/* Auth */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />

      {/* Protected intake */}
      <Route
        path="/intake"
        element={
          !isAuthenticated
            ? <Navigate to="/login" replace />
            : isDone && profile
              ? <Navigate to="/dashboard" replace />
              : (
                <ErrorBoundary>
                  <ChatIntake onComplete={handleChatComplete} onLogout={logout} userId={user?.id ?? 'guest'} />
                </ErrorBoundary>
              )
        }
      />

      {/* Protected dashboard */}
      <Route
        path="/dashboard"
        element={
          !isAuthenticated
            ? <Navigate to="/login" replace />
            : profile
              ? (
                <ErrorBoundary onRetry={() => navigate('/dashboard')}>
                  <Dashboard profile={profile} onReset={handleReset} onLogout={logout} />
                </ErrorBoundary>
              )
              : <Navigate to="/intake" replace />
        }
      />

      {/* Protected post-intake AI chat */}
      <Route
        path="/chat"
        element={
          !isAuthenticated
            ? <Navigate to="/login" replace />
            : profile
              ? (
                <ErrorBoundary>
                  <PostIntakeChat profile={profile} />
                </ErrorBoundary>
              )
              : <Navigate to="/intake" replace />
        }
      />

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
