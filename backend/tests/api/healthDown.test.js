// Runs in its own process: production settings, so connectDB() fails instead of falling
// back to the embedded in-memory database that local development uses.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

test('GET /api/health returns 503 with db "down" when the database is unreachable', async () => {
  process.env.NODE_ENV = 'production';
  process.env.JWT_SECRET = 'test-only-secret';
  process.env.MONGO_URI = 'mongodb://127.0.0.1:1/unreachable';
  const app = require('../../server');

  const res = await request(app).get('/api/health');
  assert.equal(res.status, 503);
  assert.equal(res.body.status, 'error');
  assert.equal(res.body.db, 'down');
  assert.ok(res.body.version);
});
