import React from "react";
import { useParams, Link } from "react-router-dom";

const OfficerDetails: React.FC = () => {
  const { id } = useParams();

  // Dummy data — will later come from the backend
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
  };

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">
          Officer Profile — {officer.name}
        </h2>
        <Link
          to="/officers"
          className="text-blue-600 hover:text-blue-800 font-medium"
        >
          ← Back to Officers
        </Link>
      </div>

      {/* Profile Card */}
      <div className="bg-white shadow-lg rounded-xl p-6 max-w-3xl mx-auto">
        <div className="flex items-center space-x-6 border-b pb-4 mb-4">
          <img
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(officer.name)}&background=0D8ABC&color=fff`}
            alt={officer.name}
            className="w-24 h-24 rounded-full border-4 border-blue-500"
          />
          <div>
            <h3 className="text-xl font-bold text-gray-800">{officer.name}</h3>
            <p className="text-gray-600">{officer.role}</p>
            <span
              className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-semibold ${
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
            <span className="font-semibold">Reports Handled:</span>{" "}
            {officer.reportsHandled}
          </p>
        </div>

        {/* Reports Summary Section */}
        <div className="mt-6">
          <h4 className="text-lg font-semibold text-gray-800 mb-3">
            Recent Reports
          </h4>
          <ul className="space-y-2">
            <li className="bg-gray-100 p-3 rounded hover:bg-gray-200 transition">
              <Link to="/reports/1" className="text-blue-600 hover:underline">
                #001 - Misconduct in Procurement
              </Link>
            </li>
            <li className="bg-gray-100 p-3 rounded hover:bg-gray-200 transition">
              <Link to="/reports/2" className="text-blue-600 hover:underline">
                #002 - Harassment Case
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default OfficerDetails;
