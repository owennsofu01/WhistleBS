import React from "react";
import { Link } from "react-router-dom";

const ReportList: React.FC = () => {
  const reports = [
    { id: 1, title: "Bribery Case", category: "Corruption" },
    { id: 2, title: "Harassment Complaint", category: "HR" },
  ];

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-semibold text-gray-800">
            Report Management
          </h2>
          <Link
            to="/admin"
            className="text-blue-600 hover:text-blue-800 font-medium transition"
          >
            ← Back to Dashboard
          </Link>
        </div>

        {/* Reports Table */}
        <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-200">
          <table className="w-full border-collapse">
            <thead className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
              <tr>
                <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                  ID
                </th>
                <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                  Title
                </th>
                <th className="py-3 px-5 text-left text-sm font-semibold uppercase tracking-wider">
                  Category
                </th>
                <th className="py-3 px-5 text-center text-sm font-semibold uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report, index) => (
                <tr
                  key={report.id}
                  className={`border-b last:border-none transition ${
                    index % 2 === 0 ? "bg-gray-50" : "bg-white"
                  } hover:bg-blue-50`}
                >
                  <td className="py-3 px-5 text-gray-700 font-medium">
                    {report.id}
                  </td>
                  <td className="py-3 px-5 text-gray-800 font-semibold">
                    {report.title}
                  </td>
                  <td className="py-3 px-5 text-gray-600">{report.category}</td>
                  <td className="py-3 px-5 text-center">
                    <Link
                      to={`/reports/${report.id}`}
                      className="inline-block bg-blue-600 text-white px-4 py-1.5 rounded-lg hover:bg-blue-700 transition font-medium"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReportList;
