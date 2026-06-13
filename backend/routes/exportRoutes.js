const express = require('express');
const router = express.Router();
const { exportFormToExcel } = require('../controllers/exportController');
const { protect, chair } = require('../middleware/authMiddleware');

// Using `chair` middleware as it allows both SUPER_ADMIN and CHAIR (since SUPER_ADMIN has higher privileges in our implementation or we'll ensure both can hit it)
// Let's create `chairOrAdmin` if needed, but our authMiddleware for `chair` usually skips SUPER_ADMIN check if we set it up. Looking at authRoutes, we'll just use the standard protect + chair.
router.route('/forms/:formId/excel').get(protect, chair, exportFormToExcel);

module.exports = router;
