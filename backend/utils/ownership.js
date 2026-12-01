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

module.exports = { canAccessFarm, canAccessPlot };
