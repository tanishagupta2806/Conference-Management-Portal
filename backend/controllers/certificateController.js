const Certificate = require('../models/Certificate');
const Conference = require('../models/Conference');
const Form = require('../models/Form');
const Submission = require('../models/Submission');
const AuthorAllowlist = require('../models/AuthorAllowlist');
const fs = require('fs');
const path = require('path');

// Ensure certificates upload directory exists
const certDir = path.join('uploads', 'certificates');
if (!fs.existsSync(certDir)) {
    fs.mkdirSync(certDir, { recursive: true });
}

// @desc    Upload a certificate for an author in a conference
// @route   POST /api/certificates/:conferenceId/upload
// @access  Private (Super Admin)
const uploadCertificate = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Certificate file is required' });
        }

        const { authorEmail } = req.body;
        if (!authorEmail) {
            // Clean up uploaded file if email not provided
            if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
            return res.status(400).json({ message: 'Author email is required' });
        }

        const conferenceId = req.params.conferenceId;

        // Verify conference exists
        const conference = await Conference.findById(conferenceId);
        if (!conference) {
            if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
            return res.status(404).json({ message: 'Conference not found' });
        }

        const certificate = await Certificate.create({
            conferenceId,
            authorEmail: authorEmail.toLowerCase().trim(),
            originalName: req.file.originalname,
            filePath: req.file.path,
            uploadedBy: req.user._id
        });

        res.status(201).json(certificate);
    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all certificates for a conference
// @route   GET /api/certificates/:conferenceId
// @access  Private (Admin or Chair)
const getCertificatesByConference = async (req, res) => {
    try {
        const conferenceId = req.params.conferenceId;

        // Permissions for Chair
        if (req.user.role === 'CHAIR') {
            const chairConfs = (req.user.conferenceIds || []).map(id => id.toString());
            if (req.user.conferenceId) chairConfs.push(req.user.conferenceId.toString());
            if (!chairConfs.includes(conferenceId)) {
                return res.status(403).json({ message: 'Not authorized to view this conference' });
            }
        }

        const certificates = await Certificate.find({ conferenceId })
            .populate('conferenceId', 'name shortName')
            .sort({ createdAt: -1 });

        res.json(certificates);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a certificate
// @route   DELETE /api/certificates/:id
// @access  Private (Super Admin)
const deleteCertificate = async (req, res) => {
    try {
        const certificate = await Certificate.findById(req.params.id);
        if (!certificate) {
            return res.status(404).json({ message: 'Certificate not found' });
        }

        // Check if any OTHER certificate is referencing this file (from bulk uploads)
        const otherDocsWithSameFile = await Certificate.countDocuments({ 
            filePath: certificate.filePath, 
            _id: { $ne: certificate._id } 
        });

        // Only delete file from disk if no one else is using it
        if (otherDocsWithSameFile === 0 && fs.existsSync(certificate.filePath)) {
            fs.unlinkSync(certificate.filePath);
        }

        await certificate.deleteOne();
        res.json({ message: 'Certificate deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all certificates for the logged-in author
// @route   GET /api/certificates/my
// @access  Private (Author)
const getMyCertificates = async (req, res) => {
    try {
        const certificates = await Certificate.find({ authorEmail: req.user.email.toLowerCase() })
            .populate('conferenceId', 'name shortName')
            .sort({ createdAt: -1 });

        res.json(certificates);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Bulk upload certificates using filename-based routing
// @route   POST /api/certificates/:conferenceId/bulk-upload
// @access  Private (Super Admin)
//
// Filename conventions:
//   {email}.pdf         → assign to that specific author
//   {paperId}.pdf       → assign to all presenting authors of that paper
//   ALL.pdf             → assign to every allowlisted author in the conference
const bulkUploadCertificates = async (req, res) => {
    const conferenceId = req.params.conferenceId;
    const results = { success: [], failed: [] };

    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ message: 'No files uploaded' });
        }

        // Verify conference exists
        const conference = await Conference.findById(conferenceId);
        if (!conference) {
            // Clean up all uploaded files
            req.files.forEach(f => { if (fs.existsSync(f.path)) fs.unlinkSync(f.path); });
            return res.status(404).json({ message: 'Conference not found' });
        }

        for (const file of req.files) {
            const ext = path.extname(file.originalname);
            const key = path.basename(file.originalname, ext).trim();

            try {
                let targetEmails = [];
                let routeType = '';

                if (key.toUpperCase() === 'ALL') {
                    // Rule 3: ALL → every allowlisted author
                    routeType = 'ALL';
                    const allowlist = await AuthorAllowlist.find({ conferenceId });
                    targetEmails = allowlist.map(a => a.email.toLowerCase());

                    if (targetEmails.length === 0) {
                        results.failed.push({
                            filename: file.originalname,
                            reason: 'No allowlisted authors found for this conference'
                        });
                        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
                        continue;
                    }
                } else if (key.includes('@')) {
                    // Rule 1: email → single author
                    routeType = 'EMAIL';
                    targetEmails = [key.toLowerCase()];
                } else {
                    // Rule 2: paperId → all authors of that paper
                    // Papers are derived dynamically from registration form submissions
                    routeType = 'PAPER';

                    const regForm = await Form.findOne({ conferenceId, isRegistrationForm: true });
                    let paperEmails = [];

                    if (regForm && regForm.registrationFieldMapping) {
                        const { email: emailQId, paperId: paperIdQId } = regForm.registrationFieldMapping;
                        const submissions = await Submission.find({ formId: regForm._id, conferenceId });

                        for (const sub of submissions) {
                            const answers = sub.answers instanceof Map ? sub.answers : new Map(Object.entries(sub.answers || {}));
                            const pid = answers.get(paperIdQId);
                            const authorEmail = answers.get(emailQId);

                            if (pid && pid.toString().toLowerCase() === key.toLowerCase() && authorEmail) {
                                paperEmails.push(authorEmail.toLowerCase());
                            }
                        }
                    }

                    // Deduplicate
                    targetEmails = [...new Set(paperEmails)];

                    if (targetEmails.length === 0) {
                        results.failed.push({
                            filename: file.originalname,
                            reason: `No paper found with ID "${key}" in this conference`
                        });
                        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
                        continue;
                    }
                }

                // Create certificate records for each target email
                // For multi-recipient certs, the same physical file is shared
                // We keep the original file for the first recipient and store the same path for others
                const created = [];
                for (const email of targetEmails) {
                    const cert = await Certificate.create({
                        conferenceId,
                        authorEmail: email,
                        originalName: file.originalname,
                        filePath: file.path,
                        uploadedBy: req.user._id
                    });
                    created.push(email);
                }

                results.success.push({
                    filename: file.originalname,
                    routeType,
                    assignedTo: created
                });
            } catch (fileError) {
                results.failed.push({
                    filename: file.originalname,
                    reason: fileError.message
                });
                // Don't delete file here — it might have been partially assigned
            }
        }

        res.status(201).json(results);
    } catch (error) {
        // Clean up all files on catastrophic failure
        if (req.files) {
            req.files.forEach(f => { if (fs.existsSync(f.path)) fs.unlinkSync(f.path); });
        }
        res.status(500).json({ message: error.message });
    }
};

module.exports = { uploadCertificate, bulkUploadCertificates, getCertificatesByConference, deleteCertificate, getMyCertificates };
