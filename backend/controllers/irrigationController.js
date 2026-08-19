const Irrigation = require('../models/Irrigation');
const Plot = require('../models/Plot');
const Farm = require('../models/Farm');
const Alert = require('../models/Alert');

// @desc    Get all irrigation records
// @route   GET /api/irrigation
// @access  Private
exports.getIrrigations = async (req, res, next) => {
  try {
    let plotQuery = {};
    if (req.user.role === 'farmer') {
      const userFarms = await Farm.find({ farmerId: req.user.id }).select('_id');
      const farmIds = userFarms.map(f => f._id);
      const userPlots = await Plot.find({ farmId: { $in: farmIds } }).select('_id');
      const plotIds = userPlots.map(p => p._id);
      plotQuery = { plotId: { $in: plotIds } };
    }

    const irrigations = await Irrigation.find(plotQuery)
      .populate({
        path: 'plotId',
        select: 'plotName area cropStage soilType cropVariety',
        populate: { path: 'farmId', select: 'farmName location' }
      })
      .populate('recommendationId')
      .sort({ scheduledDate: -1 });

    res.status(200).json({
      success: true,
      count: irrigations.length,
      data: irrigations
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get irrigation records for a single plot
// @route   GET /api/irrigation/:plotId
// @access  Private
exports.getIrrigationByPlot = async (req, res, next) => {
  try {
    const irrigations = await Irrigation.find({ plotId: req.params.plotId })
      .populate('plotId', 'plotName area cropStage')
      .sort({ scheduledDate: -1 });

    res.status(200).json({
      success: true,
      count: irrigations.length,
      data: irrigations
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create manual irrigation record
// @route   POST /api/irrigation
// @access  Private
exports.createIrrigation = async (req, res, next) => {
  try {
    const { plotId, scheduledDate, startTime, duration, waterQuantity, status, source, notes } = req.body;

    const plot = await Plot.findById(plotId);
    if (!plot) {
      return res.status(404).json({ success: false, message: 'Plot not found' });
    }

    const irrigation = await Irrigation.create({
      plotId,
      scheduledDate: scheduledDate || new Date(),
      startTime: startTime || '06:00 AM',
      duration: duration || 2.0,
      waterQuantity: waterQuantity || 4800,
      status: status || 'Scheduled',
      source: source || 'Manual Schedule',
      notes: notes || ''
    });

    if (status === 'Completed') {
      // Mark plot as Recently Irrigated
      await Plot.findByIdAndUpdate(plotId, { status: 'Recently Irrigated' });
    }

    res.status(201).json({
      success: true,
      message: 'Irrigation scheduled successfully',
      data: irrigation
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update irrigation record (e.g. mark Completed)
// @route   PUT /api/irrigation/:id
// @access  Private
exports.updateIrrigation = async (req, res, next) => {
  try {
    const { status, duration, waterQuantity, notes } = req.body;
    let irrigation = await Irrigation.findById(req.params.id).populate('plotId');
    if (!irrigation) {
      return res.status(404).json({ success: false, message: 'Irrigation record not found' });
    }

    irrigation = await Irrigation.findByIdAndUpdate(
      req.params.id,
      { status, duration, waterQuantity, notes },
      { new: true }
    );

    if (status === 'Completed') {
      await Plot.findByIdAndUpdate(irrigation.plotId, { status: 'Recently Irrigated' });
      await Alert.create({
        userId: req.user.id,
        plotId: irrigation.plotId,
        type: 'success',
        title: '🟢 Irrigation Completed',
        message: `Irrigation completed for ${irrigation.plotId.plotName || 'Plot'}. System recorded ${irrigation.waterQuantity?.toLocaleString()} L delivered.`,
        severity: 'Low'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Irrigation status updated',
      data: irrigation
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete irrigation record
// @route   DELETE /api/irrigation/:id
// @access  Private
exports.deleteIrrigation = async (req, res, next) => {
  try {
    const irrigation = await Irrigation.findById(req.params.id);
    if (!irrigation) {
      return res.status(404).json({ success: false, message: 'Irrigation record not found' });
    }

    await irrigation.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Irrigation record deleted'
    });
  } catch (err) {
    next(err);
  }
};
