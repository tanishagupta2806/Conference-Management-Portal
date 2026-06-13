const Form = require('../models/Form');
const Submission = require('../models/Submission');
const ExpectedPaper = require('../models/ExpectedPaper');
const xlsx = require('xlsx');
const fs = require('fs');

// @desc    Get papers for a conference dynamically from registration form submissions
// @route   GET /api/papers/:conferenceId
// @access  Private (Admin or Chair)
const getPapersByConference = async (req, res) => {
    try {
        const conferenceId = req.params.conferenceId;

        // Permissions for Chair
        if (req.user.role === 'CHAIR') {
            const chairConfs = (req.user.conferenceIds || []).map(id => id.toString());
            if (req.user.conferenceId) chairConfs.push(req.user.conferenceId.toString());
            if (!chairConfs.includes(conferenceId)) {
                return res.status(403).json({ message: 'Not authorized to view these papers' });
            }
        }

        // Find the registration form for this conference
        const regForm = await Form.findOne({ conferenceId, isRegistrationForm: true });
        if (!regForm || !regForm.registrationFieldMapping) {
            return res.json([]); // No registration form marked yet
        }

        const { email: emailQId, paperId: paperIdQId, paperTitle: paperTitleQId } = regForm.registrationFieldMapping;

        // Get all submissions for this registration form
        const submissions = await Submission.find({ formId: regForm._id, conferenceId });

        // Group submissions by paperId and aggregate author emails
        const paperMap = {};
        for (const sub of submissions) {
            const answers = sub.answers instanceof Map ? sub.answers : new Map(Object.entries(sub.answers || {}));
            const pid = answers.get(paperIdQId);
            const title = answers.get(paperTitleQId);
            const authorEmail = answers.get(emailQId);

            if (!pid) continue; // Skip if no paper ID in this submission

            if (!paperMap[pid]) {
                paperMap[pid] = {
                    paperId: pid,
                    title: title || 'Untitled',
                    presenters: []
                };
            }

            // Update title if we get a better one
            if (title && paperMap[pid].title === 'Untitled') {
                paperMap[pid].title = title;
            }

            if (authorEmail && !paperMap[pid].presenters.some(p => p.email === authorEmail)) {
                paperMap[pid].presenters.push({ email: authorEmail });
            }
        }

        // Collect ALL unique author emails from every submission (for P-XX synthetic paper)
        const allAuthorEmails = new Set();
        for (const sub of submissions) {
            const answers = sub.answers instanceof Map ? sub.answers : new Map(Object.entries(sub.answers || {}));
            const authorEmail = answers.get(emailQId);
            if (authorEmail) allAuthorEmails.add(authorEmail);
        }

        // Add synthetic P-XX paper: every registered author, title null
        if (allAuthorEmails.size > 0) {
            paperMap['P-XX'] = {
                paperId: 'P-XX',
                title: null,
                presenters: Array.from(allAuthorEmails).sort().map(email => ({ email }))
            };
        }

        res.json(Object.values(paperMap));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Upload expected papers via Excel/CSV
// @route   POST /api/papers/:conferenceId/expected
// @access  Private (Admin or Chair)
const uploadExpectedPapers = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Excel or CSV file is required' });
        }
        const conferenceId = req.params.conferenceId;

        // Permissions for Chair
        if (req.user.role === 'CHAIR') {
            const chairConfs = (req.user.conferenceIds || []).map(id => id.toString());
            if (req.user.conferenceId) chairConfs.push(req.user.conferenceId.toString());
            if (!chairConfs.includes(conferenceId)) {
                if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
                return res.status(403).json({ message: 'Not authorized to manage this conference' });
            }
        }

        const workbook = xlsx.readFile(req.file.path);
        const sheetName = workbook.SheetNames[0];
        const rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

        // Clear existing expected papers for this conference
        await ExpectedPaper.deleteMany({ conferenceId });

        let addedCount = 0;
        let skippedCount = 0;

        for (const row of rows) {
            // Find keys dynamically (case-insensitive)
            const keys = Object.keys(row);
            const paperIdKey = keys.find(k => k.toLowerCase().replace(/\s/g, '') === 'paperid');
            const titleKey = keys.find(k => k.toLowerCase() === 'title');
            const authorEmailKey = keys.find(k => k.toLowerCase().includes('email') || k.toLowerCase().includes('author'));

            if (paperIdKey && row[paperIdKey]) {
                const paperId = row[paperIdKey].toString().trim();
                const title = titleKey && row[titleKey] ? row[titleKey].toString().trim() : 'Untitled';
                
                // Author emails can be comma-separated
                let authorEmails = [];
                if (authorEmailKey && row[authorEmailKey]) {
                    const emailStr = row[authorEmailKey].toString();
                    authorEmails = emailStr.split(',').map(e => e.trim().toLowerCase()).filter(e => e);
                }

                try {
                    await ExpectedPaper.create({ conferenceId, paperId, title, authorEmails });
                    addedCount++;
                } catch (e) {
                    skippedCount++;
                }
            }
        }

        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

        res.json({ message: `Successfully loaded ${addedCount} expected papers. Skipped ${skippedCount}.`, addedCount, skippedCount });
    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get reconciliation of expected papers vs actual forms
// @route   GET /api/papers/:conferenceId/reconciliation
// @access  Private (Admin or Chair)
const getReconciliation = async (req, res) => {
    try {
        const conferenceId = req.params.conferenceId;

        // Permissions for Chair
        if (req.user.role === 'CHAIR') {
            const chairConfs = (req.user.conferenceIds || []).map(id => id.toString());
            if (req.user.conferenceId) chairConfs.push(req.user.conferenceId.toString());
            if (!chairConfs.includes(conferenceId)) {
                return res.status(403).json({ message: 'Not authorized' });
            }
        }

        // 1. Get expected papers
        const expectedPapers = await ExpectedPaper.find({ conferenceId });
        
        // 2. Get actual filled forms
        const regForm = await Form.findOne({ conferenceId, isRegistrationForm: true });
        const actualMap = {};
        
        if (regForm && regForm.registrationFieldMapping) {
            const { email: emailQId, paperId: paperIdQId, paperTitle: paperTitleQId } = regForm.registrationFieldMapping;
            const submissions = await Submission.find({ formId: regForm._id, conferenceId });

            for (const sub of submissions) {
                const answers = sub.answers instanceof Map ? sub.answers : new Map(Object.entries(sub.answers || {}));
                const pid = answers.get(paperIdQId);
                const title = answers.get(paperTitleQId);
                const authorEmail = answers.get(emailQId);

                if (!pid) continue;

                if (!actualMap[pid]) {
                    actualMap[pid] = { paperId: pid, title: title || 'Untitled', presenters: [] };
                }

                if (title && actualMap[pid].title === 'Untitled') {
                    actualMap[pid].title = title;
                }

                if (authorEmail && !actualMap[pid].presenters.some(p => p.email === authorEmail)) {
                    actualMap[pid].presenters.push({ email: authorEmail });
                }
            }
        }

        // Exclude synthetic P-XX paper from reconciliation
        delete actualMap['P-XX'];

        // 3. Reconcile
        const reconciliationList = [];
        const processedActualIds = new Set();

        for (const exp of expectedPapers) {
            const actual = actualMap[exp.paperId];
            if (actual) {
                reconciliationList.push({
                    expected: exp,
                    actual: actual,
                    status: 'MATCH'
                });
                processedActualIds.add(exp.paperId);
            } else {
                reconciliationList.push({
                    expected: exp,
                    actual: null,
                    status: 'MISSING'
                });
            }
        }

        for (const [pid, actual] of Object.entries(actualMap)) {
            if (!processedActualIds.has(pid)) {
                reconciliationList.push({
                    expected: null,
                    actual: actual,
                    status: 'EXTRA'
                });
            }
        }

        res.json(reconciliationList);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getPapersByConference, uploadExpectedPapers, getReconciliation };
