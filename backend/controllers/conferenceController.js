const Conference = require('../models/Conference');
const Form = require('../models/Form');
const Submission = require('../models/Submission');
const Paper = require('../models/Paper');
const User = require('../models/User');
const AuthorAllowlist = require('../models/AuthorAllowlist');
const xlsx = require('xlsx');
const jwt = require('jsonwebtoken');

// @desc    Create a new conference
// @route   POST /api/conferences
// @access  Private/SuperAdmin
const createConference = async (req, res) => {
    try {
        const { name, shortName, earlyBirdDeadline, registrationCategories, selectedTemplateIds } = req.body;

        const conference = await Conference.create({
            name,
            shortName,
            earlyBirdDeadline,
            registrationCategories,
            createdBy: req.user._id
        });

        // Clone the dynamically selected Template Forms to this specific Conference
        let templates = [];
        if (selectedTemplateIds && Array.isArray(selectedTemplateIds) && selectedTemplateIds.length > 0) {
            templates = await Form.find({ _id: { $in: selectedTemplateIds }, isTemplate: true });
        } else if (!selectedTemplateIds) {
            // Fallback to clone all if not explicitly specified (backward compatibility)
            templates = await Form.find({ isTemplate: true });
        }

        if (templates.length > 0) {
            const clonedForms = templates.map(template => ({
                title: template.title,
                conferenceId: conference._id,
                targetRole: template.targetRole,
                isTemplate: false,
                createdBy: req.user._id,
                questions: template.questions // Clones the schema
            }));
            await Form.insertMany(clonedForms);
        }

        res.status(201).json(conference);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all conferences
// @route   GET /api/conferences
// @access  Public
const getConferences = async (req, res) => {
    try {
        let conferences = await Conference.find({});
        
        let token;
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const user = await User.findById(decoded.id).select('-password');
                
                if (user && user.role === 'AUTHOR') {
                    const allowedList = await AuthorAllowlist.find({ email: user.email });
                    const allowedConferenceIds = allowedList.map(item => item.conferenceId.toString());
                    
                    conferences = conferences.filter(conf => 
                        allowedConferenceIds.includes(conf._id.toString())
                    );
                }
            } catch (error) {
                // Ignore token errors for public route
            }
        }
        res.json(conferences);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update a conference
// @route   PUT /api/conferences/:id
// @access  Private/SuperAdmin
const updateConference = async (req, res) => {
    try {
        const { name, shortName, earlyBirdDeadline, registrationCategories } = req.body;
        const conference = await Conference.findById(req.params.id);

        if (!conference) {
            return res.status(404).json({ message: 'Conference not found' });
        }

        conference.name = name || conference.name;
        conference.shortName = shortName || conference.shortName;
        conference.earlyBirdDeadline = earlyBirdDeadline || conference.earlyBirdDeadline;
        conference.registrationCategories = registrationCategories || conference.registrationCategories;

        const updatedConference = await conference.save();
        res.json(updatedConference);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a conference
// @route   DELETE /api/conferences/:id
// @access  Private/SuperAdmin
const deleteConference = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id);
        if (!conference) {
            return res.status(404).json({ message: 'Conference not found' });
        }

        // Cascade delete associated data
        await Form.deleteMany({ conferenceId: conference._id });
        await Submission.deleteMany({ conferenceId: conference._id });
        if (Paper) {
            await Paper.deleteMany({ conferenceId: conference._id });
        }

        // Remove this conference from all Chair users' conferenceIds arrays
        await User.updateMany(
            { role: 'CHAIR', conferenceIds: conference._id },
            { $pull: { conferenceIds: conference._id } }
        );
        // Delete any Chair users who now have zero conferences
        await User.deleteMany({ role: 'CHAIR', conferenceIds: { $size: 0 } });

        await conference.deleteOne();
        res.json({ message: 'Conference and associated data removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get conference by ID
// @route   GET /api/conferences/:id
// @access  Public or Protected
const getConferenceById = async (req, res) => {
    try {
        const conference = await Conference.findById(req.params.id);
        if (!conference) {
            return res.status(404).json({ message: 'Conference not found' });
        }
        res.json(conference);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Add a form template to an existing conference
// @route   POST /api/conferences/:id/add-form
// @access  Private/SuperAdmin
const addFormToConference = async (req, res) => {
    try {
        const { templateId } = req.body;
        const conference = await Conference.findById(req.params.id);
        if (!conference) {
            return res.status(404).json({ message: 'Conference not found' });
        }

        const template = await Form.findOne({ _id: templateId, isTemplate: true });
        if (!template) {
            return res.status(404).json({ message: 'Template not found' });
        }

        // Check if a form with the same title already exists for this conference
        const existing = await Form.findOne({ conferenceId: conference._id, title: template.title, isTemplate: false });
        if (existing) {
            return res.status(400).json({ message: 'This form already exists for this conference' });
        }

        const clonedForm = await Form.create({
            title: template.title,
            conferenceId: conference._id,
            targetRole: template.targetRole,
            isTemplate: false,
            createdBy: req.user._id,
            questions: template.questions
        });

        res.status(201).json(clonedForm);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get allowlist for a conference
// @route   GET /api/conferences/:id/allowlist
// @access  Private/Chair/SuperAdmin
const getAllowlist = async (req, res) => {
    try {
        const allowlist = await AuthorAllowlist.find({ conferenceId: req.params.id }).sort({ createdAt: -1 });
        res.json(allowlist);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Add single email to allowlist
// @route   POST /api/conferences/:id/allowlist
// @access  Private/Chair/SuperAdmin
const addToAllowlist = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }
        
        const conferenceId = req.params.id;
        const exists = await AuthorAllowlist.findOne({ email: email.toLowerCase(), conferenceId });
        if (exists) {
            return res.status(400).json({ message: 'Email already in allowlist' });
        }

        const allowed = await AuthorAllowlist.create({ email, conferenceId });
        res.status(201).json(allowed);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Bulk add emails to allowlist via Excel
// @route   POST /api/conferences/:id/allowlist/bulk
// @access  Private/Chair/SuperAdmin
const bulkAddToAllowlist = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Excel or CSV file is required' });
        }
        const conferenceId = req.params.id;
        
        const workbook = xlsx.readFile(req.file.path);
        const sheetName = workbook.SheetNames[0];
        const rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

        let addedCount = 0;
        let skippedCount = 0;

        for (const row of rows) {
            // Find an email field (case insensitive)
            const emailKey = Object.keys(row).find(key => key.toLowerCase().includes('email'));
            if (emailKey && row[emailKey]) {
                const email = row[emailKey].toString().trim().toLowerCase();
                try {
                    await AuthorAllowlist.create({ email, conferenceId });
                    addedCount++;
                } catch (e) {
                    skippedCount++;
                }
            }
        }

        const fs = require('fs');
        if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.json({ message: `Successfully added ${addedCount} emails. Skipped ${skippedCount} duplicates.`, addedCount, skippedCount });
    } catch (error) {
        const fs = require('fs');
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Remove an email from the allowlist
// @route   DELETE /api/conferences/:id/allowlist/:email
// @access  Private/Chair/SuperAdmin
const removeFromAllowlist = async (req, res) => {
    try {
        const email = req.params.email.toLowerCase();
        const conferenceId = req.params.id;
        const deleted = await AuthorAllowlist.findOneAndDelete({ email, conferenceId });
        if (!deleted) {
             return res.status(404).json({ message: 'Email not found in allowlist' });
        }
        res.json({ message: 'Email removed from allowlist' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { 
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
};
