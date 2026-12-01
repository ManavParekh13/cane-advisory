/**
 * Generative AI advisory layer.
 *
 * The irrigation engine decides the numbers (hours, litres, timing, urgency). This layer
 * only turns that decision into a short advisory in the farmer's language:
 *   - Gemini writes it when GEMINI_API_KEY is set and the call succeeds in time;
 *   - otherwise hand-written templates in all four languages are used (source "rule-based").
 * Gemini never changes the decision, and only agronomic numbers are sent to it
 * (no names, emails or plot names).
 */
const { GoogleGenAI } = require('@google/genai');

const LANGUAGES = { en: 'English', hi: 'Hindi', mr: 'Marathi', kn: 'Kannada' };
// Flash-Lite: fast for two-sentence answers, and on the free tier far less often overloaded
// than Flash (live: Flash returned 503s and timeouts, Flash-Lite answered in ~1-2 s).
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
// Optional extra models (comma-separated) tried in order when the main model fails. If they
// also fail, models the key can actually use are discovered with models.list() (below).
const DEFAULT_FALLBACK_MODELS = 'gemini-3.5-flash';
const DEFAULT_TIMEOUT_MS = 15000; // total budget across all models
const timeoutMs = () => Number(process.env.GEMINI_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
const modelChain = () => [
  process.env.GEMINI_MODEL || DEFAULT_MODEL,
  ...String(process.env.GEMINI_FALLBACK_MODELS ?? DEFAULT_FALLBACK_MODELS)
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean)
].filter((m, i, all) => all.indexOf(m) === i);

let clientFactory = (apiKey) => new GoogleGenAI({ apiKey });
let cachedClient = null;
let cachedKey = null;

// Tests inject a fake client factory; pass null to restore the real one.
const setClientFactory = (factory) => {
  clientFactory = factory || ((apiKey) => new GoogleGenAI({ apiKey }));
  cachedClient = null;
  cachedKey = null;
  discovery = { at: 0, models: [] };
};

const getClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = clientFactory(apiKey);
    cachedKey = apiKey;
  }
  return cachedClient;
};

const isGeminiConfigured = () => Boolean(process.env.GEMINI_API_KEY);
const normalizeLanguage = (lang) => (LANGUAGES[lang] ? lang : 'en');

const cleanText = (text) =>
  String(text || '')
    .replace(/[*#_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Short, non-sensitive reason code for a failed Gemini call (never includes the key). */
const reasonFor = (err) => {
  if (err && err.isTimeout) return 'timeout';
  const status = err && (err.status || err.code);
  return Number.isInteger(status) ? `api-error-${status}` : 'api-error';
};

/** One Gemini call with its own timeout. Resolves to text ('' if empty); rejects on error. */
const callModel = async (client, model, { prompt, systemInstruction, maxOutputTokens }, ms) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const response = await Promise.race([
      client.models.generateContent({
        model,
        contents: prompt,
        config: { systemInstruction, maxOutputTokens, temperature: 0.4, abortSignal: controller.signal }
      }),
      new Promise((_, reject) =>
        controller.signal.addEventListener('abort', () =>
          reject(Object.assign(new Error(`${model} timed out after ${ms} ms`), { isTimeout: true }))
        )
      )
    ]);
    return cleanText(response && response.text);
  } finally {
    clearTimeout(timer);
  }
};

// ---- Model discovery -------------------------------------------------------------------
// Model names change and some are overloaded on the free tier, so as a last resort we ask
// the API which models this key can use, and pick text "flash" models (lite first: faster
// and less often overloaded). Cached per server instance for an hour.
const DISCOVERY_TTL_MS = 60 * 60 * 1000;
const MAX_DISCOVERED = 2;
let discovery = { at: 0, models: [] };

const EXCLUDE = /(image|tts|audio|live|embed|vision|robotics|computer|native|exp)/i;

/** Picks usable text models from a models.list() result. Exported for tests. */
const pickDiscoveredModels = (models) =>
  models
    .filter((m) => m && m.name)
    .filter((m) => !m.supportedActions || m.supportedActions.includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((name) => /flash/i.test(name) && !EXCLUDE.test(name))
    .sort((a, b) => {
      const score = (n) => (/lite/i.test(n) ? 2 : 0) + (/preview/i.test(n) ? -1 : 0);
      const version = (n) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
      return score(b) - score(a) || version(b) - version(a) || a.localeCompare(b);
    });

const discoverModels = async (client, ms) => {
  if (Date.now() - discovery.at < DISCOVERY_TTL_MS) return discovery.models;
  const found = [];
  try {
    await Promise.race([
      (async () => {
        const pager = await client.models.list();
        for await (const m of pager) {
          found.push(m);
          if (found.length >= 300) break;
        }
      })(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('model discovery timed out')), ms).unref?.())
    ]);
  } catch (err) {
    console.warn('[Gemini] model discovery failed:', String(err.message).slice(0, 200));
  }
  discovery = { at: Date.now(), models: pickDiscoveredModels(found) };
  return discovery.models;
};

const resetDiscovery = () => {
  discovery = { at: 0, models: [] };
};

/**
 * Asks Gemini, trying the main model, then any configured fallback models, then models
 * discovered for this key, within one total time budget (each attempt gets at most half
 * of what is left, except the last).
 * Returns { text, model, reason }: on success text is set and model says which one answered;
 * on failure text is null and reason is the last failure
 * ('not-configured' | 'timeout' | 'api-error-<status>' | 'api-error' | 'empty-response').
 */
const generateDetailed = async ({ prompt, systemInstruction, maxOutputTokens = 1024, validate = () => null }) => {
  const client = getClient();
  if (!client) return { text: null, model: null, reason: 'not-configured' };
  const models = modelChain();
  const deadline = Date.now() + timeoutMs();
  let reason = 'api-error';
  let discovered = false;
  for (let i = 0; i < models.length; i++) {
    let remaining = deadline - Date.now();
    // Always try the main model; only skip later ones when too little time is left.
    if (i > 0 && remaining < 500) break;
    const isLast = i === models.length - 1;
    const budget = isLast && discovered ? remaining : Math.floor(remaining / 2);
    try {
      const text = await callModel(client, models[i], { prompt, systemInstruction, maxOutputTokens }, budget);
      if (text) {
        const issue = validate(text);
        if (!issue) return { text, model: models[i], reason: null };
        reason = issue;
      } else {
        reason = 'empty-response';
      }
    } catch (err) {
      reason = reasonFor(err);
    }
    console.warn(`[Gemini] ${models[i]} failed (${reason})`);
    // After the configured models, add up to two discovered ones (once).
    if (isLast && !discovered) {
      discovered = true;
      remaining = deadline - Date.now();
      if (remaining >= 1000) {
        const extra = (await discoverModels(client, Math.min(3000, remaining / 3)))
          .filter((m) => !models.includes(m))
          .slice(0, MAX_DISCOVERED);
        models.push(...extra);
      }
    }
  }
  console.warn('[Gemini] all models failed; using rule-based text');
  return { text: null, model: null, reason };
};

// ---------------------------------------------------------------------------
// Irrigation advisory
// ---------------------------------------------------------------------------

/** Maps an engine result to one of five decisions the templates (and the prompt) use. */
const decisionOf = (rec) => {
  if (rec.urgency === 'Not Required') return /postpone/i.test(rec.actionTitle || '') ? 'postpone_rain' : 'not_needed';
  if (rec.urgency === 'Immediate') return 'irrigate_today';
  if (rec.urgency === 'High') return 'irrigate_tomorrow';
  return 'maintenance';
};

const STAGE_NAMES = {
  en: { Germination: 'germination', Tillering: 'tillering', 'Grand Growth': 'grand growth', Maturation: 'maturation' },
  hi: { Germination: 'अंकुरण', Tillering: 'कल्ले निकलने', 'Grand Growth': 'तीव्र वृद्धि', Maturation: 'परिपक्वता' },
  mr: { Germination: 'उगवण', Tillering: 'फुटवे', 'Grand Growth': 'जोमदार वाढ', Maturation: 'पक्वता' },
  kn: { Germination: 'ಮೊಳಕೆ', Tillering: 'ಕವಲೊಡೆಯುವ', 'Grand Growth': 'ತೀವ್ರ ಬೆಳವಣಿಗೆ', Maturation: 'ಪಕ್ವತೆ' }
};

const stageKey = (cropStage) => String(cropStage || 'Grand Growth').split(' (')[0];

// Templates adapted from the Cane Advisory (DIM Lab) fallback texts, but driven by the
// engine's decision so the words always match the numbers shown next to them.
const TEMPLATES = {
  en: {
    irrigate_today: 'Irrigate today for about {hours} hours ({litres} litres), early morning or evening. Soil moisture is critically low at {moisture}% for the {stage} stage, and little rain is expected ({rain}%).',
    irrigate_tomorrow: 'Irrigate tomorrow at {time} for about {hours} hours ({litres} litres). Soil moisture is {moisture}%, below the comfortable range for the {stage} stage.',
    maintenance: 'A light irrigation of about {hours} hours ({litres} litres) in two days, at {time}, will keep the crop comfortable. Soil moisture is {moisture}%, which is adequate for the {stage} stage.',
    postpone_rain: 'Hold off on irrigation: rain is likely ({rain}%) and soil moisture ({moisture}%) can carry the crop until then. Pumping now would waste water and power and could waterlog the roots.',
    not_needed: 'No irrigation is needed right now. Soil moisture is {moisture}%, which is enough for the {stage} stage; check the sensors again in about two days.'
  },
  hi: {
    irrigate_today: 'आज सुबह या शाम लगभग {hours} घंटे ({litres} लीटर) सिंचाई करें। {stage} चरण के लिए मिट्टी की नमी बहुत कम ({moisture}%) है और बारिश की संभावना कम ({rain}%) है।',
    irrigate_tomorrow: 'कल {time} बजे लगभग {hours} घंटे ({litres} लीटर) सिंचाई करें। मिट्टी की नमी {moisture}% है, जो {stage} चरण के लिए कम है।',
    maintenance: 'दो दिन बाद {time} बजे लगभग {hours} घंटे ({litres} लीटर) की हल्की सिंचाई करें। मिट्टी की नमी {moisture}% है, जो {stage} चरण के लिए पर्याप्त है।',
    postpone_rain: 'अभी सिंचाई न करें: बारिश की संभावना {rain}% है और मिट्टी की नमी ({moisture}%) तब तक फसल के लिए पर्याप्त है। अभी पानी देने से पानी और बिजली बर्बाद होगी और जड़ों में पानी भर सकता है।',
    not_needed: 'अभी सिंचाई की जरूरत नहीं है। मिट्टी की नमी {moisture}% है, जो {stage} चरण के लिए पर्याप्त है; लगभग दो दिन बाद सेंसर फिर देखें।'
  },
  mr: {
    irrigate_today: 'आज सकाळी किंवा संध्याकाळी सुमारे {hours} तास ({litres} लिटर) पाणी द्या. {stage} टप्प्यासाठी मातीतील ओलावा खूप कमी ({moisture}%) आहे आणि पावसाची शक्यता कमी ({rain}%) आहे.',
    irrigate_tomorrow: 'उद्या {time} वाजता सुमारे {hours} तास ({litres} लिटर) पाणी द्या. मातीतील ओलावा {moisture}% आहे, जो {stage} टप्प्यासाठी कमी आहे.',
    maintenance: 'दोन दिवसांनी {time} वाजता सुमारे {hours} तास ({litres} लिटर) हलके पाणी द्या. मातीतील ओलावा {moisture}% आहे, जो {stage} टप्प्यासाठी पुरेसा आहे.',
    postpone_rain: 'सध्या पाणी देऊ नका: पावसाची शक्यता {rain}% आहे आणि मातीतील ओलावा ({moisture}%) तोपर्यंत पुरेसा आहे. आत्ता पाणी दिल्यास पाणी व वीज वाया जाईल आणि मुळांभोवती पाणी साचू शकते.',
    not_needed: 'सध्या पाणी देण्याची गरज नाही. मातीतील ओलावा {moisture}% आहे, जो {stage} टप्प्यासाठी पुरेसा आहे; सुमारे दोन दिवसांनी सेन्सर पुन्हा तपासा.'
  },
  kn: {
    irrigate_today: 'ಇಂದು ಬೆಳಿಗ್ಗೆ ಅಥವಾ ಸಂಜೆ ಸುಮಾರು {hours} ಗಂಟೆ ({litres} ಲೀಟರ್) ನೀರು ಕೊಡಿ. {stage} ಹಂತಕ್ಕೆ ಮಣ್ಣಿನ ತೇವಾಂಶ ತುಂಬಾ ಕಡಿಮೆ ({moisture}%) ಇದೆ ಮತ್ತು ಮಳೆಯ ಸಾಧ್ಯತೆ ಕಡಿಮೆ ({rain}%).',
    irrigate_tomorrow: 'ನಾಳೆ {time} ಕ್ಕೆ ಸುಮಾರು {hours} ಗಂಟೆ ({litres} ಲೀಟರ್) ನೀರು ಕೊಡಿ. ಮಣ್ಣಿನ ತೇವಾಂಶ {moisture}% ಇದೆ, ಇದು {stage} ಹಂತಕ್ಕೆ ಕಡಿಮೆ.',
    maintenance: 'ಎರಡು ದಿನಗಳ ನಂತರ {time} ಕ್ಕೆ ಸುಮಾರು {hours} ಗಂಟೆ ({litres} ಲೀಟರ್) ಲಘು ನೀರಾವರಿ ಮಾಡಿ. ಮಣ್ಣಿನ ತೇವಾಂಶ {moisture}% ಇದೆ, ಇದು {stage} ಹಂತಕ್ಕೆ ಸಾಕು.',
    postpone_rain: 'ಈಗ ನೀರು ಕೊಡಬೇಡಿ: ಮಳೆಯ ಸಾಧ್ಯತೆ {rain}% ಇದೆ ಮತ್ತು ಮಣ್ಣಿನ ತೇವಾಂಶ ({moisture}%) ಅಲ್ಲಿಯವರೆಗೆ ಸಾಕು. ಈಗ ನೀರು ಕೊಟ್ಟರೆ ನೀರು ಮತ್ತು ವಿದ್ಯುತ್ ವ್ಯರ್ಥವಾಗುತ್ತದೆ ಮತ್ತು ಬೇರುಗಳ ಬಳಿ ನೀರು ನಿಲ್ಲಬಹುದು.',
    not_needed: 'ಸದ್ಯಕ್ಕೆ ನೀರಿನ ಅಗತ್ಯವಿಲ್ಲ. ಮಣ್ಣಿನ ತೇವಾಂಶ {moisture}% ಇದೆ, ಇದು {stage} ಹಂತಕ್ಕೆ ಸಾಕು; ಸುಮಾರು ಎರಡು ದಿನಗಳ ನಂತರ ಸೆನ್ಸರ್ ಮತ್ತೆ ನೋಡಿ.'
  }
};

const templateValues = (rec, plot, lang) => {
  const stage = stageKey(plot && plot.cropStage);
  return {
    hours: rec.duration,
    litres: Number(rec.waterRequirement || 0).toLocaleString('en-IN'),
    moisture: rec.soilMoisture,
    rain: rec.rainProbability ?? 0,
    time: String(rec.recommendedTime || '06:00 AM').split(' or ')[0],
    stage: (STAGE_NAMES[lang] && STAGE_NAMES[lang][stage]) || stage
  };
};

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));

const ruleBasedAdvisory = (rec, plot, language = 'en') => {
  const lang = normalizeLanguage(language);
  return fill(TEMPLATES[lang][decisionOf(rec)], templateValues(rec, plot, lang));
};

// ---- Output checks -----------------------------------------------------------------------
// Gemini sometimes answers in the wrong Indian script (e.g. Tamil for Kannada) or writes
// numbers in native digits. Answers are checked before use; a failed check counts as a
// failure of that model, so the next model (and finally the templates) is used instead.
const LANGUAGE_PROMPT = {
  en: 'English',
  hi: 'Hindi, in Devanagari script (हिंदी)',
  mr: 'Marathi, in Devanagari script (मराठी)',
  kn: 'Kannada, in Kannada script (ಕನ್ನಡ)'
};
const SCRIPT = { hi: /[ऀ-ॿ]/g, mr: /[ऀ-ॿ]/g, kn: /[ಀ-೿]/g };
const ANY_INDIC = /[ऀ-෿]/; // Devanagari … Sinhala

/** Returns 'wrong-script' if text is not written in the language's script, else null. */
const scriptIssue = (text, lang) => {
  if (!SCRIPT[lang]) return ANY_INDIC.test(text) ? 'wrong-script' : null;
  if (!new RegExp(SCRIPT[lang].source).test(text)) return 'wrong-script';
  return ANY_INDIC.test(text.replace(SCRIPT[lang], '')) ? 'wrong-script' : null;
};

/** Converts Devanagari and Kannada digits to 0-9 so figures can be compared. */
const toAsciiDigits = (text) =>
  String(text).replace(/[०-९೦-೯]/g, (d) => {
    const code = d.charCodeAt(0);
    return String(code - (code >= 0x0ce6 ? 0x0ce6 : 0x0966));
  });

const ADVISORY_SYSTEM = [
  'You write irrigation advisories for sugarcane farmers in India.',
  'An agronomic engine has already made the decision; never change it, never add new numbers, never contradict it.',
  'Write exactly two short sentences in plain language a farmer understands, in the requested language and script only.',
  'Use the exact figures given for hours and litres, written with the digits 0-9. No markdown, no bullet points, no greeting, no preamble.'
].join(' ');

/** Builds the Gemini prompt. Only agronomic values go in: no user, farm or plot names. */
const buildAdvisoryPrompt = (rec, plot, language) => {
  const lang = normalizeLanguage(language);
  const v = templateValues(rec, plot, 'en');
  return [
    `Language: ${LANGUAGE_PROMPT[lang]}`,
    `Decision: ${decisionOf(rec).replace(/_/g, ' ')} (${rec.actionTitle})`,
    `Irrigation: ${rec.duration} hours, ${v.litres} litres, at ${v.time}`,
    `Crop: sugarcane, ${v.stage} stage, ${plot && plot.area ? plot.area : '?'} acres, ${plot && plot.soilType ? plot.soilType : 'unknown'} soil`,
    `Soil moisture: ${rec.soilMoisture}%  Rain probability: ${v.rain}%`,
    `Engine reasoning: ${(rec.factors || []).join('; ')}`
  ].join('\n');
};

/**
 * Returns { text, source: 'gemini' | 'rule-based', language, model, fallbackReason }.
 * Gemini text is only used if it is in the requested script and states the engine's
 * irrigation hours, so a reworded advisory can never silently contradict the engine.
 * fallbackReason is null for Gemini text.
 */
const writeIrrigationAdvisory = async (rec, plot, language = 'en') => {
  const lang = normalizeLanguage(language);
  const validate = (text) =>
    scriptIssue(text, lang) ||
    (rec.duration > 0 && !toAsciiDigits(text).includes(String(rec.duration)) ? 'missing-engine-hours' : null);
  const { text, reason, model } = await generateDetailed({
    prompt: buildAdvisoryPrompt(rec, plot, lang),
    systemInstruction: ADVISORY_SYSTEM,
    validate
  });
  if (text) return { text, source: 'gemini', language: lang, model, fallbackReason: null };
  return { text: ruleBasedAdvisory(rec, plot, lang), source: 'rule-based', language: lang, model: null, fallbackReason: reason };
};

// ---------------------------------------------------------------------------
// Assistant chat
// ---------------------------------------------------------------------------

const CHAT_SYSTEM = [
  'You are Cane Advisory, an assistant for sugarcane irrigation and crop care in India.',
  'Answer in the requested language and its native script, in at most three short sentences, in plain words.',
  'Ground every answer in the field data provided; if the data does not answer the question, say so.',
  'For questions about when or how much to irrigate, follow the engine decision exactly (day, time, hours, litres) and never contradict it.',
  'Only help with sugarcane farming, irrigation, weather and crop care; politely decline anything else.',
  'Never invent sensor readings, prices, subsidies or news. Write numbers with the digits 0-9. No markdown.'
].join(' ');

const describeDecision = (d) =>
  d.urgency === 'Not Required'
    ? `${d.actionTitle}: no irrigation now`
    : `${d.actionTitle}: irrigate ${d.recommendedDelayDays === 0 ? 'today' : d.recommendedDelayDays === 1 ? 'tomorrow' : `in ${d.recommendedDelayDays} days`} at ${String(d.recommendedTime || '06:00 AM').split(' or ')[0]} for ${d.duration} hours (${Number(d.waterRequirement || 0).toLocaleString('en-IN')} litres)`;

const buildChatPrompt = ({ message, language, plot, latestMoisture, weather, decision }) => {
  const lang = normalizeLanguage(language);
  return [
    `Language: ${LANGUAGE_PROMPT[lang]}`,
    'Field data:',
    `- Crop stage: ${plot ? stageKey(plot.cropStage) : 'unknown'}; area: ${plot && plot.area ? plot.area + ' acres' : 'unknown'}; soil: ${plot && plot.soilType ? plot.soilType : 'unknown'}`,
    `- Latest soil moisture: ${latestMoisture ?? 'unknown'}%`,
    `- Weather: ${weather ? `${weather.temperature}°C, humidity ${weather.humidity}%, rain probability ${weather.rainProbability}%` : 'unknown'}`,
    `- Engine decision: ${decision ? describeDecision(decision) : 'not available'}`,
    `Farmer's question: ${String(message).slice(0, 1000)}`
  ].join('\n');
};

/**
 * Returns { text, model, reason }: Gemini's answer, or text null (with the reason) so the caller
 * can use its rule-based assistant. Answers in the wrong script are rejected.
 */
const writeChatAnswer = async (ctx) => {
  const lang = normalizeLanguage(ctx.language);
  return generateDetailed({
    prompt: buildChatPrompt(ctx),
    systemInstruction: CHAT_SYSTEM,
    maxOutputTokens: 1024,
    validate: (text) => scriptIssue(text, lang)
  });
};

module.exports = {
  LANGUAGES,
  pickDiscoveredModels,
  resetDiscovery,
  isGeminiConfigured,
  setClientFactory,
  decisionOf,
  ruleBasedAdvisory,
  buildAdvisoryPrompt,
  writeIrrigationAdvisory,
  buildChatPrompt,
  writeChatAnswer,
  scriptIssue,
  toAsciiDigits
};
