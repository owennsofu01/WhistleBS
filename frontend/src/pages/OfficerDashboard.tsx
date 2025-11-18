import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  FiUsers,
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiFileText,
} from "react-icons/fi";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

interface Report {
  title: string;
  description: string;
  category: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  person_involved?: string;
  files?: any[];
  tracking_number: string;
  assigned_officer_name?: string;
  assigned_officer_email?: string;
  department_name?: string;
  status: string;
}

interface Props {
  loggedInOfficer: any; // { username, role }
}

const COLORS = ["#AD974F", "#8E793E", "#231F20", "#EAEAEA"];

const OfficerDashboard: React.FC<Props> = ({ loggedInOfficer }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [users] = useState<number>(18); // Example static user count
  const username = loggedInOfficer?.username || loggedInOfficer;

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/reports/all");
        const data: Report[] = await res.json();
        setReports(Array.isArray(data) ? data : []); // ensure it's an array
      } catch (err) {
        console.error("Error fetching reports:", err);
        setReports([]);
      }
    };

    fetchReports();
  }, []);

  // Calculate stats
  const totalCases = reports.length;
  const pending = reports.filter((r) => r.status === "Pending").length;
  const resolved = reports.filter((r) => r.status === "Resolved").length;
  const escalated = reports.filter((r) => r.status === "Escalated").length;
  const anonymous = reports.filter((r) => r.anonymous).length;

  // Category breakdown
  const categoryData = Object.entries(
    reports.reduce((acc, r) => {
      acc[r.category] = (acc[r.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([category, value]) => ({ category, value }));

  // Trend data example
  const trendData = [
    { month: "Jan", reports: 3 },
    { month: "Feb", reports: 5 },
    { month: "Mar", reports: 4 },
    { month: "Apr", reports: 6 },
    { month: "May", reports: 3 },
    { month: "Jun", reports: 7 },
  ];

  // Mock recent activity
  const activities = [
    { text: "New report submitted", time: "2h ago" },
    { text: "Case escalated to officer", time: "5h ago" },
    { text: "Case resolved successfully", time: "1d ago" },
  ];

  return (
    <div className="min-h-screen bg-[#EAEAEA] p-6 md:p-10">
      <h2 className="text-3xl font-bold text-[#231F20] mb-6">
        Welcome, {username}
      </h2>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        <KpiCard icon={<FiFileText />} label="Total Cases" value={totalCases} color="#8E793E" />
        <KpiCard icon={<FiClock />} label="Pending" value={pending} color="#AD974F" />
        <KpiCard icon={<FiCheckCircle />} label="Resolved" value={resolved} color="#231F20" />
        <KpiCard icon={<FiAlertTriangle />} label="Escalated" value={escalated} color="#D97706" />
        <KpiCard icon={<FiUsers />} label="Anonymous" value={anonymous} color="#8B5CF6" />

        {/* Extra for officer */}
        <KpiCard icon={<FiUsers />} label="Total Users" value={users} color="#22C55E" />
        <KpiCard icon={<FiFileText />} label="Categories" value={categoryData.length} color="#F59E0B" />
      </div>

      {/* CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div className="bg-white rounded-2xl p-6 shadow-md">
          <h3 className="text-lg font-semibold text-[#231F20] mb-4">Reports Trend Over Time</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="reports" stroke="#AD974F" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-md">
          <h3 className="text-lg font-semibold text-[#231F20] mb-4">Reports by Category</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={categoryData} dataKey="value" nameKey="category" outerRadius={120} label>
                {categoryData.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* RECENT ACTIVITY + REPORT LIST */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl p-6 shadow-md">
          <h3 className="text-lg font-semibold text-[#231F20] mb-4">Recent Activity</h3>
          <ul className="divide-y">
            {activities.map((act, i) => (
              <li key={i} className="py-3 flex justify-between text-gray-700">
                <span>{act.text}</span>
                <span className="text-sm text-gray-500">{act.time}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-md">
          <h3 className="text-lg font-semibold text-[#231F20] mb-4">Reports Assigned to You</h3>
          {reports.length === 0 ? (
            <p className="text-gray-600">No reports available.</p>
          ) : (
            <div className="grid gap-4">
              {reports.map((report) => (
                <Link
                  key={report.tracking_number}
                  to={`/reports/${report.tracking_number}`}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow transition bg-[#F9F9F9]"
                >
                  <h4 className="font-semibold text-[#231F20]">{report.title || report.category}</h4>
                  <p className="text-sm text-gray-600">
                    Officer: {report.assigned_officer_name} | Email: {report.assigned_officer_email || "N/A"}
                  </p>
                  <p className="text-xs text-gray-500">
                    Status: {report.status} | {report.anonymous ? "Anonymous" : "Identified"}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// KPI Card component
const KpiCard: React.FC<{ icon: React.ReactNode; label: string; value: number; color: string }> = ({
  icon,
  label,
  value,
  color,
}) => (
  <div className="flex flex-col items-center justify-center p-6 rounded-2xl shadow-md text-white" style={{ backgroundColor: color }}>
    <div className="text-3xl mb-2">{icon}</div>
    <h4 className="text-lg font-semibold">{label}</h4>
    <p className="text-2xl font-bold">{value}</p>
  </div>
);

export default OfficerDashboard;
