const test = require('node:test');
const assert = require('node:assert/strict');
const { getAssistantResponse } = require('../services/assistantService');

const plot = { plotName: 'North Field', cropStage: 'Grand Growth', area: 2 };

test('tells the farmer to irrigate when moisture is critically low', async () => {
  const reply = await getAssistantResponse({ message: 'Should I irrigate today?', plot, latestMoisture: 20, weather: { rainProbability: 10, temperature: 30 } });
  assert.match(reply, /irrigate today/i);
  assert.match(reply, /20%/);
});

test('advises against irrigating when rain is likely', async () => {
  const reply = await getAssistantResponse({ message: 'Should I irrigate today?', plot, latestMoisture: 45, weather: { rainProbability: 80, temperature: 30 } });
  assert.match(reply, /not recommended/i);
});

test('answers in every supported language, and the answers differ from English', async () => {
  const args = { message: 'Should I irrigate today?', plot, latestMoisture: 20, weather: { rainProbability: 10, temperature: 30 } };
  const en = await getAssistantResponse({ ...args, language: 'en' });
  for (const language of ['hi', 'mr', 'kn']) {
    const reply = await getAssistantResponse({ ...args, language });
    assert.equal(typeof reply, 'string');
    assert.ok(reply.length > 0);
    assert.notEqual(reply, en, `${language} reply should not be the English text`);
  }
});

test('water amount answer reflects plot area', async () => {
  const small = await getAssistantResponse({ message: 'how much water', plot: { ...plot, area: 1 }, latestMoisture: 30 });
  const large = await getAssistantResponse({ message: 'how much water', plot: { ...plot, area: 4 }, latestMoisture: 30 });
  assert.notEqual(small, large);
});

test('unrecognised questions get a general answer instead of an error', async () => {
  const reply = await getAssistantResponse({ message: 'hello there', plot, latestMoisture: 30 });
  assert.equal(typeof reply, 'string');
  assert.ok(reply.length > 0);
});
