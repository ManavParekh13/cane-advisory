const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');
const { version } = require('../../package.json');

before(h.setup);
after(h.teardown);
afterEach(() => {
  delete process.env.VERCEL_GIT_COMMIT_SHA;
});

test('GET /api/health reports ok with a working database', async () => {
  const res = await h.request().get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.db, 'ok');
  assert.equal(res.body.version, version);
  assert.equal(res.body.commit, null);
  assert.ok(!Number.isNaN(Date.parse(res.body.timestamp)));
});

test('health is never cached and needs no token', async () => {
  const res = await h.request().get('/api/health');
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.status, 200);
});

test('health reports the short deployed commit on Vercel', async () => {
  process.env.VERCEL_GIT_COMMIT_SHA = 'ed35b54ca4f6dc4652a2bf83f756963f96cf816a';
  const res = await h.request().get('/api/health');
  assert.equal(res.body.commit, 'ed35b54');
});

test('health does not leak data such as the user count', async () => {
  await h.registerUser();
  const res = await h.request().get('/api/health');
  assert.deepEqual(Object.keys(res.body).sort(), ['commit', 'db', 'status', 'timestamp', 'version']);
});
