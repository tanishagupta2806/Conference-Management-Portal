const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const User = require('./models/User');

mongoose.connect(process.env.MONGO_URI).then(async () => {
    const admin = await User.findOne({ email: 'admin@portal.com' });
    const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    const confId = '69b46b8c45b2879305810d91'; // TC26 ID

    console.log(`\n\n=== cURL for Paper A ===`);
    console.log(`curl -X POST http://localhost:5001/api/papers \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${token}" \\
  -d '{
    "title": "Paper A",
    "paperId": "TC26-001",
    "conferenceId": "${confId}",
    "presentingAuthorEmails": ["X@example.com", "Y@example.com"]
  }'`);

    console.log(`\n\n=== cURL for Paper B ===`);
    console.log(`curl -X POST http://localhost:5001/api/papers \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${token}" \\
  -d '{
    "title": "Paper B",
    "paperId": "TC26-002",
    "conferenceId": "${confId}",
    "presentingAuthorEmails": ["X@example.com"]
  }'`);

    process.exit(0);
});
