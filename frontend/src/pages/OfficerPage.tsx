import React, { useState } from "react";
import { Link } from "react-router-dom";

interface Officer {
  id: number;
  name: string;
  department: string;
  role: string;
  status: string;
}

const OfficerPage: React.FC = () => {
  const [officers, setOfficers] = useState<Officer[]>([
    { id: 1, name: "John Banda", department: "Legal", role: "Compliance Officer", status: "Active" },
    { id: 2, name: "Mary Zulu", department: "Audit", role: "Auditor", status: "Active" },
    { id: 3, name: "Peter Mwape", department: "Credit", role: "Loan Officer", status: "On Leave" },
  ]);

  const [showModal, setShowModal] = useState(false);
  const [newOfficer, setNewOfficer] = useState({ name: "", department: "", role: "", status: "Active" });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setNewOfficer({ ...newOfficer, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextId = officers.length + 1;
    setOfficers([...officers, { id: nextId, ...newOfficer }]);
    setShowModal(false);
    setNewOfficer({ name: "", department: "", role: "", status: "Active" });
  };

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      {/* Page Title */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Officers Management</h2>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
        >
          + Add Officer
        </button>
      </div>

      {/* Table Section */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="w-full border-collapse">
          <thead className="bg-blue-600 text-white">
            <tr>
              <th className="p-3 text-left">ID</th>
              <th className="p-3 text-left">Name</th>
              <th className="p-3 text-left">Department</th>
              <th className="p-3 text-left">Role</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {officers.map((officer) => (
              <tr key={officer.id} className="border-b hover:bg-gray-100 transition">
                <td className="p-3">{officer.id}</td>
                <td className="p-3 font-medium text-gray-700">{officer.name}</td>
                <td className="p-3">{officer.department}</td>
                <td className="p-3">{officer.role}</td>
                <td className="p-3">
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      officer.status === "Active"
                        ? "bg-green-100 text-green-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {officer.status}
                  </span>
                </td>
                <td className="p-3 text-center">
                  <Link
                    to={`/officers/${officer.id}`}
                    className="text-blue-600 hover:text-blue-800 font-semibold"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-4">Add New Officer</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-medium mb-1">Name</label>
                <input
                  type="text"
                  name="name"
                  value={newOfficer.name}
                  onChange={handleChange}
                  className="w-full border rounded p-2"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Department</label>
                <input
                  type="text"
                  name="department"
                  value={newOfficer.department}
                  onChange={handleChange}
                  className="w-full border rounded p-2"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Role</label>
                <input
                  type="text"
                  name="role"
                  value={newOfficer.role}
                  onChange={handleChange}
                  className="w-full border rounded p-2"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Status</label>
                <select
                  name="status"
                  value={newOfficer.status}
                  onChange={handleChange}
                  className="w-full border rounded p-2"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded bg-gray-300 hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
                >
                  Add Officer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OfficerPage;
