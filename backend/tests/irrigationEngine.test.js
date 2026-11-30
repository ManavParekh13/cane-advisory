const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateIrrigationRecommendation } = require('../services/irrigationEngine');

const basePlot = {
  _id: 'plot-1',
  area: 1,
  cropStage: 'Grand Growth (100-270d)',
  soilType: 'Black Soil (Clay Loam)'
};
const dry = { temperature: 30, humidity: 65, rainProbability: 10, rainfall: 0 };

const run = (overrides = {}) =>
  calculateIrrigationRecommendation({ plot: basePlot, currentMoisture: 30, weather: dry, ...overrides });

test('postpones irrigation when rain probability is high', () => {
  const r = run({ currentMoisture: 20, weather: { ...dry, rainProbability: 75 } });
  assert.equal(r.urgency, 'Not Required');
  assert.equal(r.waterRequirement, 0);
  assert.equal(r.duration, 0);
  assert.match(r.actionTitle, /Postpone/);
});

test('postpones irrigation when heavy rainfall is expected, even with low rain probability', () => {
  const r = run({ currentMoisture: 20, weather: { ...dry, rainProbability: 20, rainfall: 18 } });
  assert.equal(r.urgency, 'Not Required');
  assert.equal(r.waterRequirement, 0);
});

test('needs no irrigation when soil is already near field capacity', () => {
  const r = run({ currentMoisture: 50 });
  assert.equal(r.urgency, 'Not Required');
  assert.equal(r.waterRequirement, 0);
  assert.equal(r.yieldLossRisk, 'Very Low');
});

test('flags a critical deficit for very dry soil', () => {
  const r = run({ currentMoisture: 18 });
  assert.equal(r.urgency, 'Immediate');
  assert.equal(r.yieldLossRisk, 'High');
  assert.ok(r.waterRequirement > 0);
  assert.ok(r.duration >= 1.5 && r.duration <= 4.5);
});

test('moderate deficit gives high urgency with a bounded duration', () => {
  const r = run({ currentMoisture: 30 });
  assert.equal(r.urgency, 'High');
  assert.equal(r.yieldLossRisk, 'Moderate');
  assert.ok(r.duration >= 1.0 && r.duration <= 3.5);
});

test('adequate moisture gives light maintenance irrigation', () => {
  const r = run({ currentMoisture: 40 });
  assert.equal(r.urgency, 'Normal');
  assert.equal(r.yieldLossRisk, 'Low');
  assert.ok(r.waterRequirement > 0);
});

test('decision boundaries: 26% is moderate, 36% is maintenance, 48% needs nothing', () => {
  assert.equal(run({ currentMoisture: 25.9 }).urgency, 'Immediate');
  assert.equal(run({ currentMoisture: 26 }).urgency, 'High');
  assert.equal(run({ currentMoisture: 35.9 }).urgency, 'High');
  assert.equal(run({ currentMoisture: 36 }).urgency, 'Normal');
  assert.equal(run({ currentMoisture: 47.9 }).urgency, 'Normal');
  assert.equal(run({ currentMoisture: 48 }).urgency, 'Not Required');
});

test('grand growth stage needs more water than germination at the same moisture', () => {
  const grand = run({ plot: { ...basePlot, cropStage: 'Grand Growth (100-270d)' } });
  const germ = run({ plot: { ...basePlot, cropStage: 'Germination (0-35d)' } });
  assert.ok(grand.duration > germ.duration);
  assert.ok(grand.waterRequirement > germ.waterRequirement);
});

test('clay soil needs a longer run than sandy soil in the same conditions', () => {
  const clay = run({ plot: { ...basePlot, soilType: 'Black Soil (Clay Loam)' } });
  const sandy = run({ plot: { ...basePlot, soilType: 'Sandy Loam' } });
  assert.ok(clay.duration > sandy.duration);
});

test('hot, dry weather increases the irrigation duration', () => {
  const mild = run({ weather: { ...dry, temperature: 28, humidity: 65 } });
  const hot = run({ weather: { ...dry, temperature: 40, humidity: 30 } });
  assert.ok(hot.duration > mild.duration);
});

test('water requirement scales with plot area', () => {
  const one = run({ plot: { ...basePlot, area: 1 } });
  const two = run({ plot: { ...basePlot, area: 2 } });
  assert.ok(Math.abs(two.waterRequirement - one.waterRequirement * 2) <= 1);
});

test('water stress probability is highest at or below the wilting point', () => {
  const wilting = run({ currentMoisture: 20 });
  const comfortable = run({ currentMoisture: 45 });
  assert.equal(wilting.waterStressProbability, 92);
  assert.ok(comfortable.waterStressProbability < 30);
});

test('recommended date is in the future for postponed irrigation and today for critical deficits', () => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const critical = run({ currentMoisture: 18 });
  const postponed = run({ currentMoisture: 20, weather: { ...dry, rainProbability: 80 } });
  assert.ok(critical.recommendedDate >= now);
  assert.ok(postponed.recommendedDate > critical.recommendedDate);
});

test('missing plot fields and weather fall back to safe defaults', () => {
  const r = calculateIrrigationRecommendation({ plot: { _id: 'p' }, currentMoisture: 30 });
  assert.ok(typeof r.actionTitle === 'string' && r.actionTitle.length > 0);
  assert.ok(Array.isArray(r.factors) && r.factors.length > 0);
  assert.ok(Number.isFinite(r.waterRequirement));
});

test('every recommendation explains itself', () => {
  for (const m of [15, 28, 40, 50]) {
    const r = run({ currentMoisture: m });
    assert.ok(r.reason.length > 20, `reason missing at ${m}%`);
    assert.ok(r.factors.length >= 1, `factors missing at ${m}%`);
  }
});
