/**
 * Analytics computed from the records actually stored in the database: no invented
 * figures. Water savings are an ESTIMATE against a stated baseline: conventional furrow
 * irrigation of 75 mm every 10 days, a common schedule for sugarcane in Maharashtra.
 */
const Plot = require('../models/Plot');
const Farm = require('../models/Farm');
const Irrigation = require('../models/Irrigation');
const AIRecommendation = require('../models/Recommendation');
const Sensor = require('../models/Sensor');

const SQ_M_PER_ACRE = 4046.86;
const BASELINE = { depthMm: 75, intervalDays: 10 };
const DAY_MS = 24 * 60 * 60 * 1000;

/** Litres a fixed schedule would apply to `acres` over `days` (75 mm every 10 days). */
const baselineLitres = (acres, days, { depthMm, intervalDays } = BASELINE) =>
  Math.round(acres * SQ_M_PER_ACRE * (depthMm / 1000) * 1000 * (days / intervalDays));

const monthKey = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;

const lastMonths = (now, count) => {
  const out = [];
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  for (let i = count - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push(monthKey(m));
  }
  return out;
};

/** Plot ids the user may see: their own as a farmer, all as admin/agronomist. */
const scopePlots = async (user) => {
  if (user.role !== 'farmer') return Plot.find({}).select('_id area plotName');
  const farmIds = (await Farm.find({ farmerId: user.id }).select('_id')).map((f) => f._id);
  return Plot.find({ farmId: { $in: farmIds } }).select('_id area plotName');
};

const getAnalytics = async (user, { now = new Date(), months = 6 } = {}) => {
  const plots = await scopePlots(user);
  const plotIds = plots.map((p) => p._id);
  const totalAcres = plots.reduce((sum, p) => sum + (p.area || 0), 0);

  const monthList = lastMonths(now, months);
  const since = new Date(`${monthList[0]}-01T00:00:00Z`);

  const [irrigations, recommendations, moistureDocs] = await Promise.all([
    Irrigation.find({ plotId: { $in: plotIds }, scheduledDate: { $gte: since, $lte: now }, status: { $ne: 'Cancelled' } })
      .select('scheduledDate waterQuantity status source')
      .lean(),
    AIRecommendation.find({ plotId: { $in: plotIds } }).select('status urgency advisorySource waterRequirement createdAt').lean(),
    Sensor.find({ plotId: { $in: plotIds }, sensorType: 'Soil Moisture', timestamp: { $gte: new Date(now - 14 * DAY_MS) } })
      .select('timestamp value')
      .lean()
  ]);

  // Monthly water: what the app scheduled/applied vs the fixed-schedule baseline.
  const appliedByMonth = Object.fromEntries(monthList.map((m) => [m, 0]));
  for (const irr of irrigations) {
    const key = monthKey(new Date(irr.scheduledDate));
    if (key in appliedByMonth) appliedByMonth[key] += irr.waterQuantity || 0;
  }
  const water = monthList.map((m, i) => {
    const start = new Date(`${m}-01T00:00:00Z`);
    const next = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
    const end = i === monthList.length - 1 ? now : next; // current month only up to today
    const days = Math.max(0, (end - start) / DAY_MS);
    return { month: m, appliedLitres: Math.round(appliedByMonth[m]), baselineLitres: baselineLitres(totalAcres, days) };
  });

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

  const countBy = (items, key) =>
    items.reduce((acc, item) => {
      const k = item[key] || 'unknown';
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {});

  const decided = recommendations.filter((r) => r.status === 'Accepted' || r.status === 'Rejected' || r.status === 'Completed');
  const accepted = recommendations.filter((r) => r.status === 'Accepted' || r.status === 'Completed').length;
  const totalApplied = water.reduce((s, w) => s + w.appliedLitres, 0);
  const totalBaseline = water.reduce((s, w) => s + w.baselineLitres, 0);

  return {
    summary: {
      plots: plots.length,
      acres: Math.round(totalAcres * 10) / 10,
      recommendations: recommendations.length,
      acceptanceRate: decided.length ? Math.round((accepted / decided.length) * 100) : null,
      irrigationsCompleted: irrigations.filter((i) => i.status === 'Completed').length,
      waterAppliedLitres: totalApplied,
      baselineLitres: totalBaseline,
      estimatedSavingsPct: totalBaseline > 0 ? Math.round(((totalBaseline - totalApplied) / totalBaseline) * 100) : null
    },
    water,
    moistureTrend,
    recommendationsByUrgency: countBy(recommendations, 'urgency'),
    recommendationsByStatus: countBy(recommendations, 'status'),
    advisorySources: countBy(recommendations, 'advisorySource'),
    method: {
      baseline: `Conventional furrow irrigation: ${BASELINE.depthMm} mm every ${BASELINE.intervalDays} days over the same plot area`,
      applied: 'Irrigations recorded in Cane Advisory up to today (cancelled and future ones excluded)',
      note: 'Estimates from demo data and simulated sensors, not field-measured results'
    }
  };
};

module.exports = { getAnalytics, baselineLitres, BASELINE };
