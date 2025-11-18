import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";

interface Report {
  description?: string;
  category: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  files?: any[];
  assigned_officer_name?: string;
  assigned_officer_email?: string;
  tracking_number: string;
  status?: string;
  transferredFrom?: string;
}

interface Summary {
  totalCases: number;
  totalPending: number;
  totalResolved: number;
  totalEscalated: number;
}

interface Props {
  loggedInOfficer: string | { name: string };
}

const ReportList: React.FC<Props> = ({ loggedInOfficer }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [summary, setSummary] = useState<Summary>({
    totalCases: 0,
    totalPending: 0,
    totalResolved: 0,
    totalEscalated: 0,
  });

  // Ensure loggedInOfficer is always a string
  const officerName =
    typeof loggedInOfficer === "string" ? loggedInOfficer : loggedInOfficer?.name;

  useEffect(() => {
    if (!officerName) return;

    const fetchReports = async () => {
      try {
        const res = await fetch(
          `http://localhost:5000/api/reports/officer/:officerId}`
        );

        if (!res.ok) throw new Error("Failed to fetch reports");

        const data = await res.json();

        // Expecting { reports: Report[], summary: Summary }
        setReports(data.reports || []);
        setSummary(
          data.summary || { totalCases: 0, totalPending: 0, totalResolved: 0, totalEscalated: 0 }
        );
      } catch (err) {
        console.error("Error fetching reports:", err);
        setReports([]);
        setSummary({ totalCases: 0, totalPending: 0, totalResolved: 0, totalEscalated: 0 });
      }
    };

    fetchReports();
  }, [officerName]);

  // Filter reports based on search term
  const filteredReports = reports.filter(
    (r) =>
      r.tracking_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Status badge classes
  const getStatusBadge = (status?: string) => {
    switch (status?.toLowerCase()) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "urgent":
        return "bg-red-100 text-red-700";
      case "resolved":
        return "bg-green-100 text-green-700";
      case "escalated":
        return "bg-orange-100 text-orange-800";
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

        {/* Summary Cards */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <SummaryCard label="Total Cases" value={summary.totalCases} color="bg-blue-600" />
          <SummaryCard label="Pending" value={summary.totalPending} color="bg-yellow-500" />
          <SummaryCard label="Resolved" value={summary.totalResolved} color="bg-green-500" />
          <SummaryCard label="Escalated" value={summary.totalEscalated} color="bg-orange-500" />
        </div>

        {/* Search */}
        <input
          type="text"
          placeholder="Search by tracking number or category..."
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
                    report.assigned_officer_name?.toLowerCase() !== officerName.toLowerCase();
                  return (
                    <tr
                      key={report.tracking_number}
                      className={`border-b last:border-none hover:bg-blue-50 transition ${
                        isTransferred ? "bg-gray-50" : ""
                      }`}
                    >
                      <td className="py-3 px-5 font-medium text-gray-700">
                        {report.tracking_number}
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
                        {report.assigned_officer_name}
                        {isTransferred && report.transferredFrom && (
                          <span className="text-sm text-gray-500 ml-2 italic">
                            (Transferred from {report.transferredFrom})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-center">
                        <Link
                          to={`/reports/${report.tracking_number}`}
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

// Summary Card Component
const SummaryCard: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div className={`p-4 rounded-lg shadow-md text-white ${color} min-w-[120px] text-center`}>
    <div className="text-lg font-semibold">{label}</div>
    <div className="text-2xl font-bold">{value}</div>
  </div>
);

export default ReportList;
