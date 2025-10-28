import React from "react";
import { useParams, Link } from "react-router-dom";

const OfficerDetails: React.FC = () => {
  const { id } = useParams();

  // Dummy data — replace with API fetch later
  const officer = {
    id,
    name: "John Banda",
    department: "Legal Department",
    role: "Compliance Officer",
    email: "john.banda@company.com",
    phone: "+260 971 234 567",
    status: "Active",
    joinedDate: "2022-03-15",
    reportsHandled: 23,
    openCases: 5,
    totalReports: 28,
    recentReports: [
      { id: "1", title: "Misconduct in Procurement" },
      { id: "2", title: "Harassment Case" },
    ],
  };

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <h2 className="text-3xl font-bold text-gray-800">Officer Profile</h2>
        <Link
          to="/officers"
          className="text-blue-600 hover:text-blue-800 font-medium transition"
        >
          ← Back to Officers
        </Link>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 max-w-4xl mx-auto">
        <div className="bg-white shadow rounded-xl p-6 text-center">
          <p className="text-gray-500 font-medium">Total Reports</p>
          <p className="text-2xl font-bold text-gray-800">{officer.totalReports}</p>
        </div>
        <div className="bg-white shadow rounded-xl p-6 text-center">
          <p className="text-gray-500 font-medium">Open Cases</p>
          <p className="text-2xl font-bold text-yellow-600">{officer.openCases}</p>
        </div>
        <div className="bg-white shadow rounded-xl p-6 text-center">
          <p className="text-gray-500 font-medium">Handled Reports</p>
          <p className="text-2xl font-bold text-green-600">{officer.reportsHandled}</p>
        </div>
      </div>

      {/* Profile Card */}
      <div className="bg-white shadow-md rounded-xl p-6 max-w-4xl mx-auto mb-6">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 border-b pb-6 mb-6">
          <img
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
              officer.name
            )}&background=0D8ABC&color=fff&size=128`}
            alt={officer.name}
            className="w-28 h-28 md:w-32 md:h-32 rounded-full border-4 border-blue-500 object-cover"
          />
          <div className="flex-1">
            <h3 className="text-2xl font-bold text-gray-800">{officer.name}</h3>
            <p className="text-gray-600">{officer.role}</p>
            <span
              className={`inline-block mt-3 px-3 py-1 rounded-full text-sm font-semibold ${
                officer.status === "Active"
                  ? "bg-green-100 text-green-700"
                  : "bg-yellow-100 text-yellow-700"
              }`}
            >
              {officer.status}
            </span>
          </div>
        </div>

        {/* Officer Info Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-700">
          <p>
            <span className="font-semibold">Department:</span> {officer.department}
          </p>
          <p>
            <span className="font-semibold">Email:</span> {officer.email}
          </p>
          <p>
            <span className="font-semibold">Phone:</span> {officer.phone}
          </p>
          <p>
            <span className="font-semibold">Joined:</span>{" "}
            {new Date(officer.joinedDate).toLocaleDateString()}
          </p>
          <p>
            <span className="font-semibold">Reports Handled:</span> {officer.reportsHandled}
          </p>
        </div>
      </div>

      {/* Recent Reports Section */}
      <div className="bg-white shadow-md rounded-xl p-6 max-w-4xl mx-auto">
        <h4 className="text-xl font-semibold text-gray-800 mb-4">Recent Reports</h4>
        {officer.recentReports.length > 0 ? (
          <ul className="space-y-2">
            {officer.recentReports.map((report) => (
              <li
                key={report.id}
                className="bg-gray-100 p-3 rounded-lg hover:bg-gray-200 transition"
              >
                <Link
                  to={`/reports/${report.id}`}
                  className="text-blue-600 hover:underline font-medium"
                >
                  #{report.id} - {report.title}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-500 italic">No recent reports assigned.</p>
        )}
      </div>
    </div>
  );
};

export default OfficerDetails;
