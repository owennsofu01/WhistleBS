const bcrypt = require("bcrypt");
const { createUser, createOfficer, getDepartments, findUserByIdentifier } = require("../models/userModels");

// Register officer
const registerOfficer = async (req, res) => {
  const { username, email, password, name, department_id } = req.body;

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await createUser(username, email, hashedPassword, "officer");
    await createOfficer(user.id, name, department_id);

    res.status(201).json({ message: "Officer registered successfully", user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// Get all departments
const getAllDepartments = async (req, res) => {
  try {
    const departments = await getDepartments();
    res.json(departments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch departments" });
  }
};

// Login
const loginUser = async (req, res) => {
  const { identifier, password } = req.body;

  try {
    const user = await findUserByIdentifier(identifier);
    if (!user) return res.status(401).json({ error: "Invalid username/email or password" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: "Invalid username/email or password" });

    const { password: _, ...userInfo } = user;
    res.json({ message: "Login successful", user: userInfo });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

module.exports = { registerOfficer, getAllDepartments, loginUser };
