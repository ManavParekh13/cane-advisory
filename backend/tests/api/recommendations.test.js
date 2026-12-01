const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const h = require('./helpers');

before(h.setup);
after(h.teardown);
beforeEach(h.clearDb);

const setupPlot = async () => {
  const owner = await h.registerUser();
  const farmId = (await h.createFarm(owner.token)).body.data._id;
  const plotId = (await h.createPlot(owner.token, farmId, { plotName: 'Rec Plot', area: 2 })).body.data._id;
  return { owner, farmId, plotId };
};

const generate = (token, plotId) =>
  h.request().post('/api/recommendations/generate').set(h.auth(token)).send({ plotId });

test('generate returns an explained recommendation computed from the plot sensors', async () => {
  const { owner, plotId } = await setupPlot();
  const res = await generate(owner.token, plotId);
  assert.equal(res.status, 201);
  const rec = res.body.data;
  assert.equal(rec.plotId._id, plotId);
  assert.equal(rec.plotId.plotName, 'Rec Plot');
  assert.equal(rec.status, 'Pending');
  // New plots start with a 36% soil moisture baseline reading.
  assert.equal(rec.soilMoisture, 36);
  assert.ok(rec.reason && rec.reason.length > 0, 'recommendation explains itself');
  assert.ok(rec.duration >= 0 && rec.waterRequirement >= 0);
});

test('generate also creates an alert for the user', async () => {
  const { owner, plotId } = await setupPlot();
  await generate(owner.token, plotId);
  const alerts = await h.request().get('/api/alerts').set(h.auth(owner.token));
  assert.equal(alerts.status, 200);
  assert.ok(alerts.body.data.some((a) => /Rec Plot/.test(a.title)));
});

test('generated recommendations show up in the list and per-plot endpoints', async () => {
  const { owner, plotId } = await setupPlot();
  await generate(owner.token, plotId);
  const all = await h.request().get('/api/recommendations').set(h.auth(owner.token));
  assert.equal(all.body.count, 1);
  const byPlot = await h.request().get(`/api/recommendations/${plotId}`).set(h.auth(owner.token));
  assert.equal(byPlot.body.count, 1);
});

test('generate validates plotId', async () => {
  const { owner } = await setupPlot();
  const missing = await h.request().post('/api/recommendations/generate').set(h.auth(owner.token)).send({});
  assert.equal(missing.status, 400);
  const bad = await generate(owner.token, 'not-an-id');
  assert.equal(bad.status, 400);
  const unknown = await generate(owner.token, new mongoose.Types.ObjectId().toString());
  assert.equal(unknown.status, 404);
});

test("a farmer cannot generate or read recommendations for another farmer's plot", async () => {
  const { owner, plotId } = await setupPlot();
  const intruder = await h.registerUser();

  assert.equal((await generate(intruder.token, plotId)).status, 403);

  await generate(owner.token, plotId);
  const byPlot = await h.request().get(`/api/recommendations/${plotId}`).set(h.auth(intruder.token));
  assert.equal(byPlot.status, 403);
  const all = await h.request().get('/api/recommendations').set(h.auth(intruder.token));
  assert.equal(all.body.count, 0);
});

test('accepting a recommendation schedules an irrigation', async () => {
  const { owner, plotId } = await setupPlot();
  const recId = (await generate(owner.token, plotId)).body.data._id;
  const res = await h.request().put(`/api/recommendations/${recId}/accept`).set(h.auth(owner.token));
  assert.equal(res.status, 200);
  assert.equal(res.body.data.recommendation.status, 'Accepted');
  assert.equal(res.body.data.irrigation.status, 'Scheduled');
  assert.equal(res.body.data.irrigation.plotId, plotId);
});

test('rejecting a recommendation marks it rejected', async () => {
  const { owner, plotId } = await setupPlot();
  const recId = (await generate(owner.token, plotId)).body.data._id;
  const res = await h.request().put(`/api/recommendations/${recId}/reject`).set(h.auth(owner.token));
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'Rejected');
});

test("a farmer cannot accept or reject another farmer's recommendation", async () => {
  const { owner, plotId } = await setupPlot();
  const intruder = await h.registerUser();
  const recId = (await generate(owner.token, plotId)).body.data._id;

  assert.equal((await h.request().put(`/api/recommendations/${recId}/accept`).set(h.auth(intruder.token))).status, 403);
  assert.equal((await h.request().put(`/api/recommendations/${recId}/reject`).set(h.auth(intruder.token))).status, 403);

  const still = await h.request().get(`/api/recommendations/${plotId}`).set(h.auth(owner.token));
  assert.equal(still.body.data[0].status, 'Pending');
});
