import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import Footer from "./components/Layout/Footer";
import Header from "./components/Layout/Header";
import FeedbackPage from "./components/public/FeedbackCheck";
import AdminPage from "./pages/Admin/AdminPage";
import HomePage from "./pages/HomePage";
import NotFound from "./pages/NotFound";
import ReportDetails from "./components/Admin/ReportDetail";
import Settings from "./pages/Settings";
import ReportList from "./components/Admin/ReportList";
import OfficerDashboard from "./pages/OfficerDashboard";
import ManageUsers from "./components/Admin/ManageUsers";
import CategoriesConfig from "./pages/CategoriesConfig";
import Analytics from "./pages/Admin/Analytics";
import SystemMonitoring from "./pages/Admin/SystemMonitoring";
import Login from "./pages/Login";
import ProtectedRoute from "./components/Common/ProtectedRoute";
import { getUserSession } from "./components/Common/auth";
import CaseAction from "./components/Admin/CaseAction";
import OfficerLayout from "./pages/OfficerLayout";
import AdminRegisterOfficer from "./pages/Admin/Register";

const AppContent: React.FC<{
  loggedInOfficer: string | null;
  setLoggedInOfficer: React.Dispatch<React.SetStateAction<string | null>>;
}> = ({ loggedInOfficer, setLoggedInOfficer }) => {
  const location = useLocation();

  // Hide header on login, admin, or officer pages
  const hideHeader =
    location.pathname.startsWith("/admin",) ||location.pathname.startsWith("/admin/users",) ||location.pathname.startsWith("/admin",) ||location.pathname.startsWith("/admin",) ||
    location.pathname.startsWith("/officer") ||location.pathname.startsWith("/users") ||location.pathname.startsWith("/reports") ||location.pathname.startsWith("/case") ||location.pathname.startsWith("/categories") ||location.pathname.startsWith("/reports/:id") ||location.pathname.startsWith("/settings") ||
    location.pathname === "/login";

  const handleLogout = () => {
    localStorage.removeItem("loggedInOfficer");
    setLoggedInOfficer(null);
  };

  return (
    <>
      {!hideHeader && <Header />}

      <main className="container mx-auto px-4 py-6">
        <Routes>
          {/* Public Routes */}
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
            path="/admin/analytics"
            element={
              <ProtectedRoute role="admin">
                <Analytics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/register"
            element={
              <ProtectedRoute role="admin">
                <AdminRegisterOfficer />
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
            path="/users"
            element={
              loggedInOfficer ? (
                <OfficerLayout loggedInOfficer={loggedInOfficer} onLogout={handleLogout}>
                  <ManageUsers />
                </OfficerLayout>
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/categories"
            element={
              loggedInOfficer ? (
                <OfficerLayout loggedInOfficer={loggedInOfficer} onLogout={handleLogout}>
                  <CategoriesConfig />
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

          {/* Catch-all route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      {!hideHeader && <Footer />}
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
