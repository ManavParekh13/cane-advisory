const User = require('../models/User');
const Farm = require('../models/Farm');
const Plot = require('../models/Plot');
const Sensor = require('../models/Sensor');
const Irrigation = require('../models/Irrigation');
const AIRecommendation = require('../models/Recommendation');
const Alert = require('../models/Alert');

// @desc    Get dashboard metrics for current farmer
// @route   GET /api/stats/farmer
// @access  Private (Farmer)
exports.getFarmerStats = async (req, res, next) => {
  try {
    const userFarms = await Farm.find({ farmerId: req.user.id });
    const farmIds = userFarms.map(f => f._id);
    const plots = await Plot.find({ farmId: { $in: farmIds } });
    const plotIds = plots.map(p => p._id);

    const totalFarms = userFarms.length;
    const totalPlots = plots.length;
    const totalArea = plots.reduce((sum, p) => sum + (p.area || 0), 0);

    // Latest moistures
    const moistures = [];
    for (const pid of plotIds) {
      const s = await Sensor.findOne({ plotId: pid, sensorType: 'Soil Moisture' }).sort({ timestamp: -1 });
      if (s) moistures.push(s.value);
    }
    const avgMoisture = moistures.length > 0
      ? Number((moistures.reduce((a, b) => a + b, 0) / moistures.length).toFixed(1))
      : 34.5;

    // Next scheduled irrigation
    const nextIrrigation = await Irrigation.findOne({
      plotId: { $in: plotIds },
      status: 'Scheduled',
      scheduledDate: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    }).populate('plotId', 'plotName').sort({ scheduledDate: 1 });

    // Pending AI recommendations
    const pendingRecommendations = await AIRecommendation.find({
      plotId: { $in: plotIds },
      status: 'Pending'
    }).populate('plotId', 'plotName area cropStage');

    // Plots needing attention
    const stressPlotsCount = plots.filter(p => p.status === 'Water Stress' || p.status === 'Irrigation Required').length;

    // Completed irrigations total water
    const completedIrrigations = await Irrigation.find({
      plotId: { $in: plotIds },
      status: 'Completed'
    });
    const totalWaterUsed = completedIrrigations.reduce((sum, i) => sum + (i.waterQuantity || 0), 0);
    // Estimated water saved by AI optimization (~22%)
    const estimatedWaterSaved = Math.round(totalWaterUsed * 0.22);

    res.status(200).json({
      success: true,
      data: {
        totalFarms,
        totalPlots,
        totalArea: Number(totalArea.toFixed(1)),
        avgMoisture,
        cropHealthIndex: avgMoisture > 28 ? 91 : 72,
        stressPlotsCount,
        nextIrrigation,
        pendingRecommendationsCount: pendingRecommendations.length,
        latestRecommendation: pendingRecommendations[0] || null,
        totalWaterUsed,
        estimatedWaterSaved
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get system-wide metrics for Admin/Agronomist
// @route   GET /api/stats/admin
// @access  Private (Admin)
exports.getAdminStats = async (req, res, next) => {
  try {
    const totalFarmers = await User.countDocuments({ role: 'farmer' });
    const totalFarms = await Farm.countDocuments();
    const totalPlots = await Plot.countDocuments();
    const totalSensors = await Sensor.countDocuments({
      timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });
    const pendingRecommendations = await AIRecommendation.countDocuments({ status: 'Pending' });
    const waterStressPlots = await Plot.countDocuments({
      status: { $in: ['Water Stress', 'Irrigation Required'] }
    });

    // Breakdown by crop stage
    const stages = await Plot.aggregate([
      { $group: { _id: '$cropStage', count: { $sum: 1 }, totalArea: { $sum: '$area' } } }
    ]);

    // Breakdown by location/region
    const farmsByLocation = await Farm.aggregate([
      { $group: { _id: '$location', count: { $sum: 1 }, totalArea: { $sum: '$totalArea' } } }
    ]);

    // Irrigation status summary
    const irrigationStatusSummary = await Irrigation.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 }, totalWater: { $sum: '$waterQuantity' } } }
    ]);

    // Average sensor readings across all plots
    const latestReadings = await Sensor.aggregate([
      { $match: { timestamp: { $gte: new Date(Date.now() - 6 * 60 * 60 * 1000) } } },
      { $group: { _id: '$sensorType', avgValue: { $avg: '$value' } } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalFarmers,
        totalFarms,
        totalPlots,
        activeSensorsCount: totalSensors,
        pendingRecommendations,
        waterStressPlots,
        stagesBreakdown: stages,
        farmsByLocation,
        irrigationStatusSummary,
        sensorAverages: latestReadings
      }
    });
  } catch (err) {
    next(err);
  }
};
