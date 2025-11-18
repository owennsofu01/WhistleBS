import React, { useState } from "react";
import { FiUserPlus, FiEdit2, FiTrash2, FiX, FiSave } from "react-icons/fi";

const ManageUsers: React.FC = () => {
  const [users, setUsers] = useState([
    { id: 1, name: "John Banda", role: "Compliance Officer", department: "Legal" },
    { id: 2, name: "Mary Zulu", role: "Auditor", department: "Audit" },
    { id: 3, name: "Peter Mwape", role: "Branch Manager", department: "Operations" },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [newUser, setNewUser] = useState({ name: "", role: "", department: "" });
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewUser({ ...newUser, [e.target.name]: e.target.value });
  };

  // Add or update user
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newUser.name || !newUser.role || !newUser.department) {
      alert("Please fill in all fields.");
      return;
    }

    if (editMode && editId !== null) {
      // Update existing user
      const updatedUsers = users.map((user) =>
        user.id === editId ? { ...user, ...newUser } : user
      );
      setUsers(updatedUsers);
      setEditMode(false);
      setEditId(null);
    } else {
      // Add new user
      const newEntry = {
        id: users.length + 1,
        ...newUser,
      };
      setUsers([...users, newEntry]);
    }

    // Reset form
    setNewUser({ name: "", role: "", department: "" });
    setShowForm(false);
  };

  // Delete user
  const handleDelete = (id: number) => {
    setUsers(users.filter((user) => user.id !== id));
  };

  // Edit user
  const handleEdit = (user: { id: number; name: string; role: string; department: string }) => {
    setEditMode(true);
    setEditId(user.id);
    setNewUser({
      name: user.name,
      role: user.role,
      department: user.department,
    });
    setShowForm(true);
  };

  return (
    <div className="p-6 md:p-8 bg-gray-100 min-h-screen">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Manage Users & Roles</h2>

      {/* Header Section */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <p className="text-gray-600">Add or manage users and assign system roles.</p>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setEditMode(false);
            setNewUser({ name: "", role: "", department: "" });
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-blue-700 transition"
        >
          {showForm ? <FiX /> : <FiUserPlus />}
          {showForm ? "Cancel" : "Add User"}
        </button>
      </div>

      {/* Add/Edit User Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-lg shadow-md mb-6 space-y-4"
        >
          <div className="grid md:grid-cols-3 gap-4">
            <input
              type="text"
              name="name"
              placeholder="Full Name"
              value={newUser.name}
              onChange={handleChange}
              className="border p-3 rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              name="role"
              placeholder="Role (e.g. Auditor)"
              value={newUser.role}
              onChange={handleChange}
              className="border p-3 rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              name="department"
              placeholder="Department (e.g. Audit)"
              value={newUser.department}
              onChange={handleChange}
              className="border p-3 rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            className={`${
              editMode ? "bg-yellow-600 hover:bg-yellow-700" : "bg-green-600 hover:bg-green-700"
            } text-white px-6 py-2 rounded-md transition flex items-center gap-2`}
          >
            {editMode ? <FiSave /> : <FiUserPlus />}
            {editMode ? "Update User" : "Save User"}
          </button>
        </form>
      )}

      {/* Users Table */}
      <div className="overflow-x-auto">
        <table className="w-full bg-white rounded-lg shadow overflow-hidden">
          <thead className="bg-blue-600 text-white">
            <tr>
              <th className="p-3 text-left">#</th>
              <th className="p-3 text-left">Name</th>
              <th className="p-3 text-left">Role</th>
              <th className="p-3 text-left">Department</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b hover:bg-gray-50">
                <td className="p-3">{user.id}</td>
                <td className="p-3">{user.name}</td>
                <td className="p-3">{user.role}</td>
                <td className="p-3">{user.department}</td>
                <td className="p-3 text-center flex justify-center gap-3">
                  <button
                    onClick={() => handleEdit(user)}
                    className="text-yellow-600 hover:text-yellow-800"
                  >
                    <FiEdit2 />
                  </button>
                  <button
                    onClick={() => handleDelete(user.id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <FiTrash2 />
                  </button>
                </td>
              </tr>
            ))}

            {users.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="text-center text-gray-500 p-6 italic"
                >
                  No users available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageUsers;
