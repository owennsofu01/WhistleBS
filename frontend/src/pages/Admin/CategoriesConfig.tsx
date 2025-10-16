import React, { useState } from "react";
import { FiPlus, FiTrash2, FiX } from "react-icons/fi";

const CategoriesConfig: React.FC = () => {
  const [categories, setCategories] = useState(["Corruption", "Fraud", "Harassment"]);
  const [newCategory, setNewCategory] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Add category
  const addCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCategory.trim() === "") {
      alert("Please enter a category name.");
      return;
    }

    if (categories.includes(newCategory.trim())) {
      alert("Category already exists!");
      return;
    }

    setCategories([...categories, newCategory.trim()]);
    setNewCategory("");
    setShowForm(false);
  };

  // Delete category
  const deleteCategory = (index: number) => {
    const updated = categories.filter((_, i) => i !== index);
    setCategories(updated);
  };

  return (
    <div className="p-6 md:p-8 bg-gray-100 min-h-screen">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Configure Categories</h2>

      {/* Header Section */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <p className="text-gray-600">Add, edit, or remove categories for reports.</p>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-blue-700 transition"
        >
          {showForm ? <FiX /> : <FiPlus />}
          {showForm ? "Cancel" : "Add Category"}
        </button>
      </div>

      {/* Add Category Form */}
      {showForm && (
        <form
          onSubmit={addCategory}
          className="bg-white p-6 rounded-lg shadow-md mb-6 space-y-4"
        >
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Enter new category"
            className="border border-gray-300 rounded-md px-4 py-2 w-full focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition"
          >
            Save Category
          </button>
        </form>
      )}

      {/* Category List */}
      <div className="bg-white p-6 rounded-lg shadow overflow-x-auto">
        {categories.length > 0 ? (
          <ul className="divide-y">
            {categories.map((category, index) => (
              <li
                key={index}
                className="flex justify-between items-center py-3 px-2 hover:bg-gray-50 transition"
              >
                <span className="text-gray-800 font-medium">{category}</span>
                <button
                  onClick={() => deleteCategory(index)}
                  className="text-red-600 hover:text-red-800 transition"
                  title="Delete category"
                >
                  <FiTrash2 />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-center text-gray-500 py-6 italic">No categories available.</p>
        )}
      </div>
    </div>
  );
};

export default CategoriesConfig;
