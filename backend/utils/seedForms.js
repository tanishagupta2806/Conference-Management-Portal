const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Form = require('../models/Form');
const User = require('../models/User');

dotenv.config({ path: '.env' });

const seedForms = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const superAdmin = await User.findOne({ role: 'SUPER_ADMIN' });
        if (!superAdmin) {
            console.log('No Super Admin found. Run index.js once to create the default admin.');
            process.exit(1);
        }

        // Clear existing templates
        await Form.deleteMany({ isTemplate: true });

        // 1. Registration Form Template
        const registrationForm = {
            title: 'Registration Form',
            isTemplate: true,
            targetRole: ['AUTHOR'],
            createdBy: superAdmin._id,
            questions: [
                { id: 'q1', label: 'Email Address', type: 'short_text', required: true },
                { id: 'q2', label: 'Paper ID', type: 'short_text', required: true },
                { id: 'q3', label: 'Your name', type: 'short_text', required: true },
                { id: 'q4', label: 'Your Mobile / Whatsapp number', type: 'short_text', required: true },
                { id: 'q5', label: 'Gender', type: 'multiple_choice', options: ['Male', 'Female', 'Prefer not to say'], required: true },
                { id: 'q6', label: 'Affiliation / Organization', type: 'short_text', required: true },
                { id: 'q7', label: 'Country', type: 'short_text', required: true },
                { id: 'q8', label: 'Registration Category', type: 'dropdown', options: ['__DYNAMIC_CATEGORIES__'], required: true },
                { id: 'q9', label: 'Title of the paper', type: 'short_text', required: true },
                { id: 'q10', label: 'Number of Pages in your paper', type: 'short_text', required: true },
                { id: 'q11', label: 'Date of Transaction', type: 'date', required: true },
                { id: 'q12', label: 'Transaction ID / Reference no.', type: 'short_text', required: true },
                { id: 'q13', label: 'Upload {{conference_shortName}} Registration Receipt', type: 'file_upload', required: true },
                { id: 'q14', label: 'Upload Student ID', type: 'file_upload', showIf: { dependencyId: 'q8', matches: 'Student' } },
                { id: 'q15', label: 'Upload IAPR or IUPRAI Membership Proof', type: 'file_upload', showIf: { dependencyId: 'q8', matches: 'Member' } },
                { id: 'q16', label: 'Any other info / remarks', type: 'long_text' }
            ]
        };

        // 2. Author Travel Form Template
        const authorTravelForm = {
            title: 'Author Travel Plan',
            isTemplate: true,
            targetRole: ['AUTHOR'],
            createdBy: superAdmin._id,
            questions: [
                { id: 'q1', label: 'Attending {{conference_shortName}}', type: 'multiple_choice', options: ['Yes', 'No'], required: true },
                { id: 'q2', label: 'Date of Arrival', type: 'date', required: true },
                { id: 'q3', label: 'Arrival Time', type: 'time', required: true },
                { id: 'q4', label: 'Coming to Venue via', type: 'short_text' },
                { id: 'q5', label: 'Date of Departure', type: 'date', required: true },
                { id: 'q6', label: 'Departure Time', type: 'time', required: true },
                { id: 'q7', label: 'Going from Venue via', type: 'short_text' },
                { id: 'q8', label: 'Train/Flight number info', type: 'short_text' },
                { id: 'q9', label: 'Are you accompanied by anyone else', type: 'multiple_choice', options: ['No', 'Yes'] },
                { id: 'q10', label: 'Hostel Accommodation needed?', type: 'multiple_choice', options: ['Yes', 'No'], required: true },
                { id: 'q11', label: 'Food preferences', type: 'multiple_choice', options: ['Vegetarian', 'Non-Vegetarian'] },
                { id: 'q12', label: 'Interested to be considered for Student Travel Grant?', type: 'multiple_choice', options: ['Yes', 'No'] },
                { id: 'q13', label: 'If Interested, kindly share estimated travel expenses', type: 'short_text', showIf: { dependencyId: 'q12', matches: 'Yes' } }
            ]
        };

        // 3. Guest/Chair Travel Form Template
        const chairTravelForm = {
            title: 'Guest/Committee Travel Plan',
            isTemplate: true,
            targetRole: ['CHAIR'],
            createdBy: superAdmin._id,
            questions: [
                { id: 'q1', label: 'Attending {{conference_shortName}}', type: 'multiple_choice', options: ['Yes', 'No'], required: true },
                { id: 'q2', label: 'Date of Arrival', type: 'date', required: true },
                { id: 'q3', label: 'Arrival Time', type: 'time', required: true },
                { id: 'q4', label: 'Coming via', type: 'short_text' },
                { id: 'q5', label: 'Date of Departure', type: 'date', required: true },
                { id: 'q6', label: 'Departure Time', type: 'time', required: true },
                { id: 'q7', label: 'Train/Flight info of arrival and departure', type: 'long_text' },
                { id: 'q8', label: 'Are you accompanied by any family member(s)?', type: 'short_text' },
                { id: 'q9', label: 'Do you require accommodation on campus (Guest House)?', type: 'multiple_choice', options: ['Yes', 'No'], required: true },
                { id: 'q10', label: 'Any feedback/remarks/special requirement', type: 'long_text' }
            ]
        };

        await Form.insertMany([registrationForm, authorTravelForm, chairTravelForm]);
        console.log('Successfully seeded default template forms.');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding data:', error);
        process.exit(1);
    }
};

seedForms();
