import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiUsers,
  FiSettings,
  FiPieChart,
  FiFolder,
  FiActivity,
  FiLogOut,
} from "react-icons/fi";

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    // Clear any stored login info (adjust depending on your auth logic)
    localStorage.removeItem("loggedInUser"); // remove logged-in user
    // Optionally, remove tokens if using authentication
    // localStorage.removeItem("authToken");

    // Redirect to login page
    navigate("/login");
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-md p-6 flex flex-col space-y-6">
        <h1 className="text-2xl font-bold text-blue-700">Admin Panel</h1>
        <nav className="space-y-3">
          <Link to="/admin" className="block text-gray-700 hover:text-blue-600 font-medium">
            Dashboard
          </Link>
          <Link to="/admin/users" className="block text-gray-700 hover:text-blue-600 font-medium">
            Manage Users & Roles
          </Link>
          <Link to="/admin/categories" className="block text-gray-700 hover:text-blue-600 font-medium">
            Configure Categories
          </Link>
          <Link to="/admin/analytics" className="block text-gray-700 hover:text-blue-600 font-medium">
            View Analytics
          </Link>
          <Link to="/admin/monitoring" className="block text-gray-700 hover:text-blue-600 font-medium">
            Monitor System
          </Link>
        </nav>

        <div className="mt-auto">
          <button
            onClick={handleLogout}
            className="w-full bg-red-600 text-white py-2 rounded-md hover:bg-red-700 transition flex items-center justify-center gap-2"
          >
            <FiLogOut />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">
        <header className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
          <h2 className="text-2xl font-bold text-gray-800">Dashboard Overview</h2>
        </header>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
            <div>
              <p className="text-gray-500 font-medium">Registered Users</p>
              <h3 className="text-2xl font-bold text-gray-800">120</h3>
            </div>
            <FiUsers className="text-blue-600 text-3xl" />
          </div>

          <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
            <div>
              <p className="text-gray-500 font-medium">Categories Configured</p>
              <h3 className="text-2xl font-bold text-gray-800">8</h3>
            </div>
            <FiFolder className="text-yellow-500 text-3xl" />
          </div>

          <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
            <div>
              <p className="text-gray-500 font-medium">System Health</p>
              <h3 className="text-2xl font-bold text-gray-800">Active</h3>
            </div>
            <FiActivity className="text-green-600 text-3xl" />
          </div>

          <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
            <div>
              <p className="text-gray-500 font-medium">Reports Processed</p>
              <h3 className="text-2xl font-bold text-gray-800">34</h3>
            </div>
            <FiPieChart className="text-purple-600 text-3xl" />
          </div>
        </div>

        {/* Section for System Management */}
        <section className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition">
            <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
              <FiUsers className="text-blue-600" /> Manage Users & Roles
            </h3>
            <p className="text-gray-600">
              Add, edit, or remove users and assign roles to ensure secure access
              to system functionalities.
            </p>
            <Link
              to="/admin/users"
              className="text-blue-600 hover:text-blue-800 mt-3 inline-block font-medium"
            >
              Go to User Management →
            </Link>
          </div>

          <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition">
            <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
              <FiSettings className="text-yellow-600" /> Configure Categories
            </h3>
            <p className="text-gray-600">
              Manage reporting categories such as corruption, fraud, or harassment
              to organize submitted reports effectively.
            </p>
            <Link
              to="/admin/categories"
              className="text-blue-600 hover:text-blue-800 mt-3 inline-block font-medium"
            >
              Go to Category Settings →
            </Link>
          </div>

          <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition">
            <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
              <FiPieChart className="text-purple-600" /> View Analytics
            </h3>
            <p className="text-gray-600">
              Monitor statistics such as total reports processed, user growth, and
              department performance.
            </p>
            <Link
              to="/admin/analytics"
              className="text-blue-600 hover:text-blue-800 mt-3 inline-block font-medium"
            >
              View Analytics →
            </Link>
          </div>

          <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition">
            <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
              <FiActivity className="text-green-600" /> System Monitoring
            </h3>
            <p className="text-gray-600">
              Track system performance, logs, and activity to maintain stability
              and identify potential issues.
            </p>
            <Link
              to="/admin/monitoring"
              className="text-blue-600 hover:text-blue-800 mt-3 inline-block font-medium"
            >
              Go to Monitoring →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
};

export default AdminDashboard;
