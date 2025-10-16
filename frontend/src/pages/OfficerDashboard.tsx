import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";


interface Report {
  title: string;
  description: string;
  category: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  personInvolved?: string;
  files?: any[];
  trackingNumber: string;
  assignedOfficer?: string;
  department?: string;
  status: string;
}

interface Props {
  loggedInOfficer: string;
  onLogout?: () => void;
}

const OfficerDashboard: React.FC<Props> = ({ loggedInOfficer}) => {
  const [reports, setReports] = useState<Report[]>([]);

  useEffect(() => {
    fetch("/form.json")
      .then((res) => res.json())
      .then((data: Report[]) => {
        const filtered = data.filter(
          (r) => r.assignedOfficer?.toLowerCase() === loggedInOfficer.toLowerCase()
        );
        setReports(filtered);
      })
      .catch((err) => console.error("Error loading form.json:", err));
  }, [loggedInOfficer]);

  return (
    <div className="flex min-h-screen bg-gray-100">
   

      <main className="flex-1 p-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">
          Reports Assigned to You
        </h2>

        {reports.length === 0 ? (
          <p className="text-gray-600">No reports assigned to you.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reports.map((report) => (
              <Link
                key={report.trackingNumber}
                to={`/reports/${report.trackingNumber}`}
                className="bg-white p-6 rounded-lg shadow hover:bg-gray-50 transition"
              >
                <h3 className="text-lg font-semibold">{report.title}</h3>
                <p className="text-gray-600">{report.category}</p>
                <p className="text-gray-500 text-sm">
                  Assigned Officer: {report.assignedOfficer}
                </p>
                <p className="text-gray-500 text-sm">Status: {report.status}</p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default OfficerDashboard;
