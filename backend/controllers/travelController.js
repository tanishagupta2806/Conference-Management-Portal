const Submission = require('../models/Submission');
const Form = require('../models/Form');
const TravelChangeRequest = require('../models/TravelChangeRequest');

// @desc    Get all travel plan submissions + change requests for a conference (Admin view)
// @route   GET /api/travel/:conferenceId
// @access  Private (Admin or Chair)
const getTravelPlans = async (req, res) => {
    try {
        const conferenceId = req.params.conferenceId;

        // Find the travel plan form for this conference
        const travelForm = await Form.findOne({ conferenceId, isTravelPlanForm: true });
        if (!travelForm) {
            return res.json({ form: null, submissions: [] });
        }

        // Get all submissions for this form
        const submissions = await Submission.find({ formId: travelForm._id, conferenceId })
            .populate('userId', 'name email');

        // Get all change requests for this form
        const changeRequests = await TravelChangeRequest.find({ formId: travelForm._id, conferenceId })
            .sort({ createdAt: -1 });

        // Build response: for each submission, attach the latest change request
        const result = submissions.map(sub => {
            const latestRequest = changeRequests.find(
                cr => cr.submissionId.toString() === sub._id.toString() && cr.status === 'PENDING'
            );
            return {
                submission: sub,
                pendingChangeRequest: latestRequest || null
            };
        });

        res.json({ form: travelForm, submissions: result });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get my travel plan for a conference (Author view)
// @route   GET /api/travel/:conferenceId/my
// @access  Private (Author)
const getMyTravelPlan = async (req, res) => {
    try {
        const conferenceId = req.params.conferenceId;

        const travelForm = await Form.findOne({ conferenceId, isTravelPlanForm: true });
        if (!travelForm) {
            return res.json({ form: null, submission: null, pendingChangeRequest: null });
        }

        const submission = await Submission.findOne({
            formId: travelForm._id,
            conferenceId,
            userId: req.user._id
        });

        let pendingChangeRequest = null;
        if (submission) {
            pendingChangeRequest = await TravelChangeRequest.findOne({
                submissionId: submission._id,
                status: 'PENDING'
            }).sort({ createdAt: -1 });
        }

        res.json({ form: travelForm, submission, pendingChangeRequest });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Author requests a change to their travel plan
// @route   POST /api/travel/:conferenceId/request-change
// @access  Private (Author)
const requestTravelChange = async (req, res) => {
    try {
        const conferenceId = req.params.conferenceId;
        const { answers } = req.body;

        const travelForm = await Form.findOne({ conferenceId, isTravelPlanForm: true });
        if (!travelForm) {
            return res.status(404).json({ message: 'No travel plan form found for this conference' });
        }

        const submission = await Submission.findOne({
            formId: travelForm._id,
            conferenceId,
            userId: req.user._id
        });

        if (!submission) {
            return res.status(400).json({ message: 'You have not submitted the travel plan yet' });
        }

        // Check if there's already a pending request
        const existingPending = await TravelChangeRequest.findOne({
            submissionId: submission._id,
            status: 'PENDING'
        });

        if (existingPending) {
            // Update the existing pending request instead of creating a new one
            existingPending.proposedAnswers = answers;
            await existingPending.save();
            return res.json(existingPending);
        }

        const changeRequest = await TravelChangeRequest.create({
            submissionId: submission._id,
            formId: travelForm._id,
            conferenceId,
            userId: req.user._id,
            proposedAnswers: answers,
            status: 'PENDING'
        });

        res.status(201).json(changeRequest);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Approve a travel change request
// @route   PUT /api/travel/change-request/:id/approve
// @access  Private (Admin)
const approveChangeRequest = async (req, res) => {
    try {
        const changeRequest = await TravelChangeRequest.findById(req.params.id);
        if (!changeRequest) return res.status(404).json({ message: 'Change request not found' });
        if (changeRequest.status !== 'PENDING') {
            return res.status(400).json({ message: 'This request has already been processed' });
        }

        // Copy proposed answers into the original submission
        const submission = await Submission.findById(changeRequest.submissionId);
        if (!submission) return res.status(404).json({ message: 'Original submission not found' });

        submission.answers = changeRequest.proposedAnswers;
        await submission.save();

        changeRequest.status = 'APPROVED';
        await changeRequest.save();

        res.json({ message: 'Change request approved', changeRequest });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Reject a travel change request
// @route   PUT /api/travel/change-request/:id/reject
// @access  Private (Admin)
const rejectChangeRequest = async (req, res) => {
    try {
        const changeRequest = await TravelChangeRequest.findById(req.params.id);
        if (!changeRequest) return res.status(404).json({ message: 'Change request not found' });
        if (changeRequest.status !== 'PENDING') {
            return res.status(400).json({ message: 'This request has already been processed' });
        }

        changeRequest.status = 'REJECTED';
        await changeRequest.save();

        res.json({ message: 'Change request rejected', changeRequest });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all travel plan change logs (Admin view)
// @route   GET /api/travel/:conferenceId/logs
// @access  Private (Admin or Chair)
const getTravelLogs = async (req, res) => {
    try {
        const conferenceId = req.params.conferenceId;

        const travelForm = await Form.findOne({ conferenceId, isTravelPlanForm: true });
        if (!travelForm) {
            return res.json({ form: null, logs: [] });
        }

        const logs = await TravelChangeRequest.find({ formId: travelForm._id, conferenceId })
            .populate('userId', 'name email')
            .sort({ createdAt: -1 });

        res.json({ form: travelForm, logs });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getTravelPlans, getMyTravelPlan, requestTravelChange, approveChangeRequest, rejectChangeRequest, getTravelLogs };
