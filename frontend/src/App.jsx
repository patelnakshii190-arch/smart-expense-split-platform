import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CreateGroupModal from './components/CreateGroupModal';
import JoinGroupModal from './components/JoinGroupModal';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import GroupDetailPage from './pages/GroupDetailPage';
import NotFoundPage from './pages/NotFoundPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  const { user } = useAuth();
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isJoinGroupOpen, setIsJoinGroupOpen] = useState(false);
  const [initialJoinCode, setInitialJoinCode] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Check URL query parameters for shareable join links (?joinCode=XXXXXX)
    const params = new URLSearchParams(location.search);
    const code = params.get('joinCode');
    if (code) {
      setInitialJoinCode(code);
      setIsJoinGroupOpen(true);
    }
  }, [location]);

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {!isAuthPage && user && (
        <Navbar
          onOpenCreateGroup={() => setIsCreateGroupOpen(true)}
          onOpenJoinGroup={() => {
            setInitialJoinCode('');
            setIsJoinGroupOpen(true);
          }}
        />
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage
                  onOpenCreateGroup={() => setIsCreateGroupOpen(true)}
                  onOpenJoinGroup={() => {
                    setInitialJoinCode('');
                    setIsJoinGroupOpen(true);
                  }}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/group/:groupId"
            element={
              <ProtectedRoute>
                <GroupDetailPage />
              </ProtectedRoute>
            }
          />
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </main>

      {!isAuthPage && <Footer />}

      {/* Global Modals */}
      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
        onGroupCreated={() => {
          setIsCreateGroupOpen(false);
          window.location.reload();
        }}
      />

      <JoinGroupModal
        isOpen={isJoinGroupOpen}
        initialCode={initialJoinCode}
        onClose={() => setIsJoinGroupOpen(false)}
        onGroupJoined={(group) => {
          setIsJoinGroupOpen(false);
          if (group && group.id) {
            navigate(`/group/${group.id}`);
          } else {
            window.location.reload();
          }
        }}
      />
    </div>
  );
}
