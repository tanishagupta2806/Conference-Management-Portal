const mongoose = require('mongoose');

const travelChangeRequestSchema = new mongoose.Schema({
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', required: true },
    formId: { type: mongoose.Schema.Types.ObjectId, ref: 'Form', required: true },
    conferenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conference', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    proposedAnswers: {
        type: Map,
        of: mongoose.Schema.Types.Mixed,
        required: true
    },
    status: {
        type: String,
        enum: ['PENDING', 'APPROVED', 'REJECTED'],
        default: 'PENDING'
    }
}, { timestamps: true });

module.exports = mongoose.model('TravelChangeRequest', travelChangeRequestSchema);
