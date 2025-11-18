const pool = require('../db/database');

// Create a new report
const createReport = async (data) => {
  let {
    description = "",
    category = "",
    anonymous = true,
    name = null,
    email = null,
    person_involved = null,
    tracking_number = `TRK-${Date.now()}`,
    assigned_officer_id = null,
    status = "Pending",
    files = [],
  } = data;

  try {
    // 1️⃣ Fetch officer's department
    let department_id = null;
    if (assigned_officer_id) {
      const officerRes = await pool.query(
        "SELECT department_id FROM officers WHERE id = $1",
        [assigned_officer_id]
      );
      if (officerRes.rows.length > 0) {
        department_id = officerRes.rows[0].department_id;
      }
    }

    // 2️⃣ Insert report with correct department
    const result = await pool.query(
      `INSERT INTO reports
       (description, category, anonymous, name, email, person_involved, tracking_number, assigned_officer_id, department_id, status, files, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW())
       RETURNING *`,
      [
        description, category, anonymous, name, email, person_involved,
        tracking_number, assigned_officer_id, department_id, status, JSON.stringify(files)
      ]
    );

    return result.rows[0];
  } catch (err) {
    console.error("Error in createReport:", err);
    throw err;
  }
};

// Get all available officers
const getAvailableOfficers = async () => {
  try {
    const result = await pool.query(
      `SELECT 
    o.id AS id,
    o.name AS name,
    u.email AS email,
    d.name AS department
FROM officers o
JOIN users u ON o.user_id = u.id
JOIN departments d ON o.department_id = d.id
WHERE o.is_available = TRUE;
`
    );
    return result.rows;
  } catch (err) {
    console.error('Error in getAvailableOfficers:', err);
    throw err;
  }
};

// Get all reports for an officer and summary stats
const getReportsForOfficer = async (officerId) => {
  try {
    const result = await pool.query(
      `SELECT r.*, 
              o.name AS assigned_officer_name,
              u.email AS assigned_officer_email,
              d.name AS department_name
       FROM reports r
       LEFT JOIN officers o ON r.assigned_officer_id = o.id
       LEFT JOIN users u ON o.user_id = u.id
       LEFT JOIN departments d ON r.department_id = d.id
       WHERE r.assigned_officer_id = $1
       ORDER BY r.created_at DESC`,
      [officerId]
    );

    const reports = result.rows;

    const totalCases = reports.length;
    const totalPending = reports.filter(r => r.status.toLowerCase() === "pending").length;
    const totalResolved = reports.filter(r => r.status.toLowerCase() === "resolved").length;
    const totalEscalated = reports.filter(r => r.status.toLowerCase() === "escalated").length;

    return {
      reports,
      summary: {
        totalCases,
        totalPending,
        totalResolved,
        totalEscalated
      }
    };
  } catch (err) {
    console.error('Error in getReportsForOfficer:', err);
    throw err;
  }
};


module.exports = { createReport, getAvailableOfficers,getReportsForOfficer  };
