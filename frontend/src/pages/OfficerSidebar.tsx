// src/pages/OfficerSidebar.tsx
import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  Tag,
  Users,
  Settings,
  LogOut,
} from "lucide-react";

interface Officer {
  username: string;
  role: string; // "officer" | "hr" | "admin"
}

interface OfficerSidebarProps {
  loggedInOfficer: Officer;
  onLogout?: () => void;
}

const OfficerSidebar: React.FC<OfficerSidebarProps> = ({
  loggedInOfficer,
  onLogout,
}) => {
  const location = useLocation();

  const navItems = [
    { path: "/officer", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
    { path: "/reports", label: "Reports", icon: <FileText size={18} /> },
    { path: "/case", label: "Case Actions", icon: <Briefcase size={18} /> },
    // HR only
    ...(loggedInOfficer.role === "hr"
      ? [
          { path: "/categories", label: "Case Categories", icon: <Tag size={18} /> },
          { path: "/users", label: "Manage Users", icon: <Users size={18} /> },
        ]
      : []),
    { path: "/settings", label: "Settings", icon: <Settings size={18} /> },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 shadow-sm flex flex-col h-screen">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-blue-700 tracking-tight">
          Officer Panel
        </h1>
        <p className="text-sm text-gray-500 mt-1">Whistleblowing System</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all
                ${
                  isActive
                    ? "bg-blue-50 text-blue-700 font-semibold"
                    : "text-gray-700 hover:bg-gray-100 hover:text-blue-600"
                }`}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold">
            {loggedInOfficer.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-gray-800 font-medium text-sm">
              {loggedInOfficer.username}
            </p>
            <p className="text-xs text-gray-500">{loggedInOfficer.role}</p>
          </div>
        </div>

        {onLogout && (
          <button
            onClick={onLogout}
            className="mt-4 w-full flex items-center justify-center gap-2 bg-red-600 text-white py-2 rounded-md hover:bg-red-700 transition text-sm"
          >
            <LogOut size={16} />
            Logout
          </button>
        )}
      </div>
    </aside>
  );
};

export default OfficerSidebar;
