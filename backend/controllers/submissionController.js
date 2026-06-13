const Submission = require('../models/Submission');
const xlsx = require('xlsx');
const Form = require('../models/Form');
const TravelChangeRequest = require('../models/TravelChangeRequest');

// @desc    Submit form answers
// @route   POST /api/submissions
// @access  Private (Author or Chair depending on form)
const createSubmission = async (req, res) => {
    try {
        const { formId, conferenceId, answers } = req.body;
        let parsedAnswers = typeof answers === 'string' ? JSON.parse(answers) : answers;

        // Handle files if any were uploaded
        if (req.files && req.files.length > 0) {
            req.files.forEach(file => {
                // Map the fieldname (which should be the question ID) to the file path
                parsedAnswers[file.fieldname] = `/${file.path}`;
            });
        }

        const submission = await Submission.create({
            formId,
            conferenceId,
            userId: req.user._id,
            answers: parsedAnswers
        });

        res.status(201).json(submission);
    } catch (error) {
        if (error.code === 11000) {
            // Duplicate submission — check if this is a travel plan form
            try {
                const form = await Form.findById(req.body.formId);
                if (form && form.isTravelPlanForm) {
                    let parsedAnswers = typeof req.body.answers === 'string' ? JSON.parse(req.body.answers) : req.body.answers;

                    // Handle files for change request too
                    if (req.files && req.files.length > 0) {
                        req.files.forEach(file => {
                            parsedAnswers[file.fieldname] = `/${file.path}`;
                        });
                    }

                    const existingSubmission = await Submission.findOne({
                        formId: req.body.formId,
                        conferenceId: req.body.conferenceId,
                        userId: req.user._id
                    });

                    // Check for existing pending request
                    const existingPending = await TravelChangeRequest.findOne({
                        submissionId: existingSubmission._id,
                        status: 'PENDING'
                    });

                    if (existingPending) {
                        existingPending.proposedAnswers = parsedAnswers;
                        await existingPending.save();
                        return res.json({ changeRequest: existingPending, message: 'Your change request has been updated.' });
                    }

                    const changeRequest = await TravelChangeRequest.create({
                        submissionId: existingSubmission._id,
                        formId: req.body.formId,
                        conferenceId: req.body.conferenceId,
                        userId: req.user._id,
                        proposedAnswers: parsedAnswers,
                        status: 'PENDING'
                    });

                    return res.status(201).json({ changeRequest, message: 'Change request submitted for admin approval.' });
                }
            } catch (innerError) {
                return res.status(500).json({ message: innerError.message });
            }
            return res.status(400).json({ message: 'You have already submitted this form.' });
        }
        res.status(500).json({ message: error.message });
    }
};

// @desc    Export form submissions to Excel
// @route   GET /api/submissions/export/:formId
// @access  Private (Admin or Chair)
const exportSubmissions = async (req, res) => {
    try {
        const form = await Form.findById(req.params.formId);
        if (!form) return res.status(404).json({ message: 'Form not found' });

        // Permissions
        if (req.user.role === 'CHAIR') {
            const chairConfs = (req.user.conferenceIds || []).map(id => id.toString());
            if (req.user.conferenceId) chairConfs.push(req.user.conferenceId.toString());
            if (!chairConfs.includes(form.conferenceId.toString())) {
                return res.status(403).json({ message: 'Not authorized to export this form' });
            }
        }

        const submissions = await Submission.find({ formId: req.params.formId }).populate('userId', 'name email');

        // Transform submissions into a flat array of objects for Excel
        const data = submissions.map(sub => {
            const row = {
                'Submitted By': sub.userId ? sub.userId.name : 'Unknown',
                'Email': sub.userId ? sub.userId.email : 'Unknown',
                'Date Submitted': sub.createdAt.toISOString()
            };

            // Match answer IDs to the question labels
            form.questions.forEach(q => {
                const answer = sub.answers.get(q.id);
                row[q.label] = Array.isArray(answer) ? answer.join(', ') : answer || 'N/A';
            });

            return row;
        });

        // Create Excel workbook
        const ws = xlsx.utils.json_to_sheet(data);
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, 'Submissions');

        const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });

        res.setHeader('Content-Disposition', `attachment; filename="${form.title.replace(/ /g, '_')}_Responses.xlsx"`);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(buffer);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get user's submissions for a given conference
// @route   GET /api/submissions/:conferenceId/my
// @access  Private (Author or Chair)
const getMySubmissions = async (req, res) => {
    try {
        const submissions = await Submission.find({
            conferenceId: req.params.conferenceId,
            userId: req.user._id
        });
        res.json(submissions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createSubmission, exportSubmissions, getMySubmissions };
