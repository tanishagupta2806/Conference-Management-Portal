const express = require('express');
const router = express.Router();
const { loginUser, registerAuthor, createChair, getChairs, deleteChair, createAdmin, getAdmins, deleteAdmin } = require('../controllers/authController');
const { protect, superAdmin, admin } = require('../middleware/authMiddleware');

router.post('/login', loginUser);
router.post('/register', registerAuthor);

// Super Admin manages Admins
router.post('/admin', protect, superAdmin, createAdmin);
router.get('/admins', protect, superAdmin, getAdmins);
router.delete('/admins/:id', protect, superAdmin, deleteAdmin);

// Admins manage Chairs
router.post('/chair', protect, admin, createChair);
router.get('/chairs', protect, admin, getChairs);
router.delete('/chairs/:id', protect, admin, deleteChair);

module.exports = router;
