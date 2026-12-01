const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const writer = require('../services/advisoryWriter');
const { calculateIrrigationRecommendation } = require('../services/irrigationEngine');

const plot = {
  _id: 'p1',
  plotName: 'Patil family north field',
  area: 2,
  cropStage: 'Grand Growth (100-270d)',
  soilType: 'Black Soil (Clay Loam)'
};
const dry = { temperature: 31, humidity: 60, rainProbability: 10, rainfall: 0 };
const rec = (moisture, weather = dry) =>
  calculateIrrigationRecommendation({ plot, currentMoisture: moisture, weather });

// A fake Gemini client that records the request and answers with `reply` (or throws / hangs).
const fakeClient = (behaviour, available) => {
  const calls = [];
  const factory = (apiKey) => ({
    apiKey,
    models: {
      generateContent: async (req) => {
        calls.push(req);
        return behaviour(req);
      },
      ...(available && {
        list: async () =>
          (async function* () {
            yield* available;
          })()
      })
    }
  });
  return { factory, calls };
};

const AVAILABLE = [
  { name: 'models/gemini-3.5-flash', supportedActions: ['generateContent'] },
  { name: 'models/gemini-3.5-flash-lite', supportedActions: ['generateContent'] },
  { name: 'models/gemini-2.5-flash', supportedActions: ['generateContent'] },
  { name: 'models/gemini-2.5-flash-lite', supportedActions: ['generateContent'] },
  { name: 'models/gemini-3.5-flash-image', supportedActions: ['generateContent'] },
  { name: 'models/gemini-3.5-flash-tts', supportedActions: ['generateContent'] },
  { name: 'models/text-embedding-005', supportedActions: ['embedContent'] }
];

beforeEach(() => {
  delete process.env.GEMINI_API_KEY;
  writer.setClientFactory(null);
});
afterEach(() => {
  delete process.env.GEMINI_API_KEY;
  writer.setClientFactory(null);
});

test('decisionOf maps every engine outcome to a template decision', () => {
  assert.equal(writer.decisionOf(rec(18)), 'irrigate_today');
  assert.equal(writer.decisionOf(rec(30)), 'irrigate_tomorrow');
  assert.equal(writer.decisionOf(rec(40)), 'maintenance');
  assert.equal(writer.decisionOf(rec(50)), 'not_needed');
  assert.equal(writer.decisionOf(rec(20, { ...dry, rainProbability: 80 })), 'postpone_rain');
});

test('without GEMINI_API_KEY the rule-based advisory is used and matches the engine numbers', async () => {
  const r = rec(18);
  const out = await writer.writeIrrigationAdvisory(r, plot, 'en');
  assert.equal(out.source, 'rule-based');
  assert.equal(out.fallbackReason, 'not-configured');
  assert.equal(out.language, 'en');
  assert.ok(out.text.includes(String(r.duration)), 'mentions the engine hours');
  assert.ok(out.text.includes(r.waterRequirement.toLocaleString('en-IN')), 'mentions the engine litres');
  assert.match(out.text, /^Irrigate today/);
});

test('rule-based advisories exist for all four languages and every decision', () => {
  const cases = [rec(18), rec(30), rec(40), rec(50), rec(20, { ...dry, rainProbability: 80 })];
  const scripts = { en: /[A-Za-z]/, hi: /[ऀ-ॿ]/, mr: /[ऀ-ॿ]/, kn: /[ಀ-೿]/ };
  for (const [lang, script] of Object.entries(scripts)) {
    for (const r of cases) {
      const text = writer.ruleBasedAdvisory(r, plot, lang);
      assert.match(text, script, `${lang} uses its script`);
      assert.doesNotMatch(text, /\{\w+\}/, `${lang} has no unfilled placeholders`);
    }
  }
});

test('an unknown language falls back to English', async () => {
  const out = await writer.writeIrrigationAdvisory(rec(30), plot, 'fr');
  assert.equal(out.language, 'en');
});

test('with a key, Gemini text is used and labelled as such', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  const r = rec(30);
  const { factory, calls } = fakeClient(() => ({
    text: `**उद्या सकाळी** ${r.duration} तास पाणी द्या. माती कोरडी होत आहे.`
  }));
  writer.setClientFactory(factory);

  const out = await writer.writeIrrigationAdvisory(r, plot, 'mr');
  assert.equal(out.source, 'gemini');
  assert.equal(out.fallbackReason, null);
  assert.equal(out.language, 'mr');
  assert.equal(out.text, `उद्या सकाळी ${r.duration} तास पाणी द्या. माती कोरडी होत आहे.`, 'markdown stripped');
  assert.equal(calls.length, 1);
  assert.match(calls[0].contents, /Language: Marathi/);
  assert.ok(calls[0].config.systemInstruction.includes('never change it'));
});

test('discovered models are text flash models, lite first, newest first', () => {
  assert.deepEqual(writer.pickDiscoveredModels(AVAILABLE), [
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash-lite',
    'gemini-3.5-flash',
    'gemini-2.5-flash'
  ]);
});

test('an overloaded main model (503) falls through to the configured fallback model', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  const r = rec(30);
  const { factory, calls } = fakeClient((req) => {
    if (req.model === 'gemini-3.5-flash-lite') throw Object.assign(new Error('503 UNAVAILABLE: model overloaded'), { status: 503 });
    return { text: `Irrigate tomorrow for ${r.duration} hours.` };
  });
  writer.setClientFactory(factory);
  const warn = console.warn;
  console.warn = () => {};
  try {
    const out = await writer.writeIrrigationAdvisory(r, plot, 'en');
    assert.equal(out.source, 'gemini');
    assert.equal(out.model, 'gemini-3.5-flash');
    assert.deepEqual(calls.map((c) => c.model), ['gemini-3.5-flash-lite', 'gemini-3.5-flash']);
  } finally {
    console.warn = warn;
  }
});

test('when the configured models fail, a model discovered for the key is used', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  const r = rec(30);
  const { factory, calls } = fakeClient((req) => {
    if (req.model.startsWith('gemini-3.5')) throw Object.assign(new Error('503 UNAVAILABLE: model overloaded'), { status: 503 });
    return { text: `Irrigate tomorrow for ${r.duration} hours.` };
  }, AVAILABLE);
  writer.setClientFactory(factory);
  const warn = console.warn;
  console.warn = () => {};
  try {
    const out = await writer.writeIrrigationAdvisory(r, plot, 'en');
    assert.equal(out.source, 'gemini');
    assert.equal(out.model, 'gemini-2.5-flash-lite');
    assert.deepEqual(calls.map((c) => c.model), ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite']);
  } finally {
    console.warn = warn;
  }
});

test('GEMINI_MODEL and GEMINI_FALLBACK_MODELS configure the model chain', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_MODEL = 'model-a';
  process.env.GEMINI_FALLBACK_MODELS = 'model-b, model-c';
  const { factory, calls } = fakeClient(() => {
    throw Object.assign(new Error('404 not found'), { status: 404 });
  });
  writer.setClientFactory(factory);
  const warn = console.warn;
  console.warn = () => {};
  try {
    const out = await writer.writeIrrigationAdvisory(rec(30), plot, 'en');
    assert.deepEqual(calls.map((c) => c.model), ['model-a', 'model-b', 'model-c']);
    assert.equal(out.source, 'rule-based');
    assert.equal(out.fallbackReason, 'api-error-404');
  } finally {
    console.warn = warn;
    delete process.env.GEMINI_MODEL;
    delete process.env.GEMINI_FALLBACK_MODELS;
  }
});

test('the Gemini prompt contains agronomic values but no plot, farm or user names', () => {
  const prompt = writer.buildAdvisoryPrompt(rec(30), plot, 'en');
  assert.match(prompt, /Soil moisture: 30%/);
  assert.match(prompt, /2 acres/);
  assert.doesNotMatch(prompt, /Patil/);
  const chatPrompt = writer.buildChatPrompt({
    message: 'Should I water?',
    language: 'hi',
    plot,
    latestMoisture: 30,
    weather: dry,
    user: { name: 'Asha Patil', email: 'asha@example.com' }
  });
  assert.doesNotMatch(chatPrompt, /Patil|asha@example\.com/);
  assert.match(chatPrompt, /Language: Hindi/);
});

test('Gemini text that drops the engine hours is rejected in favour of the rule-based advisory', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  writer.setClientFactory(fakeClient(() => ({ text: 'Water your field soon for a few hours.' })).factory);
  const out = await writer.writeIrrigationAdvisory(rec(30), plot, 'en');
  assert.equal(out.source, 'rule-based');
  assert.equal(out.fallbackReason, 'missing-engine-hours');
});

test('a Gemini error falls back to the rule-based advisory', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  writer.setClientFactory(fakeClient(() => {
    throw Object.assign(new Error('429 RESOURCE_EXHAUSTED'), { status: 429 });
  }).factory);
  const warn = console.warn;
  console.warn = () => {};
  try {
    const out = await writer.writeIrrigationAdvisory(rec(30), plot, 'kn');
    assert.equal(out.source, 'rule-based');
    assert.equal(out.fallbackReason, 'api-error-429');
    assert.match(out.text, /[ಀ-೿]/);
  } finally {
    console.warn = warn;
  }
});

test('an empty Gemini answer falls back to the rule-based advisory', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  writer.setClientFactory(fakeClient(() => ({ text: '   ' })).factory);
  const out = await writer.writeIrrigationAdvisory(rec(50), plot, 'en');
  assert.equal(out.source, 'rule-based');
  assert.equal(out.fallbackReason, 'empty-response');
});

test('a hanging Gemini call times out (GEMINI_TIMEOUT_MS) and falls back', { timeout: 15000 }, async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_TIMEOUT_MS = '300';
  writer.setClientFactory(fakeClient(() => new Promise(() => {})).factory);
  const warn = console.warn;
  console.warn = () => {};
  try {
    const started = Date.now();
    const out = await writer.writeIrrigationAdvisory(rec(30), plot, 'en');
    assert.equal(out.source, 'rule-based');
    assert.equal(out.fallbackReason, 'timeout');
    assert.ok(Date.now() - started < 2000, 'gives up at the configured timeout');
  } finally {
    console.warn = warn;
    delete process.env.GEMINI_TIMEOUT_MS;
  }
});

test('chat answers return null without a key so the caller can use the keyword assistant', async () => {
  const answer = await writer.writeChatAnswer({ message: 'When should I irrigate?', language: 'en', plot, latestMoisture: 30, weather: dry });
  assert.deepEqual(answer, { text: null, model: null, reason: 'not-configured' });
});

// ---- Live-site regressions: wrong script, native digits, chat contradicting the engine ----

test('scriptIssue accepts the right script and rejects others (Tamil is not Kannada)', () => {
  assert.equal(writer.scriptIssue('ನಾಳೆ ಬೆಳಿಗ್ಗೆ 2.9 ಗಂಟೆ ನೀರು ಕೊಡಿ.', 'kn'), null);
  // Exactly what the live site returned for a Kannada request:
  assert.equal(writer.scriptIssue('நாளை காலை 06:00 மணிக்கு நீர்ப்பாசனம் செய்யுங்கள்.', 'kn'), 'wrong-script');
  assert.equal(writer.scriptIssue('कल सुबह 2.9 घंटे सिंचाई करें।', 'hi'), null);
  assert.equal(writer.scriptIssue('Irrigate tomorrow for 2.9 hours.', 'hi'), 'wrong-script');
  assert.equal(writer.scriptIssue('कल सुबह सिंचाई करें।', 'en'), 'wrong-script');
  assert.equal(writer.scriptIssue('Irrigate tomorrow for 2.9 hours.', 'en'), null);
});

test('native digits are normalised before checking the engine hours', () => {
  assert.equal(writer.toAsciiDigits('२.९ तास'), '2.9 तास');
  assert.equal(writer.toAsciiDigits('೨.೯ ಗಂಟೆ'), '2.9 ಗಂಟೆ');
});

test('a Marathi advisory written with Devanagari digits is accepted', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  const r = rec(30);
  const native = String(r.duration).replace(/\d/g, (d) => String.fromCharCode(0x0966 + Number(d)));
  writer.setClientFactory(fakeClient(() => ({ text: `उद्या सकाळी सुमारे ${native} तास पाणी द्या. ओलावा कमी आहे.` })).factory);
  const out = await writer.writeIrrigationAdvisory(r, plot, 'mr');
  assert.equal(out.source, 'gemini');
});

test('a Kannada request answered in Tamil falls back to the Kannada template', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  const r = rec(30);
  writer.setClientFactory(fakeClient(() => ({ text: `நாளை காலை ${r.duration} மணி நேரம் நீர்ப்பாசனம் செய்யுங்கள்.` })).factory);
  const warn = console.warn;
  console.warn = () => {};
  try {
    const out = await writer.writeIrrigationAdvisory(r, plot, 'kn');
    assert.equal(out.source, 'rule-based');
    assert.equal(out.fallbackReason, 'wrong-script');
    assert.match(out.text, /[ಀ-೿]/);
  } finally {
    console.warn = warn;
  }
});

test('a wrong-script answer from the main model is retried on the next model', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  const r = rec(30);
  const { factory, calls } = fakeClient(
    (req) => ({ text: req.model === 'gemini-3.5-flash-lite' ? `நாளை ${r.duration} மணி` : `ನಾಳೆ ${r.duration} ಗಂಟೆ ನೀರು ಕೊಡಿ.` })
  );
  writer.setClientFactory(factory);
  const warn = console.warn;
  console.warn = () => {};
  try {
    const out = await writer.writeIrrigationAdvisory(r, plot, 'kn');
    assert.equal(out.source, 'gemini');
    assert.equal(out.model, 'gemini-3.5-flash');
    assert.equal(calls.length, 2);
  } finally {
    console.warn = warn;
  }
});

test('the chat prompt carries the engine decision so answers cannot contradict it', () => {
  const decision = rec(30);
  const prompt = writer.buildChatPrompt({ message: 'Should I irrigate today?', language: 'hi', plot, latestMoisture: 30, weather: dry, decision });
  assert.match(prompt, new RegExp(`Engine decision: .*irrigate tomorrow at 06:00 AM for ${decision.duration} hours`));
  assert.match(prompt, /Language: Hindi, in Devanagari script/);
});

test('chat answers in the wrong script are rejected', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  writer.setClientFactory(fakeClient(() => ({ text: 'Yes, irrigate tomorrow morning.' })).factory);
  const warn = console.warn;
  console.warn = () => {};
  try {
    const out = await writer.writeChatAnswer({ message: 'सिंचाई?', language: 'hi', plot, latestMoisture: 30, weather: dry });
    assert.equal(out.text, null);
    assert.equal(out.reason, 'wrong-script');
  } finally {
    console.warn = warn;
  }
});

test('timing words match the engine: maintenance irrigation is in two days, not tomorrow', () => {
  const maintenance = rec(40);
  assert.equal(maintenance.recommendedDelayDays, 2);
  assert.match(writer.ruleBasedAdvisory(maintenance, plot, 'en'), /in two days/);
  assert.doesNotMatch(writer.ruleBasedAdvisory(maintenance, plot, 'en'), /tomorrow/);
  assert.match(writer.ruleBasedAdvisory(maintenance, plot, 'hi'), /दो दिन बाद/);
  assert.match(writer.ruleBasedAdvisory(maintenance, plot, 'mr'), /दोन दिवसांनी/);
  assert.match(writer.ruleBasedAdvisory(maintenance, plot, 'kn'), /ಎರಡು ದಿನಗಳ ನಂತರ/);
  const chat = writer.buildChatPrompt({ message: 'When?', language: 'en', plot, latestMoisture: 40, weather: dry, decision: maintenance });
  assert.match(chat, /irrigate in 2 days at 06:30 AM/);
  const tomorrow = writer.buildChatPrompt({ message: 'When?', language: 'en', plot, latestMoisture: 30, weather: dry, decision: rec(30) });
  assert.match(tomorrow, /irrigate tomorrow at 06:00 AM/);
});
