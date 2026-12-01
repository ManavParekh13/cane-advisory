const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');
const Irrigation = require('../../models/Irrigation');
const { baselineLitres } = require('../../services/analyticsService');

before(h.setup);
after(h.teardown);
beforeEach(h.clearDb);

test('baseline: 75 mm every 10 days on 1 acre for 10 days is about 303,515 litres', () => {
  // 4046.86 m² × 0.075 m = 303.5 m³ = 303,515 L
  assert.equal(baselineLitres(1, 10), 303515);
  assert.equal(baselineLitres(2, 5), 303515);
  assert.equal(baselineLitres(0, 30), 0);
});

test('analytics requires a token', async () => {
  const res = await h.request().get('/api/stats/analytics');
  assert.equal(res.status, 401);
});

test('a new farmer gets zeros, not invented figures', async () => {
  const { token } = await h.registerUser();
  const res = await h.request().get('/api/stats/analytics').set(h.auth(token));
  assert.equal(res.status, 200);
  const d = res.body.data;
  assert.equal(d.summary.plots, 0);
  assert.equal(d.summary.recommendations, 0);
  assert.equal(d.summary.acceptanceRate, null);
  assert.equal(d.summary.estimatedSavingsPct, null);
  assert.equal(d.water.length, 6);
  assert.ok(d.water.every((w) => w.appliedLitres === 0 && w.baselineLitres === 0));
  assert.match(d.method.note, /not field-measured/);
});

test('analytics reflects the farmer’s real recommendations, irrigations and sensor readings', async () => {
  const { token } = await h.registerUser();
  const farmId = (await h.createFarm(token)).body.data._id;
  const plotId = (await h.createPlot(token, farmId, { area: 2 })).body.data._id;

  const gen = () => h.request().post('/api/recommendations/generate').set(h.auth(token)).send({ plotId });
  const r1 = (await gen()).body.data;
  const r2 = (await gen()).body.data;
  await gen();
  await h.request().put(`/api/recommendations/${r1._id}/accept`).set(h.auth(token));
  await h.request().put(`/api/recommendations/${r2._id}/reject`).set(h.auth(token));
  await Irrigation.create({ plotId, scheduledDate: new Date(), duration: 2, waterQuantity: 10000, status: 'Completed', source: 'Manual Schedule' });
  await Irrigation.create({ plotId, scheduledDate: new Date(), duration: 2, waterQuantity: 99999, status: 'Cancelled', source: 'Manual Schedule' });

  const d = (await h.request().get('/api/stats/analytics').set(h.auth(token))).body.data;
  assert.equal(d.summary.plots, 1);
  assert.equal(d.summary.acres, 2);
  assert.equal(d.summary.recommendations, 3);
  assert.equal(d.summary.acceptanceRate, 50, '1 accepted of 2 decided; pending ones excluded');
  assert.equal(d.summary.irrigationsCompleted, 1);
  const thisMonth = d.water[d.water.length - 1];
  // Counted: the completed 10,000 L. Not counted: the cancelled one, and the irrigation the
  // accepted recommendation scheduled for tomorrow (future water is not "applied").
  assert.ok(new Date(r1.recommendedDate) > new Date(), 'accepted recommendation is scheduled in the future');
  assert.equal(thisMonth.appliedLitres, 10000);
  assert.ok(thisMonth.baselineLitres > 0);
  assert.equal(d.recommendationsByStatus.Pending, 1);
  assert.equal(d.advisorySources['rule-based'], 3);
  assert.equal(d.moistureTrend.length, 1, 'baseline sensor readings from plot creation');
  assert.equal(d.moistureTrend[0].avgMoisture, 36);
});

test("a farmer's analytics exclude other farmers' data", async () => {
  const a = await h.registerUser();
  const b = await h.registerUser();
  const farmId = (await h.createFarm(a.token)).body.data._id;
  await h.createPlot(a.token, farmId, { area: 5 });
  const d = (await h.request().get('/api/stats/analytics').set(h.auth(b.token))).body.data;
  assert.equal(d.summary.plots, 0);
  assert.equal(d.summary.acres, 0);
});
