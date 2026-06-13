const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

dotenv.config();

const checkPassword = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const admin = await User.findOne({ email: 'admin@portal.com' });

        console.log("Admin found:", !!admin);
        if (admin) {
            console.log("Stored hash:", admin.password);
            const isMatch = await bcrypt.compare('admin123', admin.password);
            console.log("Does 'admin123' match hash?", isMatch);

            // Test match logic from schema
            const schemaMatch = await admin.matchPassword('admin123');
            console.log("Does schema matchPassword work?", schemaMatch);
        }
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
checkPassword();
