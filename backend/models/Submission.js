const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
    formId: { type: mongoose.Schema.Types.ObjectId, ref: 'Form', required: true },
    conferenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conference', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    answers: {
        type: Map,
        of: mongoose.Schema.Types.Mixed, // Will store string, number, array of strings (for checkbox), or file URL
        required: true
    }
}, { timestamps: true });

// Prevent a user from submitting the same form multiple times for the same conference
submissionSchema.index({ formId: 1, conferenceId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('Submission', submissionSchema);
