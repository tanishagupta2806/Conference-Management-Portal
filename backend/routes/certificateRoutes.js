const express = require('express');
const router = express.Router();
const { uploadCertificate, bulkUploadCertificates, getCertificatesByConference, deleteCertificate, getMyCertificates } = require('../controllers/certificateController');
const { protect, admin, chair } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

// Author: get their own certificates (must be before :conferenceId to avoid route conflict)
router.route('/my').get(protect, getMyCertificates);

// Admin: upload a certificate for an author
router.route('/:conferenceId/upload').post(protect, admin, upload.single('certificate'), uploadCertificate);

// Admin: bulk upload certificates (filename-based routing)
router.route('/:conferenceId/bulk-upload').post(protect, admin, upload.array('certificates', 50), bulkUploadCertificates);

// Admin/Chair: list all certificates for a conference
router.route('/:conferenceId').get(protect, chair, getCertificatesByConference);

// Admin: delete a certificate
router.route('/:id').delete(protect, admin, deleteCertificate);

module.exports = router;
