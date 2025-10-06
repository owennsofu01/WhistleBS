import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Footer from './components/Layout/Footer';
import Header from './components/Layout/Header';
import FeedbackPage from './components/public/FeedbackCheck';
import AdminPage from './pages/AdminPage';
import OfficerPage from './pages/OfficerPage';
import HomePage from './pages/HomePage';
import NotFound from './pages/NotFound';
import ReportDetails from './components/Admin/ReportDetail';
import Settings from './pages/Settings';
import ReportList from './components/Admin/ReportList';
import OfficerDashboard from './pages/OfficerDashboard';
import OfficerDetails from './pages/OfficerDetails';


const App: React.FC = () => {
  return (
    <Router>
      <Header />
      <main className="container mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/feedback" element={<FeedbackPage/>} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/officer" element={<OfficerPage />} />
          <Route path="/reports" element={<ReportList />} />
        <Route path="/reports/:id" element={<ReportDetails />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/officers" element={<OfficerDashboard />} />
<Route path="/officers/:id" element={<OfficerDetails />} />

         <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </Router>
  );
};

export default App;
