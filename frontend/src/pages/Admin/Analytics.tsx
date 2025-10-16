import React from "react";
import { FiBarChart2, FiUsers, FiActivity } from "react-icons/fi";

const Analytics: React.FC = () => {
  return (
    <div className="p-8 bg-gray-100 min-h-screen">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">System Analytics</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
          <div>
            <p className="text-gray-500 font-medium">Total Reports Processed</p>
            <h3 className="text-2xl font-bold text-gray-800">34</h3>
          </div>
          <FiBarChart2 className="text-blue-600 text-3xl" />
        </div>

        <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
          <div>
            <p className="text-gray-500 font-medium">Active Users</p>
            <h3 className="text-2xl font-bold text-gray-800">120</h3>
          </div>
          <FiUsers className="text-green-600 text-3xl" />
        </div>

        <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
          <div>
            <p className="text-gray-500 font-medium">System Uptime</p>
            <h3 className="text-2xl font-bold text-gray-800">99.9%</h3>
          </div>
          <FiActivity className="text-purple-600 text-3xl" />
        </div>
      </div>

      <div className="bg-white p-8 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">Performance Insights</h3>
        <p className="text-gray-600">
          This section will include charts and visual statistics showing report
          trends, category distribution, and user engagement once analytics data
          is integrated.
        </p>
      </div>
    </div>
  );
};

export default Analytics;
