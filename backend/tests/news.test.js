// News service and endpoint tests. No network: feeds come from a fixture via an injected fetcher.
const { test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const news = require('../services/newsService');

const fixture = fs.readFileSync(path.join(__dirname, 'fixtures', 'googleNews.xml'), 'utf8');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';
const app = require('../server');

const quiet = () => {
  const warn = console.warn;
  console.warn = () => {};
  return () => (console.warn = warn);
};

beforeEach(() => news.setFetcher(null));
after(() => news.setFetcher(null));

test('parseFeed extracts title, publisher, link, date and category', () => {
  const items = news.parseFeed(fixture, 'Sugarcane');
  assert.equal(items.length, 2, 'the item with a non-http link is dropped');
  assert.deepEqual(items[0], {
    id: 'AAA',
    title: 'Sugarcane FRP raised for 2026-27 season',
    url: 'https://news.google.com/rss/articles/AAA?oc=5',
    source: 'The Hindu BusinessLine',
    publishedAt: '2026-11-30T10:00:00.000Z',
    category: 'Sugarcane'
  });
});

test('a publisher given as a bare URL is shown as its domain', () => {
  const xml = `<rss><channel><item><title>Big story - https://www.hrtoday.in/</title>
    <link>https://news.google.com/rss/articles/X</link><guid>X</guid>
    <pubDate>Tue, 01 Dec 2026 08:30:00 GMT</pubDate><source url="https://hrtoday.in">https://www.hrtoday.in/</source></item></channel></rss>`;
  const [item] = news.parseFeed(xml, 'Irrigation');
  assert.equal(item.source, 'hrtoday.in');
  assert.equal(item.title, 'Big story');
});

test('parseFeed copes with an empty feed', () => {
  assert.deepEqual(news.parseFeed('<rss><channel><title>x</title></channel></rss>', 'Weather'), []);
});

test('getNews queries every topic, de-duplicates and sorts newest first', async () => {
  const urls = [];
  news.setFetcher(async (url) => {
    urls.push(url);
    return fixture;
  });
  const out = await news.getNews();
  assert.equal(urls.length, news.TOPICS.length);
  assert.ok(urls.every((u) => u.startsWith('https://news.google.com/rss/search?q=')));
  assert.equal(out.items.length, 2, 'same stories from several feeds appear once');
  assert.equal(out.items[0].title, 'Drip irrigation subsidy extended in Maharashtra');
  assert.equal(out.provider, 'Google News RSS');
  assert.equal(out.stale, false);
});

test('results are cached for 30 minutes', async () => {
  let calls = 0;
  news.setFetcher(async () => {
    calls++;
    return fixture;
  });
  const t0 = Date.now();
  await news.getNews({ now: t0 });
  await news.getNews({ now: t0 + news.CACHE_MS - 1000 });
  assert.equal(calls, news.TOPICS.length, 'second call served from cache');
  await news.getNews({ now: t0 + news.CACHE_MS + 1000 });
  assert.equal(calls, news.TOPICS.length * 2, 'refetched after expiry');
});

test('a partial outage still returns the feeds that worked', async () => {
  const restore = quiet();
  let n = 0;
  news.setFetcher(async () => {
    n++;
    if (n === 1) throw new Error('HTTP 503');
    return fixture;
  });
  const out = await news.getNews();
  restore();
  assert.equal(out.items.length, 2);
});

test('when every feed fails after a good fetch, the last result is served marked stale', async () => {
  const restore = quiet();
  news.setFetcher(async () => fixture);
  const t0 = Date.now();
  const good = await news.getNews({ now: t0 });

  news.setFetcher(async () => {
    throw new Error('offline');
  }, { keepCache: true });
  const out = await news.getNews({ now: t0 + news.CACHE_MS + 1000 });
  restore();
  assert.equal(out.stale, true);
  assert.deepEqual(out.items, good.items, 'the last real headlines, not invented ones');
  assert.equal(out.fetchedAt, good.fetchedAt, 'shows when they were really fetched');
});

test('when every feed fails and nothing is cached, getNews throws a 503 instead of inventing news', async () => {
  const restore = quiet();
  news.setFetcher(async () => {
    throw new Error('offline');
  });
  await assert.rejects(() => news.getNews(), (err) => err.statusCode === 503);
  restore();
});

test('GET /api/news is public and CDN-cacheable', async () => {
  news.setFetcher(async () => fixture);
  const res = await request(app).get('/api/news');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.items.length, 2);
  assert.match(res.headers['cache-control'], /s-maxage=1800/);
});

test('GET /api/news returns 503 with a message when news is unavailable', async () => {
  const restore = quiet();
  news.setFetcher(async () => {
    throw new Error('offline');
  });
  const res = await request(app).get('/api/news');
  restore();
  assert.equal(res.status, 503);
  assert.equal(res.body.success, false);
  assert.equal(res.headers['cache-control'], 'no-store');
});
