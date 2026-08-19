const express = require('express');
const router = express.Router();
const {
  getAlerts,
  markAsRead,
  markAllAsRead,
  broadcastAlert
} = require('../controllers/alertController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.get('/', getAlerts);
router.put('/read-all', markAllAsRead);
router.put('/:id/read', markAsRead);
router.post('/broadcast', authorize('admin', 'agronomist'), broadcastAlert);

module.exports = router;
