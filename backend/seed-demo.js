/**
 * DEMO SEED SCRIPT
 * Sets up a complete demo environment for the Bulk Certificate Upload feature.
 * 
 * Creates:
 *   - Conference: "International Conference on Machine Learning 2026" (shortName: ICML26)
 *   - 3 Author users (alice, bob, charlie) — all password: demo123
 *   - Allowlist entries for all 3
 *   - A registration form with paperId/email/title mappings
 *   - Submissions simulating 2 papers:
 *       Paper 101 → alice + bob (co-authors)
 *       Paper 102 → charlie (sole author)
 *   - Dummy PDF files in uploads/demo-certs/
 * 
 * Usage: node seed-demo.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const Conference = require('./models/Conference');
const User = require('./models/User');
const AuthorAllowlist = require('./models/AuthorAllowlist');
const Form = require('./models/Form');
const Submission = require('./models/Submission');
const Certificate = require('./models/Certificate');

// ── Config ──────────────────────────────────────────
const CONF_SHORT = 'ICML26';
const CONF_NAME = 'International Conference on Machine Learning 2026';

const AUTHORS = [
    { name: 'Alice Sharma',   email: 'alice@demo.com',   password: 'demo123' },
    { name: 'Bob Kumar',      email: 'bob@demo.com',     password: 'demo123' },
    { name: 'Charlie Verma',  email: 'charlie@demo.com', password: 'demo123' },
];

const PAPERS = [
    { id: '101', title: 'AI-Powered Conference Management',  authorEmails: ['alice@demo.com', 'bob@demo.com'] },
    { id: '102', title: 'Smart Certificate Distribution',    authorEmails: ['charlie@demo.com'] },
];

const DEMO_CERT_DIR = path.join(__dirname, 'uploads', 'demo-certs');

// ── Helpers ─────────────────────────────────────────
async function createDemoPDF(filename, text) {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([600, 400]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontSize = 24;
    
    // Title
    page.drawText('Certificate of Participation', {
        x: 100, y: 320, size: fontSize, font, color: rgb(0.15, 0.15, 0.5)
    });
    
    // Body
    const bodyFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
    page.drawText(text, {
        x: 50, y: 250, size: 14, font: bodyFont, color: rgb(0.2, 0.2, 0.2)
    });
    
    page.drawText(CONF_NAME, {
        x: 50, y: 210, size: 12, font: bodyFont, color: rgb(0.4, 0.4, 0.4)
    });

    page.drawText(`File: ${filename}`, {
        x: 50, y: 170, size: 10, font: bodyFont, color: rgb(0.5, 0.5, 0.5)
    });

    const pdfBytes = await pdfDoc.save();
    const filepath = path.join(DEMO_CERT_DIR, filename);
    fs.writeFileSync(filepath, pdfBytes);
    console.log(`  📄 Created: ${filename}`);
}

// ── Main ────────────────────────────────────────────
async function seed() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB\n');

    // Get super admin user (for createdBy fields)
    const admin = await User.findOne({ role: 'SUPER_ADMIN' });
    if (!admin) {
        console.error('❌ No SUPER_ADMIN found. Please create one first.');
        process.exit(1);
    }

    // ── Step 1: Clean up any previous demo data ──
    console.log('🧹 Cleaning previous demo data...');
    const oldConf = await Conference.findOne({ shortName: CONF_SHORT });
    if (oldConf) {
        await Certificate.deleteMany({ conferenceId: oldConf._id });
        await Submission.deleteMany({ conferenceId: oldConf._id });
        await Form.deleteMany({ conferenceId: oldConf._id });
        await AuthorAllowlist.deleteMany({ conferenceId: oldConf._id });
        await Conference.deleteOne({ _id: oldConf._id });
    }
    for (const a of AUTHORS) {
        await User.deleteOne({ email: a.email });
    }

    // ── Step 2: Create Conference ──
    console.log('\n🏛️  Creating conference...');
    const conference = await Conference.create({
        name: CONF_NAME,
        shortName: CONF_SHORT,
        earlyBirdDeadline: new Date('2026-12-01'),
        registrationCategories: [{ name: 'Student', regularFee: 5000, earlyBirdFee: 3000 }],
        createdBy: admin._id
    });
    console.log(`  ✅ ${conference.name} (${conference.shortName}) — ID: ${conference._id}`);

    // ── Step 3: Create Author Users ──
    console.log('\n👥 Creating author users...');
    const userDocs = [];
    for (const a of AUTHORS) {
        const user = await User.create({
            name: a.name,
            email: a.email,
            password: a.password,
            role: 'AUTHOR',
            visiblePassword: a.password
        });
        userDocs.push(user);
        console.log(`  ✅ ${a.name} (${a.email}) — password: ${a.password}`);
    }

    // ── Step 4: Add to Allowlist ──
    console.log('\n📋 Adding to allowlist...');
    for (const a of AUTHORS) {
        await AuthorAllowlist.create({ email: a.email, conferenceId: conference._id });
        console.log(`  ✅ ${a.email}`);
    }

    // ── Step 5: Create Registration Form ──
    console.log('\n📝 Creating registration form...');
    const form = await Form.create({
        title: 'ICML26 Registration Form',
        conferenceId: conference._id,
        createdBy: admin._id,
        targetRole: ['AUTHOR'],
        isRegistrationForm: true,
        registrationFieldMapping: {
            email: 'q_email',
            paperId: 'q_paperid',
            paperTitle: 'q_papertitle'
        },
        questions: [
            { id: 'q_email',      label: 'Your Email',  type: 'short_text', required: true },
            { id: 'q_paperid',    label: 'Paper ID',    type: 'short_text', required: true },
            { id: 'q_papertitle', label: 'Paper Title',  type: 'short_text', required: true },
        ]
    });
    console.log(`  ✅ Form created: ${form.title}`);

    // ── Step 6: Create Submissions (= Papers) ──
    console.log('\n📄 Creating paper submissions...');
    for (const paper of PAPERS) {
        for (const authorEmail of paper.authorEmails) {
            const user = userDocs.find(u => u.email === authorEmail);
            await Submission.create({
                formId: form._id,
                conferenceId: conference._id,
                userId: user._id,
                answers: new Map([
                    ['q_email', authorEmail],
                    ['q_paperid', paper.id],
                    ['q_papertitle', paper.title]
                ])
            });
            console.log(`  ✅ Paper ${paper.id}: "${paper.title}" — by ${authorEmail}`);
        }
    }

    // ── Step 7: Create Dummy PDF Certificates ──
    console.log('\n📜 Creating demo certificate PDFs...');
    if (!fs.existsSync(DEMO_CERT_DIR)) {
        fs.mkdirSync(DEMO_CERT_DIR, { recursive: true });
    }

    // Email-based: one for alice
    await createDemoPDF('alice@demo.com.pdf', 'Awarded to: Alice Sharma');

    // Paper-based: for paper 101 (alice + bob) and 102 (charlie)
    await createDemoPDF('101.pdf', 'Best Paper Award — Paper #101');
    await createDemoPDF('102.pdf', 'Participation Certificate — Paper #102');

    // ALL: for everyone
    await createDemoPDF('ALL.pdf', 'General Participation Certificate — All Authors');

    // Error case: non-existent paper
    await createDemoPDF('999.pdf', 'This should FAIL — no paper 999');

    // ── Summary ──
    console.log('\n' + '═'.repeat(60));
    console.log('🎉 DEMO SETUP COMPLETE!');
    console.log('═'.repeat(60));
    console.log(`\nConference: ${CONF_NAME} (${CONF_SHORT})`);
    console.log(`Conference ID: ${conference._id}`);
    console.log(`\nAuthors (all password: demo123):`);
    AUTHORS.forEach(a => console.log(`  • ${a.name} — ${a.email}`));
    console.log(`\nPapers (from form submissions):`);
    PAPERS.forEach(p => console.log(`  • Paper #${p.id}: "${p.title}" — by ${p.authorEmails.join(', ')}`));
    console.log(`\nDemo certificate files in: ${DEMO_CERT_DIR}`);
    console.log(`  • alice@demo.com.pdf  →  EMAIL route (single author)`);
    console.log(`  • 101.pdf             →  PAPER route (alice + bob)`);
    console.log(`  • 102.pdf             →  PAPER route (charlie)`);
    console.log(`  • ALL.pdf             →  ALL route (alice + bob + charlie)`);
    console.log(`  • 999.pdf             →  Should FAIL (no such paper)`);
    console.log('\n' + '═'.repeat(60));

    await mongoose.disconnect();
}

seed().catch(err => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
});
