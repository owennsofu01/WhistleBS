const express = require("express");
const cors = require("cors");
const pool = require("./db/database"); // PostgreSQL pool
const userRoutes = require("./routes/userRoutes");
const reportRoutes = require("./routes/reportRoutes"); // <- import this
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads')); // serve uploaded files

// Test DB route
app.get("/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({ status: "connected", time: result.rows[0].now });
  } catch (err) {
    console.error("DB connection error:", err);
    res.status(500).json({ status: "error", error: err.message });
  }
});

// API routes
app.use("/api", userRoutes);
app.use("/api/reports", reportRoutes);
 // <- now correctly imported

// Root route
app.get("/", (req, res) => res.send("WhistleBS backend running..."));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
