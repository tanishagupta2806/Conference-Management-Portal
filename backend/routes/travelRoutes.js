const express = require('express');
const router = express.Router();
const { protect, admin, chair } = require('../middleware/authMiddleware');
const {
    getTravelPlans,
    getMyTravelPlan,
    requestTravelChange,
    approveChangeRequest,
    rejectChangeRequest,
    getTravelLogs
} = require('../controllers/travelController');

// Admin/Chair: Get all travel plans for a conference
router.get('/:conferenceId', protect, chair, getTravelPlans);

// Admin/Chair: Get travel change logs
router.get('/:conferenceId/logs', protect, chair, getTravelLogs);

// Author: Get my travel plan
router.get('/:conferenceId/my', protect, getMyTravelPlan);

// Author: Request a change to travel plan
router.post('/:conferenceId/request-change', protect, requestTravelChange);

// Admin: Approve/Reject change requests
router.put('/change-request/:id/approve', protect, admin, approveChangeRequest);
router.put('/change-request/:id/reject', protect, admin, rejectChangeRequest);

module.exports = router;
