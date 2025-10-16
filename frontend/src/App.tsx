import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Footer from './components/Layout/Footer';
import Header from './components/Layout/Header';
import FeedbackPage from './components/public/FeedbackCheck';
import AdminPage from './pages/Admin/AdminPage';
import HomePage from './pages/HomePage';
import NotFound from './pages/NotFound';
import ReportDetails from './components/Admin/ReportDetail';
import Settings from './pages/Settings';
import ReportList from './components/Admin/ReportList';
import OfficerDashboard from './pages/OfficerDashboard';
import ManageUsers from './pages/Admin/ManageUsers';
import CategoriesConfig from './pages/Admin/CategoriesConfig';
import Analytics from './pages/Admin/Analytics';
import SystemMonitoring from './pages/Admin/SystemMonitoring';
import Login from './pages/Login';
import ProtectedRoute from './components/Common/ProtectedRoute';
import { getUserSession } from './components/Common/auth';
import CaseAction from './components/Admin/CaseAction';
import OfficerLayout from './pages/OfficerLayout';

const AppContent: React.FC<{
  loggedInOfficer: string | null;
  setLoggedInOfficer: React.Dispatch<React.SetStateAction<string | null>>;
}> = ({ loggedInOfficer, setLoggedInOfficer }) => {
  const location = useLocation();
  const showHeader = location.pathname !== '/login';

  const handleLogout = () => {
    localStorage.removeItem('loggedInOfficer'); // clear session
    setLoggedInOfficer(null);
  };

  return (
    <>
      {showHeader && <Header />}
      <main className="container mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/login" element={<Login setLoggedInOfficer={setLoggedInOfficer} />} />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute role="admin">
                <ManageUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute role="admin">
                <CategoriesConfig />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute role="admin">
                <Analytics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/monitoring"
            element={
              <ProtectedRoute role="admin">
                <SystemMonitoring />
              </ProtectedRoute>
            }
          />

          {/* Officer Routes */}
         {/* Officer Routes */}
<Route
  path="/officer"
  element={
    loggedInOfficer ? (
      <OfficerLayout loggedInOfficer={loggedInOfficer} onLogout={handleLogout}>
        <OfficerDashboard loggedInOfficer={loggedInOfficer} />
      </OfficerLayout>
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>

<Route
  path="/reports"
  element={
    loggedInOfficer ? (
      <OfficerLayout loggedInOfficer={loggedInOfficer} onLogout={handleLogout}>
        <ReportList loggedInOfficer={loggedInOfficer} />
      </OfficerLayout>
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>

<Route
  path="/case"
  element={
    loggedInOfficer ? (
      <OfficerLayout loggedInOfficer={loggedInOfficer} onLogout={handleLogout}>
        <CaseAction loggedInOfficer={loggedInOfficer} />
      </OfficerLayout>
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>

<Route
  path="/reports/:id"
  element={
    loggedInOfficer ? (
      <OfficerLayout loggedInOfficer={loggedInOfficer} onLogout={handleLogout}>
        <ReportDetails loggedInOfficer={loggedInOfficer} />
      </OfficerLayout>
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>

<Route
  path="/settings"
  element={
    loggedInOfficer ? (
      <OfficerLayout loggedInOfficer={loggedInOfficer} onLogout={handleLogout}>
        <Settings />
      </OfficerLayout>
    ) : (
      <Navigate to="/login" replace />
    )
  }
/>


       
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
};

const App: React.FC = () => {
  const [loggedInOfficer, setLoggedInOfficer] = useState<string | null>(null);

  useEffect(() => {
    const officer = getUserSession();
    if (officer) setLoggedInOfficer(officer);
  }, []);

  return (
    <Router>
      <AppContent loggedInOfficer={loggedInOfficer} setLoggedInOfficer={setLoggedInOfficer} />
    </Router>
  );
};

export default App;
