const express = require('express');
const router = express.Router();
const {
  submitReport,
  fetchOfficers,
  getReportByTrackingNumber,
  getAllReports,
  fetchOfficerReports
} = require('../controllers/reportController');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

// Submit a new report
router.post('/', upload.array('files'), submitReport);

// Get all reports
router.get('/all', getAllReports);

// Get a single report by tracking number
router.get('/track/:trackingNumber', getReportByTrackingNumber);

// Get reports for a specific officer
router.get('/officer/:officerId', fetchOfficerReports);

// Get all available officers
router.get('/officers', fetchOfficers);

module.exports = router;
