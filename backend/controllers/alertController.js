const Alert = require('../models/Alert');

// @desc    Get alerts for current user
// @route   GET /api/alerts
// @access  Private
exports.getAlerts = async (req, res, next) => {
  try {
    const alerts = await Alert.find({
      $or: [{ userId: req.user.id }, { userId: null }]
    })
      .populate('plotId', 'plotName area')
      .sort({ createdAt: -1 })
      .limit(30);

    const unreadCount = await Alert.countDocuments({
      $or: [{ userId: req.user.id }, { userId: null }],
      isRead: false
    });

    res.status(200).json({
      success: true,
      count: alerts.length,
      unreadCount,
      data: alerts
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Mark single alert as read
// @route   PUT /api/alerts/:id/read
// @access  Private
exports.markAsRead = async (req, res, next) => {
  try {
    // Only the user's own alerts (or broadcasts) can be marked read.
    const alert = await Alert.findOneAndUpdate(
      { _id: req.params.id, $or: [{ userId: req.user.id }, { userId: null }] },
      { isRead: true },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    res.status(200).json({
      success: true,
      data: alert
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Mark all alerts as read
// @route   PUT /api/alerts/read-all
// @access  Private
exports.markAllAsRead = async (req, res, next) => {
  try {
    await Alert.updateMany(
      { $or: [{ userId: req.user.id }, { userId: null }] },
      { isRead: true }
    );

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create/Broadcast alert (Admin/Agronomist)
// @route   POST /api/alerts/broadcast
// @access  Private (Admin)
exports.broadcastAlert = async (req, res, next) => {
  try {
    const { title, message, type, severity, plotId } = req.body;

    const alert = await Alert.create({
      userId: null, // broadcast
      plotId: plotId || null,
      title,
      message,
      type: type || 'warning',
      severity: severity || 'High'
    });

    res.status(201).json({
      success: true,
      message: 'Alert broadcasted to all farmers successfully',
      data: alert
    });
  } catch (err) {
    next(err);
  }
};
