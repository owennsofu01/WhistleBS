import React, { useState } from "react";

interface Report {
  description: string;
  category: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  personInvolved?: string;
  tracking_number: string;
  assigned_officer_name?: string;
  assigned_officer_email?: string;
  department_name?: string;
  status: string;
  created_at_formatted?: string;
}

const FeedbackPage: React.FC = () => {
  const [code, setCode] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const getStatusClass = (status: string) => {
    switch (status.toLowerCase()) {
      case "pending":
        return "bg-yellow-500";
      case "under investigation":
        return "bg-orange-500";
      case "resolved":
        return "bg-blue-500";
      default:
        return "bg-gray-500";
    }
  };

  const handleCheck = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError("");
    setReport(null);

    try {
      const res = await fetch(`http://localhost:5000/api/reports/${code.trim()}`);
      if (res.status === 404) {
        setError("Report not found. Please check your tracking number.");
        setLoading(false);
        return;
      }
      const data: Report = await res.json();
      setReport(data);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch report. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 p-4">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-lg p-8">
        <h2 className="text-3xl font-bold text-center text-blue-600 mb-6">
          Track Report Status
        </h2>

        <div className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="Enter tracking number"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleCheck}
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition font-medium"
            disabled={loading}
          >
            {loading ? "Checking..." : "Check Status"}
          </button>
        </div>

        {error && <p className="mt-4 text-red-600 font-medium text-center">{error}</p>}

        {report && (
          <div className="mt-6 bg-gray-50 p-6 rounded-lg shadow space-y-3">
            <p><strong>Report Code:</strong> {report.tracking_number}</p>
            <p><strong>Category:</strong> {report.category}</p>
            <p><strong>Description:</strong> {report.description}</p>
            <p><strong>Person Involved:</strong> {report.personInvolved || "Not specified"}</p>
            <p>
              <strong>Status:</strong>{" "}
              <span className={`px-2 py-1 rounded text-white ${getStatusClass(report.status)}`}>
                {report.status}
              </span>
            </p>
            {report.created_at_formatted && (
              <p><strong>Submitted At:</strong> {report.created_at_formatted}</p>
            )}

            {report.assigned_officer_name && (
              <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-md">
                <h4 className="font-semibold text-blue-800 mb-1">Assigned Officer</h4>
                <p><strong>Name:</strong> {report.assigned_officer_name}</p>
                {report.assigned_officer_email && (
                  <p>
                    <strong>Email:</strong>{" "}
                    <a href={`mailto:${report.assigned_officer_email}`} className="text-blue-600 underline">
                      {report.assigned_officer_email}
                    </a>
                  </p>
                )}
                <p><strong>Department:</strong> {report.department_name || "Not specified"}</p>
              </div>
            )}

            {!report.anonymous && (
              <>
                <p><strong>Complainant Name:</strong> {report.name}</p>
                <p><strong>Email:</strong> {report.email}</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedbackPage;
