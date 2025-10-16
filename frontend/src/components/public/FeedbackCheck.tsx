import React, { useState, useEffect } from "react";

interface Report {
  title: string;
  description: string;
  category: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  personInvolved?: string; // mapped from "person-involed"
  files?: any[];
  trackingNumber: string;
  assignedOfficer?: string;
  department?: string;
  status: string; // Submitted, Resolved, etc.
}

const officerEmails: { [key: string]: string } = {
  "John Banda": "john.banda@example.com",
  "Mary Phiri": "mary.phiri@example.com",
  "Brian Zulu": "brian.zulu@example.com",
  "Linda Mwale": "linda.mwale@example.com",
};

const FeedbackPage: React.FC = () => {
  const [code, setCode] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [reports, setReports] = useState<Report[]>([]);

  // Load reports from form.json
  useEffect(() => {
    fetch("/form.json")
      .then((res) => res.json())
      .then((data: any[]) => {
        const formatted = data.map((r) => ({
          ...r,
          personInvolved: r["person-involed"],
        }));
        setReports(formatted);
      })
      .catch((err) => console.error("Error loading form.json:", err));
  }, []);

  const handleCheck = () => {
    const foundReport = reports.find(
      (r) => r.trackingNumber.toUpperCase() === code.toUpperCase()
    );
    if (foundReport) {
      setReport(foundReport);
      setError("");
    } else {
      setReport(null);
      setError("Report not found. Please check your tracking number.");
    }
  };

  const getStatusClass = (status: string) => {
    switch (status.toLowerCase()) {
      case "submitted":
        return "bg-green-500";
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 p-4">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-lg p-8">
        <h2 className="text-3xl font-bold text-center text-blue-600 mb-6">
          Check Report Status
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
          >
            Check Status
          </button>
        </div>

        {error && (
          <p className="mt-4 text-red-600 font-medium text-center">{error}</p>
        )}

        {report && (
          <div className="mt-6 bg-gray-50 p-6 rounded-lg shadow space-y-3">
            <p>
              <strong>Report Title:</strong> {report.title}
            </p>
            <p>
              <strong>Report Code:</strong> {report.trackingNumber}
            </p>
            <p>
              <strong>Category:</strong> {report.category}
            </p>
            <p>
              <strong>Person Involved:</strong>{" "}
              {report.personInvolved || "Not specified"}
            </p>
            <p>
              <strong>Status:</strong>{" "}
              <span
                className={`px-2 py-1 rounded text-white ${getStatusClass(
                  report.status
                )}`}
              >
                {report.status}
              </span>
            </p>
            {report.assignedOfficer && (
              <div className="text-gray-700">
                <p>
                  <strong>Officer in charge:</strong> {report.assignedOfficer}
                </p>
                <p>
                  <strong>Department:</strong>{" "}
                  {report.department || "Not specified"}
                </p>
                <p>
                  <strong>Email:</strong>{" "}
                  {officerEmails[report.assignedOfficer] ? (
                    <a
                      href={`mailto:${officerEmails[report.assignedOfficer]}`}
                      className="text-blue-600 underline hover:text-blue-800"
                    >
                      {officerEmails[report.assignedOfficer]}
                    </a>
                  ) : (
                    "Not available"
                  )}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedbackPage;
