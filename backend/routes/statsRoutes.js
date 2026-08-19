const express = require('express');
const router = express.Router();
const { getFarmerStats, getAdminStats } = require('../controllers/statsController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.get('/farmer', getFarmerStats);
router.get('/admin', authorize('admin', 'agronomist'), getAdminStats);

module.exports = router;
