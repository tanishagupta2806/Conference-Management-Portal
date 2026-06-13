const express = require('express');
const router = express.Router();
const { 
    createConference, 
    getConferences, 
    getConferenceById, 
    deleteConference, 
    addFormToConference, 
    updateConference,
    getAllowlist,
    addToAllowlist,
    bulkAddToAllowlist,
    removeFromAllowlist
} = require('../controllers/conferenceController');
const { protect, admin, chair } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

router.route('/').get(getConferences).post(protect, admin, createConference);
router.route('/:id').get(protect, getConferenceById).put(protect, admin, updateConference).delete(protect, admin, deleteConference);
router.route('/:id/add-form').post(protect, admin, addFormToConference);

// Allowlist Routes
router.route('/:id/allowlist')
    .get(protect, chair, getAllowlist)
    .post(protect, chair, addToAllowlist);

router.route('/:id/allowlist/bulk')
    .post(protect, chair, upload.single('file'), bulkAddToAllowlist);

router.route('/:id/allowlist/:email')
    .delete(protect, chair, removeFromAllowlist);

module.exports = router;
