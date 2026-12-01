const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const h = require('./helpers');

before(h.setup);
after(h.teardown);
beforeEach(h.clearDb);

test('register creates a farmer and returns a token, without leaking the password', async () => {
  const { res } = await h.registerUser({ email: 'New.User@Example.com' });
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'new.user@example.com');
  assert.equal(res.body.user.role, 'farmer');
  assert.equal(res.body.user.password, undefined);
});

test('register rejects a duplicate email (case-insensitive)', async () => {
  await h.registerUser({ email: 'dup@example.com' });
  const { res } = await h.registerUser({ email: 'DUP@example.com' });
  assert.equal(res.status, 400);
  assert.match(res.body.message, /already exists/);
});

test('register cannot self-assign the admin or agronomist role', async () => {
  for (const role of ['admin', 'agronomist']) {
    const { res } = await h.registerUser({ role });
    assert.equal(res.status, 400, `role ${role} should be rejected`);
    assert.ok(res.body.errors.some((e) => e.field === 'role'));
  }
});

test('register validates required fields and returns field errors', async () => {
  const res = await h.request().post('/api/auth/register').send({});
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  const fields = res.body.errors.map((e) => e.field).sort();
  assert.deepEqual(fields, ['email', 'name', 'password']);
});

test('register rejects an invalid email and a short password', async () => {
  const res = await h
    .request()
    .post('/api/auth/register')
    .send({ name: 'X', email: 'not-an-email', password: '123' });
  assert.equal(res.status, 400);
  const fields = res.body.errors.map((e) => e.field).sort();
  assert.deepEqual(fields, ['email', 'password']);
});

test('login succeeds with the right password and the token identifies the user', async () => {
  const { user, body } = await h.registerUser();
  const res = await h.request().post('/api/auth/login').send({ email: body.email, password: body.password });
  assert.equal(res.status, 200);
  const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
  assert.equal(decoded.id, user.id);
});

test('login with a wrong password returns 401 and a generic message', async () => {
  const { body } = await h.registerUser();
  const res = await h.request().post('/api/auth/login').send({ email: body.email, password: 'wrong-password' });
  assert.equal(res.status, 401);
  assert.equal(res.body.message, 'Invalid email or password');
  assert.equal(res.body.token, undefined);
});

test('login with an unknown email returns the same 401 message', async () => {
  const res = await h.request().post('/api/auth/login').send({ email: 'ghost@example.com', password: 'secret123' });
  assert.equal(res.status, 401);
  assert.equal(res.body.message, 'Invalid email or password');
});

test('login with missing fields returns 400', async () => {
  const res = await h.request().post('/api/auth/login').send({ email: 'a@example.com' });
  assert.equal(res.status, 400);
});

test('GET /api/auth/me returns the current user', async () => {
  const { token, body } = await h.registerUser();
  const res = await h.request().get('/api/auth/me').set(h.auth(token));
  assert.equal(res.status, 200);
  assert.equal(res.body.data.email, body.email);
});

test('/api/health reports ok', async () => {
  const res = await h.request().get('/api/health');
  assert.equal(res.status, 200);
});
