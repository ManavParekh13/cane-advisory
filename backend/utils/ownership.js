const mongoose = require('mongoose');
const Farm = require('../models/Farm');

// Farmers may only touch their own farms/plots; admins and agronomists can access all.
const isPrivileged = (user) => user.role !== 'farmer';

const idOf = (ref) => String(ref && ref._id ? ref._id : ref);

const canAccessFarm = (user, farm) => isPrivileged(user) || (Boolean(farm) && idOf(farm.farmerId) === String(user.id));

// Works whether plot.farmId is populated or just an ObjectId.
const canAccessPlot = async (user, plot) => {
  if (isPrivileged(user)) return true;
  if (!plot) return false;
  const farm = plot.farmId && plot.farmId.farmerId ? plot.farmId : await Farm.findById(plot.farmId);
  return canAccessFarm(user, farm);
};

/**
 * Loads a plot the current user may access. Sends 404 (missing / invalid id) or 403
 * (someone else's plot) and returns null; otherwise returns the plot.
 */
const loadAccessiblePlot = async (req, res, plotId) => {
  const Plot = mongoose.model('Plot');
  const plot = plotId && mongoose.isValidObjectId(plotId) ? await Plot.findById(plotId) : null;
  if (!plot) {
    res.status(404).json({ success: false, message: 'Plot not found' });
    return null;
  }
  if (!(await canAccessPlot(req.user, plot))) {
    res.status(403).json({ success: false, message: 'Not authorized to access this plot' });
    return null;
  }
  return plot;
};

module.exports = { canAccessFarm, canAccessPlot, loadAccessiblePlot };
