const express = require('express');
const router = express.Router();
const { getPapersByConference, uploadExpectedPapers, getReconciliation } = require('../controllers/paperController');
const { protect, chair } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

router.route('/:conferenceId').get(protect, chair, getPapersByConference);
router.route('/:conferenceId/expected').post(protect, chair, upload.single('file'), uploadExpectedPapers);
router.route('/:conferenceId/reconciliation').get(protect, chair, getReconciliation);

module.exports = router;
