// API tests for the Generative AI layer: recommendations and assistant chat, with Gemini
// both absent (rule-based fallback) and mocked.
const { test, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');
const writer = require('../../services/advisoryWriter');

before(h.setup);
after(h.teardown);
beforeEach(async () => {
  await h.clearDb();
  delete process.env.GEMINI_API_KEY;
  writer.setClientFactory(null);
});
afterEach(() => {
  delete process.env.GEMINI_API_KEY;
  writer.setClientFactory(null);
});

const mockGemini = (reply) => {
  process.env.GEMINI_API_KEY = 'test-key';
  const calls = [];
  writer.setClientFactory(() => ({
    models: {
      generateContent: async (req) => {
        calls.push(req);
        return { text: typeof reply === 'function' ? reply(req) : reply };
      }
    }
  }));
  return calls;
};

const setupPlot = async (userOverrides = {}) => {
  const owner = await h.registerUser(userOverrides);
  const farmId = (await h.createFarm(owner.token)).body.data._id;
  const plotId = (await h.createPlot(owner.token, farmId, { plotName: 'North Field', area: 2 })).body.data._id;
  return { owner, plotId };
};

const generate = (token, body) => h.request().post('/api/recommendations/generate').set(h.auth(token)).send(body);

test('without a Gemini key, recommendations carry a rule-based advisory in English by default', async () => {
  const { owner, plotId } = await setupPlot();
  const res = await generate(owner.token, { plotId });
  assert.equal(res.status, 201);
  const rec = res.body.data;
  assert.equal(rec.advisorySource, 'rule-based');
  assert.equal(rec.advisoryFallbackReason, 'not-configured');
  assert.equal(rec.advisoryLanguage, 'en');
  assert.ok(rec.advisoryText.includes(String(rec.duration)));
});

test("the advisory uses the farmer's preferred language when none is given", async () => {
  const { owner, plotId } = await setupPlot({ preferredLanguage: 'kn' });
  const res = await generate(owner.token, { plotId });
  assert.equal(res.body.data.advisoryLanguage, 'kn');
  assert.match(res.body.data.advisoryText, /[ಀ-೿]/);
});

test('an explicit language overrides the preference', async () => {
  const { owner, plotId } = await setupPlot({ preferredLanguage: 'kn' });
  const res = await generate(owner.token, { plotId, language: 'hi' });
  assert.equal(res.body.data.advisoryLanguage, 'hi');
  assert.match(res.body.data.advisoryText, /[ऀ-ॿ]/);
});

test('an unsupported language is rejected', async () => {
  const { owner, plotId } = await setupPlot();
  const res = await generate(owner.token, { plotId, language: 'fr' });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.some((e) => e.field === 'language'));
});

test('with Gemini configured, its advisory is stored with source "gemini" while the engine numbers stay', async () => {
  const { owner, plotId } = await setupPlot();
  const baseline = (await generate(owner.token, { plotId })).body.data;
  const calls = mockGemini(() => `Irrigate lightly tomorrow for ${baseline.duration} hours. The soil is close to the comfortable range.`);

  const res = await generate(owner.token, { plotId, language: 'mr' });
  const rec = res.body.data;
  assert.equal(rec.advisorySource, 'gemini');
  assert.equal(rec.advisoryModel, 'gemini-3.5-flash');
  assert.equal(rec.advisoryLanguage, 'mr');
  assert.match(rec.advisoryText, /Irrigate lightly tomorrow/);
  assert.equal(rec.duration, baseline.duration, 'Gemini does not change the engine decision');
  assert.equal(rec.waterRequirement, baseline.waterRequirement);
  assert.equal(calls.length, 1);
  assert.doesNotMatch(calls[0].contents, /North Field|example\.com/);
});

test('assistant chat validates the message', async () => {
  const { owner } = await setupPlot();
  const res = await h.request().post('/api/assistant/chat').set(h.auth(owner.token)).send({ message: '' });
  assert.equal(res.status, 400);
});

test('assistant chat answers with the keyword assistant when Gemini is not configured', async () => {
  const { owner } = await setupPlot();
  const res = await h
    .request()
    .post('/api/assistant/chat')
    .set(h.auth(owner.token))
    .send({ message: 'Should I irrigate today?', language: 'en' });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.source, 'rule-based');
  assert.equal(res.body.data.fallbackReason, 'not-configured');
  assert.ok(res.body.data.response.length > 0);
});

test('assistant chat uses Gemini when configured and records the source', async () => {
  const { owner, plotId } = await setupPlot();
  const calls = mockGemini('हाँ, कल सुबह सिंचाई करें।');
  const res = await h
    .request()
    .post('/api/assistant/chat')
    .set(h.auth(owner.token))
    .send({ message: 'Should I irrigate?', language: 'hi', plotId });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.source, 'gemini');
  assert.equal(res.body.data.response, 'हाँ, कल सुबह सिंचाई करें।');
  assert.match(calls[0].contents, /Latest soil moisture: 36%/);
});

test("assistant chat refuses another farmer's plot", async () => {
  const { plotId } = await setupPlot();
  const intruder = await h.registerUser();
  const res = await h
    .request()
    .post('/api/assistant/chat')
    .set(h.auth(intruder.token))
    .send({ message: 'What is the moisture?', plotId });
  assert.equal(res.status, 403);
});
