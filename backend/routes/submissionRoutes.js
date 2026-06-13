const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { createSubmission, exportSubmissions, getMySubmissions } = require('../controllers/submissionController');
const { protect, chair } = require('../middleware/authMiddleware');

// 'answers' is a JSON string in formData. 'files' will contain any dynamic file uploads.
// Because we don't know the exact fieldnames (it's dynamic), we accept any uploaded file using upload.any()
router.post('/', protect, upload.any(), createSubmission);

// Admins and Chairs can export
// Admins and Chairs can export
router.get('/export/:formId', protect, exportSubmissions);

// Authors and Chairs can view their own submissions
router.get('/:conferenceId/my', protect, getMySubmissions);

module.exports = router;
