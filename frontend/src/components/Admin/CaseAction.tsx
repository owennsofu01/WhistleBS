import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

interface Report {
  title: string;
  description: string;
  category: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  files?: any[];
  assigned_officer_name?: string;
  transferredFrom?: string;
  tracking_number: string;
  status: string;
  actions?: string[];
}

interface Props {
  loggedInOfficerId?: number; // optional, handle undefined
}

const CaseAction: React.FC<Props> = ({ loggedInOfficerId }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [summary, setSummary] = useState({
    totalCases: 0,
    totalPending: 0,
    totalResolved: 0,
    totalEscalated: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loggedInOfficerId) return; // don't fetch if undefined

    const fetchReports = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(
          `http://localhost:5000/api/reports/officer/${loggedInOfficerId}`
        );

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = await res.json();

        setReports(data.reports || []);
        setSummary(
          data.summary || {
            totalCases: 0,
            totalPending: 0,
            totalResolved: 0,
            totalEscalated: 0,
          }
        );
      } catch (err: any) {
        console.error("Error fetching officer reports:", err);
        setError("Failed to load reports. Please try again.");
        setReports([]);
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, [loggedInOfficerId]);

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-semibold text-gray-800">Case Actions</h2>
          <Link
            to="/officer"
            className="text-blue-600 hover:text-blue-800 font-medium transition flex items-center"
          >
            <FiArrowLeft className="mr-1" /> Back to Dashboard
          </Link>
        </div>

        {/* Summary */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <SummaryCard label="Total Cases" value={summary.totalCases} color="bg-blue-600" />
          <SummaryCard label="Pending" value={summary.totalPending} color="bg-yellow-500" />
          <SummaryCard label="Resolved" value={summary.totalResolved} color="bg-green-500" />
          <SummaryCard label="Escalated" value={summary.totalEscalated} color="bg-orange-500" />
        </div>

        {/* Loading */}
        {loading && (
          <div className="text-center py-8 text-gray-500">Loading reports...</div>
        )}

        {/* Error */}
        {error && (
          <div className="text-center py-4 text-red-600 font-medium">{error}</div>
        )}

        {/* Cases Table */}
        {!loading && !error && (
          <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-200">
            <table className="w-full border-collapse">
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
                    Actions
                  </th>
                  <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                    Assigned Officer
                  </th>
                  <th className="py-3 px-5 text-center text-sm font-semibold uppercase tracking-wider">
                    View
                  </th>
                </tr>
              </thead>
              <tbody>
                {reports.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-4 text-center text-gray-500">
                      No cases assigned to you.
                    </td>
                  </tr>
                ) : (
                  reports.map((report) => (
                    <tr
                      key={report.tracking_number}
                      className="border-b last:border-none hover:bg-blue-50 transition"
                    >
                      <td className="py-3 px-5 text-gray-700 font-medium">
                        {report.tracking_number}
                      </td>
                      <td className="py-3 px-5 text-gray-800 font-semibold">{report.title}</td>
                      <td className="py-3 px-5 text-gray-600">{report.category}</td>
                      <td className="py-3 px-5 text-gray-700 font-medium">{report.status}</td>
                      <td className="py-3 px-5 text-gray-700">
                        {report.actions?.join(" → ") || report.status}
                      </td>
                      <td className="py-3 px-5 text-gray-700">{report.assigned_officer_name}</td>
                      <td className="py-3 px-5 text-center">
                        <Link
                          to={`/reports/${report.tracking_number}`}
                          className="inline-block px-4 py-1.5 rounded-lg font-medium transition bg-blue-600 text-white hover:bg-blue-700"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const SummaryCard: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div className={`p-4 rounded-lg shadow-md text-white ${color} min-w-[120px] text-center`}>
    <div className="text-lg font-semibold">{label}</div>
    <div className="text-2xl font-bold">{value}</div>
  </div>
);

export default CaseAction;
