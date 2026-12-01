const Plot = require('../models/Plot');
const Farm = require('../models/Farm');
const Sensor = require('../models/Sensor');
const { canAccessFarm } = require('../utils/ownership');

// @desc    Get all plots (filtered by user if farmer)
// @route   GET /api/plots
// @access  Private
exports.getPlots = async (req, res, next) => {
  try {
    let farmQuery = {};
    if (req.user.role === 'farmer') {
      const userFarms = await Farm.find({ farmerId: req.user.id }).select('_id');
      const farmIds = userFarms.map(f => f._id);
      farmQuery = { farmId: { $in: farmIds } };
    }

    const plots = await Plot.find(farmQuery).populate('farmId', 'farmName location soilType');

    // Attach latest soil moisture & temperature for each plot
    const enrichedPlots = await Promise.all(
      plots.map(async (plot) => {
        const latestMoisture = await Sensor.findOne({
          plotId: plot._id,
          sensorType: 'Soil Moisture'
        }).sort({ timestamp: -1 });

        const latestTemp = await Sensor.findOne({
          plotId: plot._id,
          sensorType: 'Temperature'
        }).sort({ timestamp: -1 });

        const latestHumidity = await Sensor.findOne({
          plotId: plot._id,
          sensorType: 'Humidity'
        }).sort({ timestamp: -1 });

        return {
          ...plot.toObject(),
          latestSensors: {
            soilMoisture: latestMoisture ? latestMoisture.value : 34,
            temperature: latestTemp ? latestTemp.value : 29,
            humidity: latestHumidity ? latestHumidity.value : 65
          }
        };
      })
    );

    res.status(200).json({
      success: true,
      count: enrichedPlots.length,
      data: enrichedPlots
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single plot
// @route   GET /api/plots/:id
// @access  Private
exports.getPlot = async (req, res, next) => {
  try {
    const plot = await Plot.findById(req.params.id).populate('farmId', 'farmName location soilType farmerId');
    if (!plot) {
      return res.status(404).json({ success: false, message: 'Plot not found' });
    }

    // Check ownership if farmer
    if (req.user.role === 'farmer' && plot.farmId.farmerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to access this plot' });
    }

    const latestSensors = await Sensor.find({ plotId: plot._id }).sort({ timestamp: -1 }).limit(10);

    res.status(200).json({
      success: true,
      data: {
        ...plot.toObject(),
        recentSensors: latestSensors
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new plot
// @route   POST /api/plots
// @access  Private
exports.createPlot = async (req, res, next) => {
  try {
    const {
      farmId,
      plotName,
      area,
      crop,
      cropVariety,
      cropStage,
      latitude,
      longitude,
      boundary,
      soilType,
      plantingDate,
      status
    } = req.body;

    const farm = await Farm.findById(farmId);
    if (!farm) {
      return res.status(404).json({ success: false, message: 'Parent Farm not found' });
    }

    if (req.user.role === 'farmer' && farm.farmerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to add plot to this farm' });
    }

    const plot = await Plot.create({
      farmId,
      plotName,
      area,
      crop: crop || 'Sugarcane',
      cropVariety: cropVariety || 'Co 86032 (Nira)',
      cropStage: cropStage || 'Grand Growth (100-270d)',
      latitude: latitude || 18.5204,
      longitude: longitude || 73.8567,
      boundary: boundary || [],
      soilType: soilType || farm.soilType,
      plantingDate: plantingDate || new Date(),
      status: status || 'Healthy'
    });

    // Seed initial baseline sensors for the newly created plot
    const baseSensors = [
      { plotId: plot._id, sensorType: 'Soil Moisture', value: 36, unit: '%' },
      { plotId: plot._id, sensorType: 'Temperature', value: 29.5, unit: '°C' },
      { plotId: plot._id, sensorType: 'Humidity', value: 65, unit: '%' },
      { plotId: plot._id, sensorType: 'Soil Temperature', value: 24, unit: '°C' }
    ];
    await Sensor.insertMany(baseSensors);

    res.status(201).json({
      success: true,
      message: 'Plot created successfully',
      data: plot
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update plot
// @route   PUT /api/plots/:id
// @access  Private
exports.updatePlot = async (req, res, next) => {
  try {
    let plot = await Plot.findById(req.params.id).populate('farmId');
    if (!plot) {
      return res.status(404).json({ success: false, message: 'Plot not found' });
    }

    if (req.user.role === 'farmer' && plot.farmId.farmerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this plot' });
    }

    // Moving the plot to another farm: the user must own that farm too.
    if (req.body.farmId && req.body.farmId !== plot.farmId._id.toString()) {
      const targetFarm = await Farm.findById(req.body.farmId);
      if (!targetFarm) {
        return res.status(404).json({ success: false, message: 'Target farm not found' });
      }
      if (!canAccessFarm(req.user, targetFarm)) {
        return res.status(403).json({ success: false, message: 'Not authorized to move this plot to that farm' });
      }
    }

    plot = await Plot.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      message: 'Plot updated successfully',
      data: plot
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete plot
// @route   DELETE /api/plots/:id
// @access  Private
exports.deletePlot = async (req, res, next) => {
  try {
    const plot = await Plot.findById(req.params.id).populate('farmId');
    if (!plot) {
      return res.status(404).json({ success: false, message: 'Plot not found' });
    }

    if (req.user.role === 'farmer' && plot.farmId.farmerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this plot' });
    }

    await Sensor.deleteMany({ plotId: plot._id });
    await plot.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Plot and related sensor readings removed successfully'
    });
  } catch (err) {
    next(err);
  }
};
