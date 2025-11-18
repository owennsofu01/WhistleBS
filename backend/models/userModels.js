const pool = require("../db/database");

// Create user
const createUser = async (username, email, password, role) => {
  const result = await pool.query(
    "INSERT INTO users (username, email, password, role) VALUES ($1,$2,$3,$4) RETURNING id, username, role",
    [username, email, password, role]
  );
  return result.rows[0];
};

// Create officer
const createOfficer = async (user_id, name, department_id) => {
  await pool.query(
    "INSERT INTO officers (user_id, name, department_id, is_available) VALUES ($1,$2,$3,TRUE)",
    [user_id, name, department_id]
  );
};

// Get departments
const getDepartments = async () => {
  const result = await pool.query("SELECT id, name FROM departments ORDER BY name");
  return result.rows;
};

// Find user by username/email
const findUserByIdentifier = async (identifier) => {
  const result = await pool.query(
    "SELECT id, username, email, password, role FROM users WHERE username=$1 OR email=$1",
    [identifier]
  );
  return result.rows[0];
};

module.exports = { createUser, createOfficer, getDepartments, findUserByIdentifier };
