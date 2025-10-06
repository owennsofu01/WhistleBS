import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FiUser, FiSearch, FiEye } from "react-icons/fi";

interface Officer {
  id: number;
  name: string;
  department: string;
  role: string;
  status: string;
  reports: number;
}

const OfficerDashboard: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const officers: Officer[] = [
    {
      id: 1,
      name: "John Banda",
      department: "Legal",
      role: "Compliance Officer",
      status: "Active",
      reports: 23,
    },
    {
      id: 2,
      name: "Mary Phiri",
      department: "Audit",
      role: "Auditor",
      status: "On Leave",
      reports: 15,
    },
    {
      id: 3,
      name: "Brian Zulu",
      department: "Credit",
      role: "Loan Officer",
      status: "Active",
      reports: 9,
    },
  ];

  // Filter officers based on search, department, and status
  const filteredOfficers = officers.filter((officer) => {
    const matchesSearch = officer.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = selectedDepartment === "All" || officer.department === selectedDepartment;
    const matchesStatus = selectedStatus === "All" || officer.status === selectedStatus;
    return matchesSearch && matchesDepartment && matchesStatus;
  });

  const departments = ["All", "Legal", "Audit", "Credit"];
  const statuses = ["All", "Active", "On Leave"];

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-md p-6 flex flex-col space-y-6">
        <h1 className="text-2xl font-bold text-blue-700">Admin Panel</h1>
        <nav className="space-y-3">
          <Link to="/admin" className="block text-gray-700 hover:text-blue-600 font-medium">Dashboard</Link>
          <Link to="/reports" className="block text-gray-700 hover:text-blue-600 font-medium">Reports</Link>
          <Link to="/officers" className="block text-blue-600 font-semibold">Officers</Link>
          <Link to="/settings" className="block text-gray-700 hover:text-blue-600 font-medium">Settings</Link>
        </nav>
        <div className="mt-auto">
          <button className="w-full bg-red-600 text-white py-2 rounded-md hover:bg-red-700">Logout</button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">
        <header className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 gap-4">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <FiUser /> Officer Management
          </h2>

          <div className="flex flex-col md:flex-row gap-3">
            {/* Search */}
            <div className="relative">
              <FiSearch className="absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search officers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="border border-gray-300 rounded-md pl-10 pr-4 py-2 w-64 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* Department Filter */}
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="border border-gray-300 rounded-md px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="border border-gray-300 rounded-md px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              {statuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </header>

        {/* Officer Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <table className="w-full border-collapse">
            <thead className="bg-blue-600 text-white">
              <tr>
                <th className="p-3 text-left text-sm font-semibold">#</th>
                <th className="p-3 text-left text-sm font-semibold">Name</th>
                <th className="p-3 text-left text-sm font-semibold">Department</th>
                <th className="p-3 text-left text-sm font-semibold">Role</th>
                <th className="p-3 text-left text-sm font-semibold">Status</th>
                <th className="p-3 text-left text-sm font-semibold">Reports</th>
                <th className="p-3 text-center text-sm font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredOfficers.map((officer) => (
                <tr key={officer.id} className="border-b hover:bg-gray-50 transition">
                  <td className="p-3">{officer.id}</td>
                  <td className="p-3 font-medium text-gray-700">{officer.name}</td>
                  <td className="p-3">{officer.department}</td>
                  <td className="p-3">{officer.role}</td>
                  <td className="p-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        officer.status === "Active"
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {officer.status}
                    </span>
                  </td>
                  <td className="p-3">{officer.reports}</td>
                  <td className="p-3 text-center">
                    <Link
                      to={`/officers/${officer.id}`}
                      className="text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 justify-center"
                    >
                      <FiEye /> View
                    </Link>
                  </td>
                </tr>
              ))}
              {filteredOfficers.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-gray-500 py-4">
                    No officers found.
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

export default OfficerDashboard;
