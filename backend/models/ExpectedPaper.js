const mongoose = require('mongoose');

const expectedPaperSchema = new mongoose.Schema({
    paperId: { type: String, required: true },
    title: { type: String },
    authorEmails: [{ type: String }],
    conferenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conference', required: true }
}, { timestamps: true });

// Ensure a Paper ID is unique within a specific conference in the expected list
expectedPaperSchema.index({ paperId: 1, conferenceId: 1 }, { unique: true });

module.exports = mongoose.model('ExpectedPaper', expectedPaperSchema);
