const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });

        if (user && (await user.matchPassword(password))) {
            // Build conferenceIds: merge legacy conferenceId with conferenceIds array
            let conferenceIds = user.conferenceIds || [];
            if (user.conferenceId && !conferenceIds.some(id => id.toString() === user.conferenceId.toString())) {
                conferenceIds = [user.conferenceId, ...conferenceIds];
            }

            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                conferenceId: user.conferenceId, // Legacy support
                conferenceIds,
                token: generateToken(user._id),
            });
        } else {
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Register a new Author
// @route   POST /api/auth/register
// @access  Public
const registerAuthor = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        const userExists = await User.findOne({ email });

        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const AuthorAllowlist = require('../models/AuthorAllowlist');
        const isAllowed = await AuthorAllowlist.findOne({ email: email.toLowerCase() });

        if (!isAllowed) {
            return res.status(403).json({ message: 'Email not authorized for any conferences. Please contact the administrator.' });
        }

        const user = await User.create({
            name,
            email,
            password,
            role: 'AUTHOR',
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id),
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Super Admin creates a Chair (or adds a conference to existing Chair)
// @route   POST /api/auth/chair
// @access  Private/SuperAdmin
const createChair = async (req, res) => {
    const { name, email, password, conferenceId } = req.body;

    try {
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            // If user exists and is already a CHAIR, add the new conference to their list
            if (existingUser.role === 'CHAIR') {
                const alreadyAssigned = existingUser.conferenceIds.some(
                    id => id.toString() === conferenceId
                ) || (existingUser.conferenceId && existingUser.conferenceId.toString() === conferenceId);

                if (alreadyAssigned) {
                    return res.status(400).json({ message: 'Chair is already assigned to this conference' });
                }

                // Use updateOne to avoid triggering pre('save') password hash hook
                await User.updateOne(
                    { _id: existingUser._id },
                    { $push: { conferenceIds: conferenceId } }
                );

                return res.status(200).json({
                    _id: existingUser._id,
                    name: existingUser.name,
                    email: existingUser.email,
                    role: existingUser.role,
                    conferenceIds: existingUser.conferenceIds,
                    message: 'Conference added to existing Chair'
                });
            } else {
                return res.status(400).json({ message: 'A user with this email already exists with a different role' });
            }
        }

        const user = await User.create({
            name,
            email,
            password,
            visiblePassword: password,
            role: 'CHAIR',
            conferenceId,
            conferenceIds: [conferenceId]
        });

        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            conferenceIds: user.conferenceIds
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all Chairs
// @route   GET /api/auth/chairs
// @access  Private/SuperAdmin
const getChairs = async (req, res) => {
    try {
        // populate the conference details so we can show them in the UI
        const chairs = await User.find({ role: 'CHAIR' }).select('-password').populate('conferenceId', 'name shortName').populate('conferenceIds', 'name shortName');
        res.json(chairs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a Chair
// @route   DELETE /api/auth/chairs/:id
// @access  Private/SuperAdmin
const deleteChair = async (req, res) => {
    try {
        const chair = await User.findById(req.params.id);
        if (!chair) {
            return res.status(404).json({ message: 'Chair not found' });
        }
        await chair.deleteOne();
        res.json({ message: 'Chair removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Super Admin creates an Admin
// @route   POST /api/auth/admin
// @access  Private/SuperAdmin
const createAdmin = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'A user with this email already exists' });
        }

        const user = await User.create({
            name,
            email,
            password,
            visiblePassword: password,
            role: 'ADMIN'
        });

        res.status(201).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all Admins
// @route   GET /api/auth/admins
// @access  Private/SuperAdmin
const getAdmins = async (req, res) => {
    try {
        const admins = await User.find({ role: 'ADMIN' }).select('-password');
        res.json(admins);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete an Admin
// @route   DELETE /api/auth/admins/:id
// @access  Private/SuperAdmin
const deleteAdmin = async (req, res) => {
    try {
        const adminUser = await User.findById(req.params.id);
        if (!adminUser || adminUser.role !== 'ADMIN') {
            return res.status(404).json({ message: 'Admin not found' });
        }
        await adminUser.deleteOne();
        res.json({ message: 'Admin removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { loginUser, registerAuthor, createChair, getChairs, deleteChair, createAdmin, getAdmins, deleteAdmin };
