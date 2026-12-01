// Cross-user access attempts on sensors, irrigation logs and alerts.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');
const Irrigation = require('../../models/Irrigation');
const Alert = require('../../models/Alert');

before(h.setup);
after(h.teardown);
beforeEach(h.clearDb);

const setup = async () => {
  const owner = await h.registerUser();
  const intruder = await h.registerUser();
  const farmId = (await h.createFarm(owner.token)).body.data._id;
  const plotId = (await h.createPlot(owner.token, farmId)).body.data._id;
  return { owner, intruder, plotId };
};

const get = (token, path) => h.request().get(path).set(h.auth(token));

test('sensor readings: the owner can read them, another farmer gets 403', async () => {
  const { owner, intruder, plotId } = await setup();
  for (const path of [`/api/sensors/${plotId}`, `/api/sensors/${plotId}/latest`, `/api/sensors/${plotId}/history`]) {
    assert.equal((await get(owner.token, path)).status, 200, `owner ${path}`);
    assert.equal((await get(intruder.token, path)).status, 403, `intruder ${path}`);
  }
});

test('sensor readings for an unknown or invalid plot id return 404', async () => {
  const { owner } = await setup();
  assert.equal((await get(owner.token, '/api/sensors/000000000000000000000000/latest')).status, 404);
  assert.equal((await get(owner.token, '/api/sensors/not-an-id/latest')).status, 404);
});

test("a farmer cannot inject sensor readings into another farmer's plot", async () => {
  const { owner, intruder, plotId } = await setup();
  const body = { plotId, sensorType: 'Soil Moisture', value: 99, unit: '%' };
  const res = await h.request().post('/api/sensors').set(h.auth(intruder.token)).send(body);
  assert.equal(res.status, 403);
  const latest = await get(owner.token, `/api/sensors/${plotId}/latest`);
  assert.equal(latest.body.data['Soil Moisture'].value, 36, 'reading unchanged');

  const own = await h.request().post('/api/sensors').set(h.auth(owner.token)).send(body);
  assert.equal(own.status, 201);
});

test("irrigation logs: another farmer cannot read, create, update or delete them", async () => {
  const { owner, intruder, plotId } = await setup();
  const irr = await Irrigation.create({ plotId, scheduledDate: new Date(), duration: 2, waterQuantity: 5000, status: 'Scheduled', source: 'Manual Schedule' });

  assert.equal((await get(owner.token, `/api/irrigation/plot/${plotId}`)).status, 200);
  assert.equal((await get(intruder.token, `/api/irrigation/plot/${plotId}`)).status, 403);

  const created = await h.request().post('/api/irrigation').set(h.auth(intruder.token)).send({ plotId, duration: 1 });
  assert.equal(created.status, 403);

  const updated = await h.request().put(`/api/irrigation/${irr._id}`).set(h.auth(intruder.token)).send({ status: 'Completed' });
  assert.equal(updated.status, 403);
  const deleted = await h.request().delete(`/api/irrigation/${irr._id}`).set(h.auth(intruder.token));
  assert.equal(deleted.status, 403);

  const still = await Irrigation.findById(irr._id);
  assert.equal(still.status, 'Scheduled', 'not modified or deleted');

  const ownUpdate = await h.request().put(`/api/irrigation/${irr._id}`).set(h.auth(owner.token)).send({ status: 'Completed' });
  assert.equal(ownUpdate.status, 200);
  const ownDelete = await h.request().delete(`/api/irrigation/${irr._id}`).set(h.auth(owner.token));
  assert.equal(ownDelete.status, 200);
});

test("a farmer cannot mark another farmer's alert as read", async () => {
  const { owner, intruder } = await setup();
  const alert = await Alert.create({ userId: owner.user.id, type: 'info', title: 'Private', message: 'For the owner', severity: 'Low' });
  const res = await h.request().put(`/api/alerts/${alert._id}/read`).set(h.auth(intruder.token));
  assert.equal(res.status, 404);
  assert.equal((await Alert.findById(alert._id)).isRead, false);

  const own = await h.request().put(`/api/alerts/${alert._id}/read`).set(h.auth(owner.token));
  assert.equal(own.status, 200);
  assert.equal(own.body.data.isRead, true);
});
