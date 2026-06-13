const mongoose = require('mongoose');

const authorAllowlistSchema = new mongoose.Schema({
    email: { type: String, required: true, lowercase: true, trim: true },
    conferenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conference', required: true }
}, { timestamps: true });

// Ensure an email is only added once per conference
authorAllowlistSchema.index({ email: 1, conferenceId: 1 }, { unique: true });

module.exports = mongoose.model('AuthorAllowlist', authorAllowlistSchema);
