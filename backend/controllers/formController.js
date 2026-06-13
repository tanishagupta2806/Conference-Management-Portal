const Form = require('../models/Form');

// @desc    Create a custom form for a conference
// @route   POST /api/forms
// @access  Private (Admin or Chair)
const createForm = async (req, res) => {
    try {
        const { title, conferenceId, targetRole, questions } = req.body;

        // Validate that if a chair is creating this, they own the conference
        if (req.user.role === 'CHAIR') {
            const chairConfs = (req.user.conferenceIds || []).map(id => id.toString());
            if (req.user.conferenceId) chairConfs.push(req.user.conferenceId.toString());
            if (!chairConfs.includes(conferenceId)) {
                return res.status(403).json({ message: 'Not authorized for this conference' });
            }
        }

        const newForm = await Form.create({
            title,
            conferenceId,
            targetRole,
            isTemplate: req.body.isTemplate || false,
            createdBy: req.user._id,
            questions
        });

        res.status(201).json(newForm);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get forms for a conference based on user role
// @route   GET /api/forms/:conferenceId
// @access  Private
const getFormsByConference = async (req, res) => {
    try {
        let query = { conferenceId: req.params.conferenceId };

        // If a purpose is passed (e.g. ?purpose=fill), filter forms the user must complete
        if (req.query.purpose === 'fill') {
            query.targetRole = { $in: [req.user.role] };
        } else if (req.user.role === 'AUTHOR') {
            // By default, Authors only ever see forms targeted at them
            query.targetRole = { $in: [req.user.role] };
        }

        const forms = await Form.find(query);
        res.json(forms);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update a specific form (Form Builder edit)
// @route   PUT /api/forms/:id
// @access  Private (Admin or Chair)
const updateForm = async (req, res) => {
    try {
        const form = await Form.findById(req.params.id);
        if (!form) return res.status(404).json({ message: 'Form not found' });

        // Permissions
        if (req.user.role === 'CHAIR') {
            const chairConfs = (req.user.conferenceIds || []).map(id => id.toString());
            if (req.user.conferenceId) chairConfs.push(req.user.conferenceId.toString());
            if (!form.conferenceId || !chairConfs.includes(form.conferenceId.toString())) {
                return res.status(403).json({ message: 'Not authorized to edit this form' });
            }
        }

        form.title = req.body.title || form.title;
        form.questions = req.body.questions || form.questions;
        if (req.body.targetRole) form.targetRole = req.body.targetRole;

        const updatedForm = await form.save();
        res.json(updatedForm);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a specific form
// @route   DELETE /api/forms/:id
// @access  Private (Admin or Chair)
const deleteForm = async (req, res) => {
    try {
        const form = await Form.findById(req.params.id);
        if (!form) return res.status(404).json({ message: 'Form not found' });

        // Permissions
        if (req.user.role === 'CHAIR') {
            const chairConfs = (req.user.conferenceIds || []).map(id => id.toString());
            if (req.user.conferenceId) chairConfs.push(req.user.conferenceId.toString());
            if (!form.conferenceId || !chairConfs.includes(form.conferenceId.toString())) {
                return res.status(403).json({ message: 'Not authorized to delete this form' });
            }
        }

        await form.deleteOne();
        res.json({ message: 'Form removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all global form templates
// @route   GET /api/forms/templates
// @access  Private (Admin)
const getFormTemplates = async (req, res) => {
    try {
        if (req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ message: 'Not authorized as Admin' });
        }
        const templates = await Form.find({ isTemplate: true });
        res.json(templates);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
// @desc    Mark a form as the registration form for its conference
// @route   PUT /api/forms/:id/mark-registration
// @access  Private (Super Admin)
const markAsRegistrationForm = async (req, res) => {
    try {
        const form = await Form.findById(req.params.id);
        if (!form) return res.status(404).json({ message: 'Form not found' });
        if (!form.conferenceId) return res.status(400).json({ message: 'Cannot mark a global template as registration form' });

        const { email, paperId, paperTitle } = req.body;

        // Validate that the mapped question IDs exist in the form
        const questionIds = form.questions.map(q => q.id);
        for (const [field, qId] of Object.entries({ email, paperId, paperTitle })) {
            if (!qId) return res.status(400).json({ message: `Missing mapping for ${field}` });
            if (!questionIds.includes(qId)) {
                return res.status(400).json({ message: `Question ID "${qId}" not found in this form for field "${field}"` });
            }
        }

        // Unset any existing registration form for this conference
        await Form.updateMany(
            { conferenceId: form.conferenceId, isRegistrationForm: true },
            { $set: { isRegistrationForm: false, registrationFieldMapping: {} } }
        );

        // Mark this form
        form.isRegistrationForm = true;
        form.registrationFieldMapping = { email, paperId, paperTitle };
        await form.save();

        res.json(form);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Mark a form as the travel plan form for its conference
// @route   PUT /api/forms/:id/mark-travel-plan
// @access  Private (Super Admin)
const markAsTravelPlanForm = async (req, res) => {
    try {
        const form = await Form.findById(req.params.id);
        if (!form) return res.status(404).json({ message: 'Form not found' });
        if (!form.conferenceId) return res.status(400).json({ message: 'Cannot mark a global template as travel plan form' });

        const { arrivalDate, departureDate } = req.body;

        // Validate that the mapped question IDs exist in the form
        const questionIds = form.questions.map(q => q.id);
        for (const [field, qId] of Object.entries({ arrivalDate, departureDate })) {
            if (!qId) return res.status(400).json({ message: `Missing mapping for ${field}` });
            if (!questionIds.includes(qId)) {
                return res.status(400).json({ message: `Question ID "${qId}" not found in this form for field "${field}"` });
            }
        }

        // Unset any existing travel plan form for this conference
        await Form.updateMany(
            { conferenceId: form.conferenceId, isTravelPlanForm: true },
            { $set: { isTravelPlanForm: false, travelPlanFieldMapping: {} } }
        );

        // Mark this form
        form.isTravelPlanForm = true;
        form.travelPlanFieldMapping = { arrivalDate, departureDate };
        await form.save();

        res.json(form);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createForm, getFormsByConference, updateForm, getFormTemplates, deleteForm, markAsRegistrationForm, markAsTravelPlanForm };
