const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
        type: String,
        enum: ['SUPER_ADMIN', 'ADMIN', 'CHAIR', 'AUTHOR'],
        required: true,
        default: 'AUTHOR'
    },
    // Conference IDs if the role is CHAIR (can chair multiple conferences)
    conferenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conference', default: null }, // Legacy single reference
    conferenceIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Conference' }],
    visiblePassword: { type: String } // Specifically for viva/testing demonstration context
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
