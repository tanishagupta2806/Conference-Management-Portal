const mongoose = require('mongoose');

const paperSchema = new mongoose.Schema({
    title: { type: String, required: true },
    paperId: { type: String, required: true }, // e.g., "CVIP-102"
    conferenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conference', required: true },
    presentingAuthorEmails: [{ type: String, required: true }] // Array of emails representing the unique individuals
}, { timestamps: true });

// Ensure a Paper ID is unique within a specific conference
paperSchema.index({ paperId: 1, conferenceId: 1 }, { unique: true });

module.exports = mongoose.model('Paper', paperSchema);
