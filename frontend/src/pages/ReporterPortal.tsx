// frontend/src/pages/ReporterPortal.jsx

import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import ReportForm from '../components/reporter/ReportForm';
import StatusCheck from '../components/reporter/StatusCheck';
import Disclaimer from '../components/reporter/Disclaimer'; // Component for initial legal notice

export const ReporterPortal = () => {
  return (
    <div className="reporter-portal-container p-6 bg-gray-50 min-h-screen">
      
      <header className="text-center mb-10">
        <h1 className="text-4xl font-bold text-red-700 mb-2">Integrity Speak Up Portal</h1>
        <p className="text-gray-600">Securely and anonymously report misconduct.</p>
        
        {/* Navigation for the Reporter */}
        <nav className="mt-4 flex justify-center space-x-4">
          <Link to="/" className="text-blue-600 hover:text-blue-800 font-medium">
            New Report
          </Link>
          <span className="text-gray-400">|</span>
          <Link to="/status" className="text-blue-600 hover:text-blue-800 font-medium">
            Check Status
          </Link>
        </nav>
      </header>
      
      <main className="max-w-3xl mx-auto bg-white p-8 rounded-lg shadow-xl">
        <Routes>
          {/* Default path: Shows the disclaimer before the form */}
          <Route path="/" element={<Disclaimer />} /> 
          
          {/* Direct path to the form after accepting terms */}
          <Route path="/submit" element={<ReportForm />} />
          
          {/* Path for checking report status */}
          <Route path="/status" element={<StatusCheck />} />

          {/* Fallback for unknown reporter URLs */}
          <Route path="*" element={<h2 className="text-xl text-center text-red-500">Page Not Found</h2>} />
        </Routes>
      </main>

      <footer className="text-center mt-10 text-gray-500 text-sm">
        <p>&copy; {new Date().getFullYear()} Whistleblowing System. All reports are handled confidentially and are protected against retaliation.</p>
      </footer>
    </div>
  );
};

export default ReporterPortal;