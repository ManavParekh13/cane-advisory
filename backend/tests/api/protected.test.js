const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const h = require('./helpers');

before(h.setup);
after(h.teardown);

const protectedRoutes = [
  ['get', '/api/auth/me'],
  ['get', '/api/farms'],
  ['post', '/api/farms'],
  ['get', '/api/plots'],
  ['post', '/api/plots'],
  ['get', '/api/recommendations'],
  ['post', '/api/recommendations/generate'],
  ['get', '/api/sensors/000000000000000000000000'],
  ['get', '/api/stats/farmer'],
  ['get', '/api/irrigation'],
  ['get', '/api/weather'],
  ['get', '/api/alerts'],
  ['post', '/api/assistant/chat']
];

for (const [method, path] of protectedRoutes) {
  test(`${method.toUpperCase()} ${path} returns 401 without a token`, async () => {
    const res = await h.request()[method](path);
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });
}

test('a malformed token returns 401', async () => {
  const res = await h.request().get('/api/farms').set(h.auth('not.a.jwt'));
  assert.equal(res.status, 401);
});

test('a token signed with a different secret returns 401', async () => {
  const forged = jwt.sign({ id: new mongoose.Types.ObjectId().toString(), role: 'admin' }, 'some-other-secret');
  const res = await h.request().get('/api/farms').set(h.auth(forged));
  assert.equal(res.status, 401);
});

test('an expired token returns 401', async () => {
  const { user } = await h.registerUser();
  const expired = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: -10 });
  const res = await h.request().get('/api/farms').set(h.auth(expired));
  assert.equal(res.status, 401);
});

test('a valid token for a deleted user returns 401', async () => {
  const ghost = jwt.sign({ id: new mongoose.Types.ObjectId().toString() }, process.env.JWT_SECRET);
  const res = await h.request().get('/api/farms').set(h.auth(ghost));
  assert.equal(res.status, 401);
});

test('admin-only user list returns 403 for a farmer', async () => {
  const { token } = await h.registerUser();
  const res = await h.request().get('/api/users').set(h.auth(token));
  assert.equal(res.status, 403);
});
