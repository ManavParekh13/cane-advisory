const User = require('../models/User');
const Farm = require('../models/Farm');
const Plot = require('../models/Plot');

// @desc    Get all users (Admin)
// @route   GET /api/users
// @access  Private (Admin)
exports.getUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single user by id
// @route   GET /api/users/:id
// @access  Private
exports.getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const farms = await Farm.find({ farmerId: user._id });
    const farmIds = farms.map(f => f._id);
    const plots = await Plot.find({ farmId: { $in: farmIds } });

    res.status(200).json({
      success: true,
      data: {
        ...user.toObject(),
        farms,
        plots
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private
exports.updateUser = async (req, res, next) => {
  try {
    // Only admin or the user themselves can update
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this profile' });
    }

    const { name, phone, location, preferredLanguage } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, phone, location, preferredLanguage },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete user (Admin)
// @route   DELETE /api/users/:id
// @access  Private (Admin)
exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Delete farmer's farms and plots
    const farms = await Farm.find({ farmerId: user._id });
    const farmIds = farms.map(f => f._id);
    await Plot.deleteMany({ farmId: { $in: farmIds } });
    await Farm.deleteMany({ farmerId: user._id });
    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: 'User and all associated farm data deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};
