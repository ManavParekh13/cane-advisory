// Shared setup for API tests: one in-memory MongoDB per test file (node --test runs
// each file in its own process), the real Express app, and a few request helpers.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

let mem;
let app;

const setup = async () => {
  mem = await MongoMemoryServer.create();
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-only-secret';
  process.env.MONGO_URI = mem.getUri();
  await mongoose.connect(mem.getUri());
  app = require('../../server');
  return app;
};

const teardown = async () => {
  await mongoose.disconnect();
  if (mem) await mem.stop();
};

const clearDb = async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
};

let counter = 0;
const registerUser = async (overrides = {}) => {
  counter += 1;
  const body = {
    name: `Farmer ${counter}`,
    email: `farmer${counter}@example.com`,
    password: 'secret123',
    ...overrides
  };
  const res = await request(app).post('/api/auth/register').send(body);
  return { res, token: res.body.token, user: res.body.user, body };
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const createFarm = (token, overrides = {}) =>
  request(app)
    .post('/api/farms')
    .set(auth(token))
    .send({ farmName: 'Test Farm', location: 'Kolhapur', totalArea: 10, ...overrides });

const createPlot = (token, farmId, overrides = {}) =>
  request(app)
    .post('/api/plots')
    .set(auth(token))
    .send({ farmId, plotName: 'Plot A', area: 2.5, ...overrides });

module.exports = {
  setup,
  teardown,
  clearDb,
  registerUser,
  auth,
  createFarm,
  createPlot,
  request: () => request(app)
};
