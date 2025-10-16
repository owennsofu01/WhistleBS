// src/pages/OfficerSidebar.tsx
import React from "react";
import { Link } from "react-router-dom";

interface OfficerSidebarProps {
  loggedInOfficer: string;
  onLogout?: () => void;
}

const OfficerSidebar: React.FC<OfficerSidebarProps> = ({ loggedInOfficer, onLogout }) => {
  return (
    <aside className="w-64 bg-white shadow-md p-6 flex flex-col h-screen">
      <h1 className="text-2xl font-bold text-blue-700 mb-6">Officer Panel</h1>
      <nav className="space-y-3 flex-1">
        <Link to="/officer" className="block text-blue-600 font-semibold">
          Dashboard
        </Link>
        <Link to="/reports" className="block text-gray-700 hover:text-blue-600 font-medium">
          Reports
        </Link>
        <Link to="/case" className="block text-gray-700 hover:text-blue-600 font-medium">
          Case Actions
        </Link>
        <Link to="/settings" className="block text-gray-700 hover:text-blue-600 font-medium">
          Settings
        </Link>
      </nav>
      <button
        onClick={onLogout}
        className="mt-auto w-full bg-red-600 text-white py-2 rounded-md hover:bg-red-700 transition"
      >
        Logout
      </button>
      <p className="mt-2 text-gray-500 text-sm">Logged in as: {loggedInOfficer}</p>
    </aside>
  );
};

export default OfficerSidebar;
