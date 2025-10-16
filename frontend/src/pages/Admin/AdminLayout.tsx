import React, { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  FiMenu,
  FiX,
  FiUsers,
  FiSettings,
  FiPieChart,
  FiActivity,
  FiHome,
  FiLogOut,
} from "react-icons/fi";

const AdminLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const links = [
    { path: "/admins", label: "Dashboard", icon: <FiHome /> },
    { path: "/admin/users", label: "Users & Roles", icon: <FiUsers /> },
    { path: "/admin/categories", label: "Categories", icon: <FiSettings /> },
    { path: "/admin/analytics", label: "Analytics", icon: <FiPieChart /> },
    { path: "/admin/monitoring", label: "Monitoring", icon: <FiActivity /> },
  ];

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside
        className={`fixed md:static top-0 left-0 w-64 bg-white shadow-md p-6 flex flex-col space-y-6 transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 transition-transform duration-300 z-20`}
      >
        <div className="flex justify-between items-center md:block">
          <h1 className="text-2xl font-bold text-blue-700">Admin Panel</h1>
          <button
            className="md:hidden text-gray-600"
            onClick={() => setSidebarOpen(false)}
          >
            <FiX size={24} />
          </button>
        </div>

        <nav className="space-y-3 mt-4">
          {links.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`flex items-center gap-2 px-3 py-2 rounded-md font-medium transition ${
                location.pathname === link.path
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
              onClick={() => setSidebarOpen(false)}
            >
              {link.icon}
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto">
          <button className="w-full bg-red-600 text-white py-2 rounded-md hover:bg-red-700 transition flex items-center justify-center gap-2">
            <FiLogOut />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="flex items-center justify-between bg-white shadow p-4 md:hidden">
          <button onClick={() => setSidebarOpen(true)} className="text-gray-600">
            <FiMenu size={24} />
          </button>
          <h2 className="text-xl font-bold text-blue-700">Admin Dashboard</h2>
          <div></div>
        </header>

        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
