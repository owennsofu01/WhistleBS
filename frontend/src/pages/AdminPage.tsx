import React, { useState } from "react";
import { FiAlertTriangle, FiCheckCircle, FiEye, FiFileText } from "react-icons/fi";
import { Link } from "react-router-dom";

interface Report {
  id: number;
  title: string;
  category: string;
  status: string;
  date: string;
  anonymous: boolean;
}

const AdminDashboard: React.FC = () => {
  const [search, setSearch] = useState("");
  const [reports] = useState<Report[]>([
    {
      id: 1,
      title: "Bribery Incident",
      category: "Corruption",
      status: "Pending Review",
      date: "2025-10-01",
      anonymous: true,
    },
    {
      id: 2,
      title: "Workplace Harassment",
      category: "Harassment",
      status: "Reviewed",
      date: "2025-10-03",
      anonymous: false,
    },
    {
      id: 3,
      title: "Fraud in Procurement",
      category: "Fraud",
      status: "Under Investigation",
      date: "2025-10-04",
      anonymous: true,
    },
  ]);

  // Filter reports by title or category
  const filteredReports = reports.filter(
    (report) =>
      report.title.toLowerCase().includes(search.toLowerCase()) ||
      report.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-md p-6 flex flex-col space-y-6">
        <h1 className="text-2xl font-bold text-blue-700">Admin Panel</h1>
        <nav className="space-y-3">
          <Link to="/admin" className="block text-gray-700 hover:text-blue-600 font-medium">
            Dashboard
          </Link>
          <Link to="/reports" className="block text-gray-700 hover:text-blue-600 font-medium">
            Reports
          </Link>
          <Link to="#" className="block text-gray-700 hover:text-blue-600 font-medium">
            Categories
          </Link>
          <Link to="/settings" className="block text-gray-700 hover:text-blue-600 font-medium">
            Settings
          </Link>
        </nav>
        <div className="mt-auto">
          <button className="w-full bg-red-600 text-white py-2 rounded-md hover:bg-red-700 transition">
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">
        <header className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Dashboard Overview</h2>
          <input
            type="text"
            placeholder="Search reports..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-gray-300 rounded-md px-4 py-2 w-full md:w-64 focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </header>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
            <div>
              <p className="text-gray-500 font-medium">Total Reports</p>
              <h3 className="text-2xl font-bold text-gray-800">{reports.length}</h3>
            </div>
            <FiFileText className="text-blue-600 text-3xl" />
          </div>

          <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
            <div>
              <p className="text-gray-500 font-medium">Pending Review</p>
              <h3 className="text-2xl font-bold text-gray-800">
                {reports.filter((r) => r.status === "Pending Review").length}
              </h3>
            </div>
            <FiAlertTriangle className="text-yellow-500 text-3xl" />
          </div>

          <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
            <div>
              <p className="text-gray-500 font-medium">Reviewed</p>
              <h3 className="text-2xl font-bold text-gray-800">
                {reports.filter((r) => r.status === "Reviewed").length}
              </h3>
            </div>
            <FiCheckCircle className="text-green-600 text-3xl" />
          </div>
        </div>

        {/* Reports Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <table className="w-full border-collapse">
            <thead className="bg-blue-600 text-white">
              <tr>
                <th className="p-3 text-left text-sm font-semibold">#</th>
                <th className="p-3 text-left text-sm font-semibold">Title</th>
                <th className="p-3 text-left text-sm font-semibold">Category</th>
                <th className="p-3 text-left text-sm font-semibold">Status</th>
                <th className="p-3 text-left text-sm font-semibold">Date</th>
                <th className="p-3 text-left text-sm font-semibold">Anonymous</th>
                <th className="p-3 text-center text-sm font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredReports.length > 0 ? (
                filteredReports.map((report) => (
                  <tr
                    key={report.id}
                    className="border-b hover:bg-gray-50 transition cursor-pointer"
                  >
                    <td className="p-3">{report.id}</td>
                    <td className="p-3 font-medium text-gray-700">{report.title}</td>
                    <td className="p-3">{report.category}</td>
                    <td className="p-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          report.status === "Pending Review"
                            ? "bg-yellow-100 text-yellow-700"
                            : report.status === "Reviewed"
                            ? "bg-green-100 text-green-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {report.status}
                      </span>
                    </td>
                    <td className="p-3">{report.date}</td>
                    <td className="p-3">{report.anonymous ? "Yes" : "No"}</td>
                    <td className="p-3 text-center">
                      <Link
                        to={`/reports/${report.id}`}
                        className="text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 justify-center"
                      >
                        <FiEye /> View
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="text-center text-gray-500 py-6 font-medium"
                  >
                    No reports found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
