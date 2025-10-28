import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";

interface Report {
  title: string;
  description: string;
  category: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  files?: any[];
  assignedOfficer: string;
  trackingNumber: string;
  status?: string;
  transferredFrom?: string;
}

interface Props {
  loggedInOfficer: string;
}

const ReportList: React.FC<Props> = ({ loggedInOfficer }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetch("/form.json")
      .then((res) => res.json())
      .then((data: Report[]) => {
        const officerReports = data.filter(
          (r) =>
            r.assignedOfficer.toLowerCase().trim() === loggedInOfficer.toLowerCase().trim() ||
            r.transferredFrom?.toLowerCase().trim() === loggedInOfficer.toLowerCase().trim()
        );
        setReports(officerReports);
      })
      .catch((err) => console.error("Error loading form.json:", err));
  }, [loggedInOfficer]);

  // Filter reports based on search term
  const filteredReports = reports.filter(
    (r) =>
      r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.trackingNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Helper: get badge color based on status
  const getStatusBadge = (status?: string) => {
    switch (status?.toLowerCase()) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "urgent":
        return "bg-red-100 text-red-700";
      case "resolved":
        return "bg-green-100 text-green-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
          <h2 className="text-3xl font-semibold text-gray-800">
            Cases Assigned & Transferred
          </h2>
          <Link
            to="/officer"
            className="text-blue-600 hover:text-blue-800 font-medium transition"
          >
            ← Back to Dashboard
          </Link>
        </div>

        {/* Search */}
        <input
          type="text"
          placeholder="Search by title, tracking number, or category..."
          className="border border-gray-300 rounded-md px-4 py-2 mb-4 w-full focus:ring-2 focus:ring-blue-500 focus:outline-none"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        {/* Reports Table */}
        {filteredReports.length === 0 ? (
          <p className="text-center text-gray-500 py-6">
            No cases assigned or transferred to you.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse bg-white rounded-2xl shadow-md overflow-hidden">
              <thead className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
                <tr>
                  <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                    Tracking #
                  </th>
                  <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                    Title
                  </th>
                  <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                    Category
                  </th>
                  <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                    Status
                  </th>
                  <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                    Assigned Officer
                  </th>
                  <th className="py-3 px-5 text-center text-sm font-semibold uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((report) => {
                  const isTransferred =
                    report.assignedOfficer.toLowerCase() !== loggedInOfficer.toLowerCase();
                  return (
                    <tr
                      key={report.trackingNumber}
                      className={`border-b last:border-none hover:bg-blue-50 transition ${
                        isTransferred ? "bg-gray-50" : ""
                      }`}
                    >
                      <td className="py-3 px-5 font-medium text-gray-700">
                        {report.trackingNumber}
                      </td>
                      <td className="py-3 px-5 font-semibold text-gray-800">
                        {report.title}
                      </td>
                      <td className="py-3 px-5 text-gray-600">{report.category}</td>
                      <td className="py-3 px-5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-sm font-semibold ${getStatusBadge(
                            report.status
                          )}`}
                        >
                          {report.status || "Submitted"}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-gray-700">
                        {report.assignedOfficer}
                        {isTransferred && report.transferredFrom && (
                          <span className="text-sm text-gray-500 ml-2 italic">
                            (Transferred from {report.transferredFrom})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-center">
                        <Link
                          to={`/reports/${report.trackingNumber}`}
                          className={`inline-block px-4 py-1.5 rounded-lg font-medium transition ${
                            isTransferred
                              ? "bg-gray-500 text-white cursor-not-allowed"
                              : "bg-blue-600 text-white hover:bg-blue-700"
                          }`}
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportList;
