const express = require('express');
const router = express.Router();
const { getAnalytics } = require('../services/analyticsService');
const { getFarmerStats, getAdminStats } = require('../controllers/statsController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.get('/farmer', getFarmerStats);
router.get('/analytics', async (req, res, next) => {
  try {
    res.json({ success: true, data: await getAnalytics(req.user) });
  } catch (err) {
    next(err);
  }
});
router.get('/admin', authorize('admin', 'agronomist'), getAdminStats);

module.exports = router;
