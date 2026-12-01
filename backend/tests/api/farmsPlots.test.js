const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

before(h.setup);
after(h.teardown);
beforeEach(h.clearDb);

// ---- Farms ----

test('farm CRUD: create, list, get, update, delete', async () => {
  const { token, user } = await h.registerUser();

  const created = await h.createFarm(token, { farmName: 'Panchaganga' });
  assert.equal(created.status, 201);
  const farmId = created.body.data._id;
  assert.equal(created.body.data.farmerId, user.id);
  assert.equal(created.body.data.soilType, 'Black Soil (Clay Loam)');

  const list = await h.request().get('/api/farms').set(h.auth(token));
  assert.equal(list.status, 200);
  assert.equal(list.body.count, 1);

  const one = await h.request().get(`/api/farms/${farmId}`).set(h.auth(token));
  assert.equal(one.status, 200);
  assert.deepEqual(one.body.data.plots, []);

  const updated = await h.request().put(`/api/farms/${farmId}`).set(h.auth(token)).send({ totalArea: 12.5 });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.totalArea, 12.5);
  assert.equal(updated.body.data.farmName, 'Panchaganga');

  const del = await h.request().delete(`/api/farms/${farmId}`).set(h.auth(token));
  assert.equal(del.status, 200);
  const gone = await h.request().get(`/api/farms/${farmId}`).set(h.auth(token));
  assert.equal(gone.status, 404);
});

test('farm create validates input', async () => {
  const { token } = await h.registerUser();
  const res = await h.request().post('/api/farms').set(h.auth(token)).send({ totalArea: -3, soilType: 'Moon Dust' });
  assert.equal(res.status, 400);
  const fields = res.body.errors.map((e) => e.field).sort();
  assert.deepEqual(fields, ['farmName', 'location', 'soilType', 'totalArea']);
});

test('farm update cannot reassign the farm to another user', async () => {
  const a = await h.registerUser();
  const b = await h.registerUser();
  const farm = await h.createFarm(a.token);
  const res = await h
    .request()
    .put(`/api/farms/${farm.body.data._id}`)
    .set(h.auth(a.token))
    .send({ farmerId: b.user.id, farmName: 'Renamed' });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.farmerId, a.user.id);
  assert.equal(res.body.data.farmName, 'Renamed');
});

test("a farmer cannot read, edit or delete another farmer's farm", async () => {
  const a = await h.registerUser();
  const b = await h.registerUser();
  const farmId = (await h.createFarm(a.token)).body.data._id;

  const list = await h.request().get('/api/farms').set(h.auth(b.token));
  assert.equal(list.body.count, 0);
  assert.equal((await h.request().get(`/api/farms/${farmId}`).set(h.auth(b.token))).status, 403);
  assert.equal(
    (await h.request().put(`/api/farms/${farmId}`).set(h.auth(b.token)).send({ farmName: 'Hijacked' })).status,
    403
  );
  assert.equal((await h.request().delete(`/api/farms/${farmId}`).set(h.auth(b.token))).status, 403);
});

test('an invalid farm id returns 404, not 500', async () => {
  const { token } = await h.registerUser();
  const res = await h.request().get('/api/farms/not-an-id').set(h.auth(token));
  assert.equal(res.status, 404);
});

test('deleting a farm deletes its plots', async () => {
  const { token } = await h.registerUser();
  const farmId = (await h.createFarm(token)).body.data._id;
  await h.createPlot(token, farmId);
  await h.request().delete(`/api/farms/${farmId}`).set(h.auth(token));
  const plots = await h.request().get('/api/plots').set(h.auth(token));
  assert.equal(plots.body.count, 0);
});

// ---- Plots ----

test('plot CRUD: create (with baseline sensors), list, get, update, delete', async () => {
  const { token } = await h.registerUser();
  const farmId = (await h.createFarm(token, { soilType: 'Red Loam' })).body.data._id;

  const created = await h.createPlot(token, farmId, { plotName: 'A-101', area: 3 });
  assert.equal(created.status, 201);
  const plotId = created.body.data._id;
  assert.equal(created.body.data.soilType, 'Red Loam', 'plot inherits the farm soil type');

  const list = await h.request().get('/api/plots').set(h.auth(token));
  assert.equal(list.body.count, 1);
  assert.equal(list.body.data[0].latestSensors.soilMoisture, 36);

  const one = await h.request().get(`/api/plots/${plotId}`).set(h.auth(token));
  assert.equal(one.status, 200);
  assert.equal(one.body.data.recentSensors.length, 4);

  const updated = await h
    .request()
    .put(`/api/plots/${plotId}`)
    .set(h.auth(token))
    .send({ cropStage: 'Tillering (35-100d)', area: 4 });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.cropStage, 'Tillering (35-100d)');
  assert.equal(updated.body.data.area, 4);

  const del = await h.request().delete(`/api/plots/${plotId}`).set(h.auth(token));
  assert.equal(del.status, 200);
  assert.equal((await h.request().get(`/api/plots/${plotId}`).set(h.auth(token))).status, 404);
});

test('plot create accepts the full form the frontend sends', async () => {
  const { token } = await h.registerUser();
  const farmId = (await h.createFarm(token)).body.data._id;
  const res = await h.createPlot(token, farmId, {
    crop: 'Sugarcane',
    cropVariety: 'Co 0238 (Karan 4)',
    cropStage: 'Grand Growth (100-270d)',
    latitude: 16.7128,
    longitude: 74.3214,
    soilType: 'Black Soil (Clay Loam)',
    plantingDate: '2026-06-01',
    status: 'Healthy'
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.cropVariety, 'Co 0238 (Karan 4)');
});

test('plot create validates input', async () => {
  const { token } = await h.registerUser();
  const res = await h
    .request()
    .post('/api/plots')
    .set(h.auth(token))
    .send({ farmId: 'nope', area: 0, cropStage: 'Flowering', latitude: 200 });
  assert.equal(res.status, 400);
  const fields = res.body.errors.map((e) => e.field).sort();
  assert.deepEqual(fields, ['area', 'cropStage', 'farmId', 'latitude', 'plotName']);
});

test("a farmer cannot add a plot to another farmer's farm", async () => {
  const a = await h.registerUser();
  const b = await h.registerUser();
  const farmId = (await h.createFarm(a.token)).body.data._id;
  const res = await h.createPlot(b.token, farmId);
  assert.equal(res.status, 403);
});

test("a farmer cannot read, edit or delete another farmer's plot", async () => {
  const a = await h.registerUser();
  const b = await h.registerUser();
  const farmId = (await h.createFarm(a.token)).body.data._id;
  const plotId = (await h.createPlot(a.token, farmId)).body.data._id;

  assert.equal((await h.request().get('/api/plots').set(h.auth(b.token))).body.count, 0);
  assert.equal((await h.request().get(`/api/plots/${plotId}`).set(h.auth(b.token))).status, 403);
  assert.equal(
    (await h.request().put(`/api/plots/${plotId}`).set(h.auth(b.token)).send({ plotName: 'Mine now' })).status,
    403
  );
  assert.equal((await h.request().delete(`/api/plots/${plotId}`).set(h.auth(b.token))).status, 403);
});

test("a farmer cannot move their plot onto another farmer's farm", async () => {
  const a = await h.registerUser();
  const b = await h.registerUser();
  const farmA = (await h.createFarm(a.token)).body.data._id;
  const farmB = (await h.createFarm(b.token)).body.data._id;
  const plotId = (await h.createPlot(a.token, farmA)).body.data._id;

  const res = await h.request().put(`/api/plots/${plotId}`).set(h.auth(a.token)).send({ farmId: farmB });
  assert.equal(res.status, 403);
  const after = await h.request().get(`/api/plots/${plotId}`).set(h.auth(a.token));
  assert.equal(after.body.data.farmId._id, farmA);
});

test('a farmer can move a plot between their own farms', async () => {
  const { token } = await h.registerUser();
  const farm1 = (await h.createFarm(token)).body.data._id;
  const farm2 = (await h.createFarm(token, { farmName: 'Second' })).body.data._id;
  const plotId = (await h.createPlot(token, farm1)).body.data._id;
  const res = await h.request().put(`/api/plots/${plotId}`).set(h.auth(token)).send({ farmId: farm2 });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.farmId, farm2);
});
