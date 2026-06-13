require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*'
}));
app.use(express.json());
app.use('/uploads', express.static('uploads')); // For serving uploaded files

// Routes
const authRoutes = require('./routes/authRoutes');
const conferenceRoutes = require('./routes/conferenceRoutes');
const formRoutes = require('./routes/formRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const exportRoutes = require('./routes/exportRoutes');

// Base Route
app.get('/', (req, res) => {
    res.send('Conference Portal API Runtime');
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/conferences', conferenceRoutes);
app.use('/api/forms', formRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/papers', require('./routes/paperRoutes'));
app.use('/api/export', exportRoutes);
app.use('/api/certificates', require('./routes/certificateRoutes'));
app.use('/api/travel', require('./routes/travelRoutes'));

// Database Connection
mongoose.connect(process.env.MONGO_URI).then(async () => {
    console.log('Connected to MongoDB');

    const User = require('./models/User');

    // Seed Super Admin if none exists
    const superAdminExists = await User.findOne({ role: 'SUPER_ADMIN' });
    if (!superAdminExists) {
        await User.create({
            name: 'Super Admin',
            email: 'admin@portal.com',
            password: 'admin123',
            role: 'SUPER_ADMIN'
        });
        console.log('Seeded initial Super Admin account: admin@portal.com / admin123');
    }

    // Seed default Admin if none exists
    const adminExists = await User.findOne({ role: 'ADMIN' });
    if (!adminExists) {
        await User.create({
            name: 'Portal Admin',
            email: 'portal-admin@portal.com',
            password: 'admin123',
            visiblePassword: 'admin123',
            role: 'ADMIN'
        });
        console.log('Seeded initial Admin account: portal-admin@portal.com / admin123');
    }

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}).catch((err) => {
    console.error('MongoDB connection error:', err);
});
