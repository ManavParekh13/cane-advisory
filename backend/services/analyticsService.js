/**
 * Analytics computed only from records stored in the database: no invented figures and
 * no "savings" against a hypothetical baseline (comparing logged drip irrigations with an
 * assumed flood schedule would overstate the benefit). It reports what the engine
 * recommended and what was actually applied, side by side.
 */
const Plot = require('../models/Plot');
const Farm = require('../models/Farm');
const Irrigation = require('../models/Irrigation');
const AIRecommendation = require('../models/Recommendation');
const Sensor = require('../models/Sensor');

const DAY_MS = 24 * 60 * 60 * 1000;

const monthKey = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;

const lastMonths = (now, count) => {
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    out.push(monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))));
  }
  return out;
};

/** Plots the user may see: their own as a farmer, all as admin/agronomist. */
const scopePlots = async (user) => {
  if (user.role !== 'farmer') return Plot.find({}).select('_id area');
  const farmIds = (await Farm.find({ farmerId: user.id }).select('_id')).map((f) => f._id);
  return Plot.find({ farmId: { $in: farmIds } }).select('_id area');
};

const countBy = (items, key) =>
  items.reduce((acc, item) => {
    const k = item[key] || 'unknown';
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});

const getAnalytics = async (user, { now = new Date(), months = 6 } = {}) => {
  const plots = await scopePlots(user);
  const plotIds = plots.map((p) => p._id);
  const totalAcres = plots.reduce((sum, p) => sum + (p.area || 0), 0);

  const monthList = lastMonths(now, months);
  const since = new Date(`${monthList[0]}-01T00:00:00Z`);

  const [irrigations, recommendations, moistureDocs] = await Promise.all([
    Irrigation.find({ plotId: { $in: plotIds }, scheduledDate: { $gte: since, $lte: now }, status: { $ne: 'Cancelled' } })
      .select('scheduledDate waterQuantity status')
      .lean(),
    AIRecommendation.find({ plotId: { $in: plotIds } }).select('status urgency advisorySource waterRequirement createdAt').lean(),
    Sensor.find({ plotId: { $in: plotIds }, sensorType: 'Soil Moisture', timestamp: { $gte: new Date(now - 14 * DAY_MS) } })
      .select('timestamp value')
      .lean()
  ]);

  // Monthly water: recommended by the engine (rejected advice excluded) vs actually applied.
  const water = Object.fromEntries(monthList.map((m) => [m, { month: m, recommendedLitres: 0, appliedLitres: 0 }]));
  for (const irr of irrigations) {
    const row = water[monthKey(new Date(irr.scheduledDate))];
    if (row) row.appliedLitres += irr.waterQuantity || 0;
  }
  for (const rec of recommendations) {
    if (rec.status === 'Rejected') continue;
    const row = water[monthKey(new Date(rec.createdAt))];
    if (row) row.recommendedLitres += rec.waterRequirement || 0;
  }
  const waterRows = monthList.map((m) => ({
    month: m,
    recommendedLitres: Math.round(water[m].recommendedLitres),
    appliedLitres: Math.round(water[m].appliedLitres)
  }));

  // Daily average soil moisture over the last 14 days.
  const byDay = new Map();
  for (const s of moistureDocs) {
    const day = new Date(s.timestamp).toISOString().slice(0, 10);
    const agg = byDay.get(day) || { sum: 0, n: 0 };
    agg.sum += s.value;
    agg.n += 1;
    byDay.set(day, agg);
  }
  const moistureTrend = [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, { sum, n }]) => ({ date, avgMoisture: Math.round((sum / n) * 10) / 10, readings: n }));

  const decided = recommendations.filter((r) => ['Accepted', 'Rejected', 'Completed'].includes(r.status));
  const accepted = recommendations.filter((r) => r.status === 'Accepted' || r.status === 'Completed').length;

  return {
    summary: {
      plots: plots.length,
      acres: Math.round(totalAcres * 10) / 10,
      recommendations: recommendations.length,
      acceptanceRate: decided.length ? Math.round((accepted / decided.length) * 100) : null,
      irrigationsCompleted: irrigations.filter((i) => i.status === 'Completed').length,
      waterRecommendedLitres: waterRows.reduce((s, w) => s + w.recommendedLitres, 0),
      waterAppliedLitres: waterRows.reduce((s, w) => s + w.appliedLitres, 0)
    },
    water: waterRows,
    moistureTrend,
    recommendationsByUrgency: countBy(recommendations, 'urgency'),
    recommendationsByStatus: countBy(recommendations, 'status'),
    advisorySources: countBy(recommendations, 'advisorySource'),
    method: {
      recommended: 'Litres in recommendations generated that month (rejected ones excluded)',
      applied: 'Irrigations recorded up to today (cancelled and future ones excluded)',
      note: 'Computed from demo data and simulated sensors, not field-measured results'
    }
  };
};

module.exports = { getAnalytics };
