/**
 * Live agriculture news from Google News RSS (real headlines, real publish times, links
 * to the original publishers). Several topic feeds are fetched in parallel, merged,
 * de-duplicated and cached for 30 minutes. If every feed fails, the caller gets the last
 * good result marked as stale, or an error: never made-up stories.
 */
const { XMLParser } = require('fast-xml-parser');

const TOPICS = [
  { category: 'Sugarcane', query: 'sugarcane India' },
  { category: 'Irrigation', query: 'irrigation farmers India' },
  { category: 'Weather', query: 'IMD monsoon rainfall forecast' },
  { category: 'Market', query: 'sugarcane FRP price sugar mills' }
];
const CACHE_MS = 30 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const MAX_ITEMS = 30;
const PROVIDER = 'Google News RSS';

const feedUrl = (query) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:7d`)}&hl=en-IN&gl=IN&ceid=IN:en`;

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', textNodeName: '#text' });

const textOf = (node) => (node && typeof node === 'object' ? node['#text'] : node) || '';

// Some feeds give the publisher as a bare URL ("https://hrtoday.in/"); show its domain.
const publisherName = (raw) => {
  const s = String(raw || '').trim();
  if (!/^https?:\/\//i.test(s)) return s;
  try {
    return new URL(s).hostname.replace(/^www\./, '');
  } catch {
    return s;
  }
};

/** Parses one RSS document into news items for a category. Exported for tests. */
const parseFeed = (xml, category) => {
  const doc = parser.parse(xml);
  const raw = doc && doc.rss && doc.rss.channel ? doc.rss.channel.item : [];
  const items = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return items
    .map((item) => {
      const rawSource = String(textOf(item.source)).trim();
      const source = publisherName(rawSource);
      let title = String(textOf(item.title)).trim();
      // Google News titles end with " - Publisher"; drop it since the source is shown separately.
      if (rawSource && title.endsWith(` - ${rawSource}`)) title = title.slice(0, -(rawSource.length + 3)).trim();
      const published = new Date(item.pubDate);
      return {
        id: String(textOf(item.guid) || item.link),
        title,
        url: String(item.link || ''),
        source: source || 'Unknown source',
        publishedAt: Number.isNaN(published.getTime()) ? null : published.toISOString(),
        category
      };
    })
    .filter((n) => n.title && /^https?:\/\//.test(n.url));
};

const defaultFetcher = async (url) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'CaneAdvisory/1.0 (news reader)', Accept: 'application/rss+xml, application/xml' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
};

let fetcher = defaultFetcher;
let cache = null; // { items, fetchedAt, errors }

// Tests inject a fake fetcher; pass null to restore the real one. The cache is reset
// unless keepCache is set (used to test serving stale results during an outage).
const setFetcher = (fn, { keepCache = false } = {}) => {
  fetcher = fn || defaultFetcher;
  if (!keepCache) cache = null;
};

const normalizeTitle = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const fetchAll = async () => {
  const results = await Promise.allSettled(TOPICS.map((t) => fetcher(feedUrl(t.query)).then((xml) => parseFeed(xml, t.category))));
  const errors = [];
  const seen = new Set();
  const items = [];
  results.forEach((r, i) => {
    if (r.status === 'rejected') {
      errors.push(`${TOPICS[i].category}: ${r.reason && r.reason.message ? r.reason.message : r.reason}`);
      return;
    }
    for (const item of r.value) {
      const key = normalizeTitle(item.title);
      if (seen.has(key)) continue;
      seen.add(key);
      items.push(item);
    }
  });
  items.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  return { items: items.slice(0, MAX_ITEMS), errors, allFailed: errors.length === TOPICS.length };
};

/**
 * Returns { items, fetchedAt, stale, provider, categories }.
 * Throws if no feed could be fetched and there is no earlier result to fall back on.
 */
const getNews = async ({ now = Date.now() } = {}) => {
  if (cache && now - cache.fetchedAt < CACHE_MS) return format(cache, false);

  const fresh = await fetchAll();
  if (fresh.allFailed || fresh.items.length === 0) {
    console.warn('[News] feed fetch failed:', fresh.errors.join('; ') || 'no items');
    if (cache) return format(cache, true);
    const err = new Error('Live news is unavailable right now. Please try again later.');
    err.statusCode = 503;
    throw err;
  }
  if (fresh.errors.length) console.warn('[News] some feeds failed:', fresh.errors.join('; '));
  cache = { items: fresh.items, fetchedAt: now };
  return format(cache, false);
};

const format = (c, stale) => ({
  items: c.items,
  fetchedAt: new Date(c.fetchedAt).toISOString(),
  stale,
  provider: PROVIDER,
  categories: TOPICS.map((t) => t.category)
});

module.exports = { getNews, parseFeed, setFetcher, TOPICS, CACHE_MS };
