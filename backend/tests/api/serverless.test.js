// Regression tests for running on Vercel, where api/index.js require()s the app and
// startServer() never runs, so each request must make sure the DB is connected.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

const backendDir = path.join(__dirname, '..', '..');
let mem;

before(async () => {
  mem = await MongoMemoryServer.create();
});

after(async () => {
  await mongoose.disconnect();
  await mem.stop();
});

test('on Vercel, the first request connects to the DB instead of timing out', async () => {
  process.env.VERCEL = '1';
  process.env.NODE_ENV = 'production';
  process.env.JWT_SECRET = 'test-only-secret';
  process.env.MONGO_URI = mem.getUri();
  // Same entry point Vercel uses. Note: no mongoose.connect() here on purpose.
  const app = require(path.join(backendDir, '..', 'api', 'index.js'));
  assert.equal(mongoose.connection.readyState, 0, 'not connected before the first request');

  const started = Date.now();
  const res = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'secret123' });
  assert.equal(res.status, 401, `expected 401 from a real DB lookup, got ${res.status}: ${JSON.stringify(res.body)}`);
  assert.ok(Date.now() - started < 5000, 'login should not wait for the 10s buffering timeout');
  assert.equal(mongoose.connection.readyState, 1);
});

const loadServerWith = (env) =>
  spawnSync(process.execPath, ['-e', `require(${JSON.stringify(path.join(backendDir, 'server.js'))})`], {
    // Run from a temp dir so a local backend/.env cannot supply JWT_SECRET.
    cwd: os.tmpdir(),
    env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, ...env },
    encoding: 'utf8'
  });

test('in production the app refuses to load without JWT_SECRET', () => {
  const r = loadServerWith({ NODE_ENV: 'production' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /JWT_SECRET/);
});

test('on Vercel the app refuses to load without JWT_SECRET, even if NODE_ENV is unset', () => {
  const r = loadServerWith({ VERCEL: '1' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /JWT_SECRET/);
});

test('in production the app loads when JWT_SECRET is set', () => {
  const r = loadServerWith({ NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(32) });
  assert.equal(r.status, 0, r.stderr);
});
