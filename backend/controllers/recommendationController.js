const AIRecommendation = require('../models/Recommendation');
const Plot = require('../models/Plot');
const Farm = require('../models/Farm');
const Sensor = require('../models/Sensor');
const Weather = require('../models/Weather');
const Irrigation = require('../models/Irrigation');
const Alert = require('../models/Alert');
const { calculateIrrigationRecommendation } = require('../services/irrigationEngine');
const { canAccessPlot } = require('../utils/ownership');
const { writeIrrigationAdvisory } = require('../services/advisoryWriter');

// @desc    Get recommendations (filtered by user plots if farmer)
// @route   GET /api/recommendations
// @access  Private
exports.getRecommendations = async (req, res, next) => {
  try {
    let plotQuery = {};
    if (req.user.role === 'farmer') {
      const userFarms = await Farm.find({ farmerId: req.user.id }).select('_id');
      const farmIds = userFarms.map(f => f._id);
      const userPlots = await Plot.find({ farmId: { $in: farmIds } }).select('_id');
      const plotIds = userPlots.map(p => p._id);
      plotQuery = { plotId: { $in: plotIds } };
    }

    const recommendations = await AIRecommendation.find(plotQuery)
      .populate({
        path: 'plotId',
        select: 'plotName area cropStage soilType cropVariety',
        populate: { path: 'farmId', select: 'farmName location' }
      })
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: recommendations.length,
      data: recommendations
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get recommendations for a specific plot
// @route   GET /api/recommendations/:plotId
// @access  Private
exports.getRecommendationsByPlot = async (req, res, next) => {
  try {
    const plot = await Plot.findById(req.params.plotId);
    if (!plot) {
      return res.status(404).json({ success: false, message: 'Plot not found' });
    }
    if (!(await canAccessPlot(req.user, plot))) {
      return res.status(403).json({ success: false, message: 'Not authorized to access this plot' });
    }

    const recommendations = await AIRecommendation.find({ plotId: req.params.plotId })
      .populate('plotId', 'plotName area cropStage soilType')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: recommendations.length,
      data: recommendations
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Generate AI irrigation recommendation for a plot
// @route   POST /api/recommendations/generate
// @access  Private
exports.generateRecommendation = async (req, res, next) => {
  try {
    const { plotId } = req.body;
    const language = req.body.language || req.user.preferredLanguage || 'en';

    const plot = await Plot.findById(plotId).populate('farmId');
    if (!plot) {
      return res.status(404).json({ success: false, message: 'Plot not found' });
    }
    if (!(await canAccessPlot(req.user, plot))) {
      return res.status(403).json({ success: false, message: 'Not authorized to access this plot' });
    }

    // 1. Fetch latest Soil Moisture reading
    const latestMoistureDoc = await Sensor.findOne({
      plotId: plot._id,
      sensorType: 'Soil Moisture'
    }).sort({ timestamp: -1 });
    const currentMoisture = latestMoistureDoc ? latestMoistureDoc.value : 32.5;

    // 2. Fetch latest Soil Temp reading
    const latestSoilTempDoc = await Sensor.findOne({
      plotId: plot._id,
      sensorType: 'Soil Temperature'
    }).sort({ timestamp: -1 });
    const soilTemp = latestSoilTempDoc ? latestSoilTempDoc.value : 25;

    // 3. Fetch latest Weather
    const weatherDoc = await Weather.findOne({}).sort({ date: -1 });
    const weather = weatherDoc ? weatherDoc.toObject() : {
      temperature: 30,
      humidity: 65,
      rainProbability: 20,
      rainfall: 0,
      evapotranspiration: 5.0
    };

    // 4. Fetch last irrigation date
    const lastIrrigation = await Irrigation.findOne({
      plotId: plot._id,
      status: 'Completed'
    }).sort({ scheduledDate: -1 });

    // 5. Run AI Recommendation Engine
    const recommendationResult = calculateIrrigationRecommendation({
      plot,
      currentMoisture,
      soilTemp,
      weather,
      lastIrrigationDate: lastIrrigation ? lastIrrigation.scheduledDate : null
    });

    // 6. Generative AI layer: turn the engine's decision into a farmer-language advisory
    //    (Gemini when configured, otherwise the rule-based templates).
    const advisory = await writeIrrigationAdvisory(recommendationResult, plot, language);

    // 7. Save to MongoDB
    const newRecommendation = await AIRecommendation.create({
      ...recommendationResult,
      advisoryText: advisory.text,
      advisoryLanguage: advisory.language,
      advisorySource: advisory.source,
      advisoryFallbackReason: advisory.fallbackReason,
      advisoryModel: advisory.model,
      status: 'Pending'
    });

    // 8. Create Alert if water stress is high
    if (newRecommendation.waterStressProbability > 60) {
      await Alert.create({
        userId: req.user.id,
        plotId: plot._id,
        type: 'danger',
        title: `🔴 Critical Water Stress on ${plot.plotName}`,
        message: `Soil moisture dropped to ${currentMoisture}%. AI recommendation generated for immediate irrigation.`,
        severity: 'High'
      });
    } else {
      await Alert.create({
        userId: req.user.id,
        plotId: plot._id,
        type: 'info',
        title: `🔵 New AI Irrigation Advisory for ${plot.plotName}`,
        message: `${newRecommendation.actionTitle}: ${newRecommendation.duration} hrs (${newRecommendation.waterRequirement.toLocaleString()} L).`,
        severity: 'Medium'
      });
    }

    const populatedRec = await AIRecommendation.findById(newRecommendation._id).populate({
      path: 'plotId',
      select: 'plotName area cropStage soilType cropVariety',
      populate: { path: 'farmId', select: 'farmName location' }
    });

    res.status(201).json({
      success: true,
      message: 'AI Irrigation recommendation generated successfully',
      data: populatedRec
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Accept recommendation and schedule irrigation
// @route   PUT /api/recommendations/:id/accept
// @access  Private
exports.acceptRecommendation = async (req, res, next) => {
  try {
    const recommendation = await AIRecommendation.findById(req.params.id).populate('plotId');
    if (!recommendation) {
      return res.status(404).json({ success: false, message: 'Recommendation not found' });
    }
    if (!recommendation.plotId) {
      return res.status(404).json({ success: false, message: 'The plot for this recommendation no longer exists' });
    }
    if (!(await canAccessPlot(req.user, recommendation.plotId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to act on this recommendation' });
    }

    // Create Scheduled Irrigation record
    const scheduledIrrigation = await Irrigation.create({
      plotId: recommendation.plotId._id,
      scheduledDate: recommendation.recommendedDate,
      startTime: recommendation.recommendedTime || '06:00 AM',
      duration: recommendation.duration,
      waterQuantity: recommendation.waterRequirement,
      status: 'Scheduled',
      source: 'AI Recommendation',
      recommendationId: recommendation._id,
      notes: `Automated schedule based on AI recommendation. Reason: ${recommendation.reason}`
    });

    // Update recommendation status
    recommendation.status = 'Accepted';
    recommendation.appliedIrrigationId = scheduledIrrigation._id;
    await recommendation.save();

    // Create Success Alert
    await Alert.create({
      userId: req.user.id,
      plotId: recommendation.plotId._id,
      type: 'success',
      title: `🟢 Irrigation Scheduled for ${recommendation.plotId.plotName}`,
      message: `Scheduled for ${new Date(recommendation.recommendedDate).toLocaleDateString()} at ${recommendation.recommendedTime} (${recommendation.duration} hrs).`,
      severity: 'Low'
    });

    res.status(200).json({
      success: true,
      message: 'Recommendation accepted and irrigation schedule created!',
      data: {
        recommendation,
        irrigation: scheduledIrrigation
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Reject recommendation
// @route   PUT /api/recommendations/:id/reject
// @access  Private
exports.rejectRecommendation = async (req, res, next) => {
  try {
    const recommendation = await AIRecommendation.findById(req.params.id);
    if (!recommendation) {
      return res.status(404).json({ success: false, message: 'Recommendation not found' });
    }
    const plot = await Plot.findById(recommendation.plotId);
    if (!(await canAccessPlot(req.user, plot))) {
      return res.status(403).json({ success: false, message: 'Not authorized to act on this recommendation' });
    }

    recommendation.status = 'Rejected';
    await recommendation.save();

    res.status(200).json({
      success: true,
      message: 'Recommendation rejected',
      data: recommendation
    });
  } catch (err) {
    next(err);
  }
};
