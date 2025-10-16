import React from "react";
import { FiActivity, FiServer, FiClock } from "react-icons/fi";

const SystemMonitoring: React.FC = () => {
  const logs = [
    { id: 1, event: "User login - Admin", time: "2025-10-16 09:30" },
    { id: 2, event: "System backup completed", time: "2025-10-16 08:15" },
    { id: 3, event: "Database sync success", time: "2025-10-15 22:45" },
  ];

  return (
    <div className="p-8 bg-gray-100 min-h-screen">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">System Monitoring</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
          <div>
            <p className="text-gray-500 font-medium">System Status</p>
            <h3 className="text-2xl font-bold text-green-600">Operational</h3>
          </div>
          <FiActivity className="text-green-600 text-3xl" />
        </div>

        <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
          <div>
            <p className="text-gray-500 font-medium">Server Load</p>
            <h3 className="text-2xl font-bold text-gray-800">32%</h3>
          </div>
          <FiServer className="text-blue-600 text-3xl" />
        </div>

        <div className="bg-white p-6 rounded-lg shadow flex items-center justify-between">
          <div>
            <p className="text-gray-500 font-medium">Last Backup</p>
            <h3 className="text-2xl font-bold text-gray-800">2 hours ago</h3>
          </div>
          <FiClock className="text-yellow-500 text-3xl" />
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">Recent Activity Logs</h3>
        <ul className="space-y-3">
          {logs.map((log) => (
            <li key={log.id} className="flex justify-between border-b pb-2 text-gray-700">
              <span>{log.event}</span>
              <span className="text-gray-500 text-sm">{log.time}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default SystemMonitoring;
