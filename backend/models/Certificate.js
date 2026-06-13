const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
    conferenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conference', required: true },
    authorEmail: { type: String, required: true, lowercase: true, trim: true },
    originalName: { type: String, required: true },
    filePath: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// Index for fast lookup: all certs for a given author in a conference
certificateSchema.index({ conferenceId: 1, authorEmail: 1 });

module.exports = mongoose.model('Certificate', certificateSchema);
