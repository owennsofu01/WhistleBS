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
  assignedOfficer: string;
  transferredFrom?: string;
  trackingNumber: string;
  status: string;
  actions?: string[]; // e.g., ["Submitted", "Under Investigation"]
}

interface Props {
  loggedInOfficer: string;
}

const CaseAction: React.FC<Props> = ({ loggedInOfficer }) => {
  const [reports, setReports] = useState<Report[]>([]);

  useEffect(() => {
    fetch("/form.json")
      .then((res) => res.json())
      .then((data: Report[]) => {
        // Include reports assigned or transferred
        const officerReports = data.filter(
          (r) =>
            r.assignedOfficer.toLowerCase() === loggedInOfficer.toLowerCase() ||
            r.transferredFrom?.toLowerCase() === loggedInOfficer.toLowerCase()
        );
        setReports(officerReports);
      })
      .catch((err) => console.error("Error loading form.json:", err));
  }, [loggedInOfficer]);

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

        {/* Cases Table */}
        <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-200">
          <table className="w-full border-collapse">
            <thead className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
              <tr>
                <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                  Tracking Number
                </th>
                <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                  Title
                </th>
                <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                  Category
                </th>
                <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                  Current Status
                </th>
                <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                  Actions Taken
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
                    No cases assigned or transferred to you.
                  </td>
                </tr>
              ) : (
                reports.map((report) => {
                  const isTransferred =
                    report.assignedOfficer.toLowerCase() !==
                    loggedInOfficer.toLowerCase();

                  return (
                    <tr
                      key={report.trackingNumber}
                      className={`border-b last:border-none hover:bg-blue-50 transition ${
                        isTransferred ? "bg-gray-50" : ""
                      }`}
                    >
                      <td className="py-3 px-5 text-gray-700 font-medium">
                        {report.trackingNumber}
                      </td>
                      <td className="py-3 px-5 text-gray-800 font-semibold">
                        {report.title}
                      </td>
                      <td className="py-3 px-5 text-gray-600">{report.category}</td>
                      <td className="py-3 px-5 text-gray-700 font-medium">
                        {report.status}
                      </td>
                      <td className="py-3 px-5 text-gray-700">
                        {report.actions?.length
                          ? report.actions.join(" → ")
                          : report.status}
                      </td>
                      <td className="py-3 px-5 text-gray-700">
                        {report.assignedOfficer}
                        {isTransferred && (
                          <span className="text-sm text-gray-500 ml-1">(Transferred)</span>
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
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CaseAction;
