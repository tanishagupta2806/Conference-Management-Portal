const express = require('express');
const router = express.Router();
const { createForm, getFormsByConference, updateForm, getFormTemplates, deleteForm, markAsRegistrationForm, markAsTravelPlanForm } = require('../controllers/formController');
const { protect, chair, admin } = require('../middleware/authMiddleware');

router.route('/templates').get(protect, admin, getFormTemplates);
router.route('/').post(protect, chair, createForm);
router.route('/:id/mark-registration').put(protect, admin, markAsRegistrationForm);
router.route('/:id/mark-travel-plan').put(protect, admin, markAsTravelPlanForm);
router.route('/:conferenceId').get(protect, getFormsByConference);
router.route('/:id').put(protect, chair, updateForm).delete(protect, chair, deleteForm);

module.exports = router;
