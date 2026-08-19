const Farm = require('../models/Farm');
const Plot = require('../models/Plot');

// @desc    Get all farms (filtered by user if farmer)
// @route   GET /api/farms
// @access  Private
exports.getFarms = async (req, res, next) => {
  try {
    let query = {};
    if (req.user.role === 'farmer') {
      query.farmerId = req.user.id;
    }

    const farms = await Farm.find(query).populate('farmerId', 'name email phone location');
    res.status(200).json({
      success: true,
      count: farms.length,
      data: farms
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single farm
// @route   GET /api/farms/:id
// @access  Private
exports.getFarm = async (req, res, next) => {
  try {
    const farm = await Farm.findById(req.params.id).populate('farmerId', 'name email phone location');
    if (!farm) {
      return res.status(404).json({ success: false, message: 'Farm not found' });
    }

    // Check ownership if farmer
    if (req.user.role === 'farmer' && farm.farmerId._id.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to access this farm' });
    }

    // Also fetch associated plots
    const plots = await Plot.find({ farmId: farm._id });

    res.status(200).json({
      success: true,
      data: {
        ...farm.toObject(),
        plots
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new farm
// @route   POST /api/farms
// @access  Private
exports.createFarm = async (req, res, next) => {
  try {
    const { farmName, location, totalArea, soilType } = req.body;

    const farm = await Farm.create({
      farmerId: req.user.id,
      farmName,
      location,
      totalArea,
      soilType: soilType || 'Black Soil (Clay Loam)'
    });

    res.status(201).json({
      success: true,
      message: 'Farm created successfully',
      data: farm
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update farm
// @route   PUT /api/farms/:id
// @access  Private
exports.updateFarm = async (req, res, next) => {
  try {
    let farm = await Farm.findById(req.params.id);
    if (!farm) {
      return res.status(404).json({ success: false, message: 'Farm not found' });
    }

    if (req.user.role === 'farmer' && farm.farmerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this farm' });
    }

    farm = await Farm.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      message: 'Farm updated successfully',
      data: farm
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete farm
// @route   DELETE /api/farms/:id
// @access  Private
exports.deleteFarm = async (req, res, next) => {
  try {
    const farm = await Farm.findById(req.params.id);
    if (!farm) {
      return res.status(404).json({ success: false, message: 'Farm not found' });
    }

    if (req.user.role === 'farmer' && farm.farmerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this farm' });
    }

    // Delete associated plots
    await Plot.deleteMany({ farmId: farm._id });
    await farm.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Farm and associated plots removed successfully'
    });
  } catch (err) {
    next(err);
  }
};
