const mongoose = require('mongoose');

const pricingCategorySchema = new mongoose.Schema({
    name: { type: String, required: true },
    regularFee: { type: Number, required: true },
    earlyBirdFee: { type: Number, required: true }
});

const conferenceSchema = new mongoose.Schema({
    name: { type: String, required: true },
    shortName: { type: String, required: true, unique: true },
    earlyBirdDeadline: { type: Date, required: true },
    registrationCategories: [pricingCategorySchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Conference', conferenceSchema);
