const { createReport, getAvailableOfficers } = require('../models/reportModel');
const pool = require('../db/database');

// Submit a new report
const submitReport = async (req, res) => {
  try {
    const files = req.files ? req.files.map(f => f.filename) : [];

    const reportData = {
      description: req.body.description || "",
      category: req.body.category || "",
      anonymous: req.body.anonymous === "true" || req.body.anonymous === true,
      name: req.body.name || null,
      email: req.body.email || null,
      person_involved: req.body.person_involved || null,
      assigned_officer_id: req.body.assigned_officer_id
        ? Number(req.body.assigned_officer_id)
        : null,
      files,
      status: "Pending" // default status
    };

    const report = await createReport(reportData);

    res.status(201).json({ message: 'Report submitted successfully', report });
  } catch (err) {
    console.error('Submit report error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Fetch all available officers
const fetchOfficers = async (req, res) => {
  try {
    const officers = await getAvailableOfficers();
    res.json(officers);
  } catch (err) {
    console.error('Fetch officers error:', err);
    res.status(500).json({ error: 'Failed to fetch officers' });
  }
};

// Get report by tracking number
const getReportByTrackingNumber = async (req, res) => {
  const { trackingNumber } = req.params;

  try {
    const result = await pool.query(
      `SELECT r.*, 
       o.name AS assigned_officer_name, 
       u.email AS assigned_officer_email, 
       d.name AS department_name,
       r.created_at
FROM reports r
LEFT JOIN officers o ON r.assigned_officer_id = o.id
LEFT JOIN users u ON o.user_id = u.id
LEFT JOIN departments d ON r.department_id = d.id
WHERE r.tracking_number = $1
LIMIT 1;
`,
      [trackingNumber]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const report = result.rows[0];

    // Format created_at for frontend
    report.created_at = report.created_at
      ? new Date(report.created_at).toISOString()
      : null;

    res.json(report);
  } catch (err) {
    console.error('Get report error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};


// Get all reports
const getAllReports = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*,
             o.name AS assigned_officer_name,
             u.email AS assigned_officer_email,
             d.name AS department_name
      FROM reports r
      LEFT JOIN officers o ON r.assigned_officer_id = o.id
      LEFT JOIN users u ON o.user_id = u.id
      LEFT JOIN departments d ON r.department_id = d.id
      ORDER BY r.created_at DESC
    `);

    const reports = result.rows.map(r => ({
      ...r,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : null,
    }));

    res.json(reports);
  } catch (err) {
    console.error('Error fetching all reports:', err);
    res.status(500).json({ error: 'Server error fetching reports' });
  }
};

const fetchOfficerReports = async (req, res) => {
  const { officerId } = req.params; // now we expect officerId
  try {
    const data = await getReportsForOfficer(officerId); // pass id to model
    res.json(data);
  } catch (err) {
    console.error('Fetch officer reports error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};




module.exports = { submitReport, fetchOfficers, getReportByTrackingNumber, getAllReports,fetchOfficerReports };
