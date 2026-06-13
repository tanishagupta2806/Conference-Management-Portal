const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    id: { type: String, required: true }, // e.g., "q1", used to map answers
    label: { type: String, required: true }, // e.g., "Upload CVIP2025 Registration Receipt"
    type: {
        type: String,
        enum: ['short_text', 'long_text', 'multiple_choice', 'dropdown', 'checkbox', 'file_upload', 'date', 'time'],
        required: true
    },
    required: { type: Boolean, default: false },
    options: [{ type: String }], // Used if type is multiple_choice or checkbox
    showIf: {
        dependencyId: { type: String }, // e.g., "registration_category_q_id"
        matches: { type: String } // e.g., "Student"
    }
});

const formSchema = new mongoose.Schema({
    title: { type: String, required: true },
    conferenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conference', default: null }, // Null means it's a base template applied to all or newly created confs
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetRole: [{ type: String, enum: ['AUTHOR', 'CHAIR'] }], // Who should see this form
    isTemplate: { type: Boolean, default: false }, // If true, this is a master form maintained by Super Admin
    isRegistrationForm: { type: Boolean, default: false }, // If true, submissions populate the Paper Master
    registrationFieldMapping: {
        email: { type: String },      // question ID mapping to email field
        paperId: { type: String },    // question ID mapping to paper ID field
        paperTitle: { type: String }  // question ID mapping to paper title field
    },
    isTravelPlanForm: { type: Boolean, default: false },
    travelPlanFieldMapping: {
        arrivalDate: { type: String },    // question ID mapping to arrival date field
        departureDate: { type: String }   // question ID mapping to departure date field
    },
    questions: [questionSchema]
}, { timestamps: true });

module.exports = mongoose.model('Form', formSchema);
