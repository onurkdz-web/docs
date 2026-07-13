import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';
import { QuoteEngine } from '../src/engine.js';

let server;
let base;

before(async () => {
  const engine = new QuoteEngine({ seed: 123 });
  server = createServer({ engine });
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  base = `http://127.0.0.1:${port}`;
});

after(() => {
  server.close();
});

async function get(path) {
  const res = await fetch(base + path);
  const body = res.headers.get('content-type')?.includes('json')
    ? await res.json()
    : await res.text();
  return { status: res.status, body };
}

test('GET /health returns ok', async () => {
  const { status, body } = await get('/health');
  assert.equal(status, 200);
  assert.deepEqual(body, { ok: true });
});

test('GET /api/quote returns a quote', async () => {
  const { status, body } = await get('/api/quote');
  assert.equal(status, 200);
  assert.ok(typeof body.text === 'string' && body.text.length > 0);
  assert.ok(typeof body.author === 'string');
});

test('GET /api/quote honors category filter', async () => {
  const { status, body } = await get('/api/quote?category=motivation');
  assert.equal(status, 200);
  assert.equal(body.category, 'motivation');
});

test('GET /api/quote returns 404 for impossible filter', async () => {
  const { status, body } = await get('/api/quote?category=does-not-exist');
  assert.equal(status, 404);
  assert.ok(body.error);
});

test('GET /api/quotes returns a bounded batch', async () => {
  const { status, body } = await get('/api/quotes?count=3');
  assert.equal(status, 200);
  assert.equal(body.count, 3);
  assert.equal(body.quotes.length, 3);
  assert.equal(new Set(body.quotes.map((q) => q.id)).size, 3);
});

test('GET /api/quotes clamps count to a safe range', async () => {
  const { body } = await get('/api/quotes?count=9999');
  assert.ok(body.count <= 50);
});

test('GET /api/search finds matches', async () => {
  const { status, body } = await get('/api/search?q=Einstein');
  assert.equal(status, 200);
  assert.ok(body.count >= 1);
  assert.ok(body.results.every((q) => /einstein/i.test(q.author) || /einstein/i.test(q.text)));
});

test('GET /api/meta returns metadata arrays', async () => {
  const { status, body } = await get('/api/meta');
  assert.equal(status, 200);
  assert.ok(Array.isArray(body.categories) && body.categories.length > 0);
  assert.ok(Array.isArray(body.authors));
  assert.ok(Array.isArray(body.tags));
});

test('GET /api/stats returns totals', async () => {
  const { status, body } = await get('/api/stats');
  assert.equal(status, 200);
  assert.ok(body.total >= 20);
  assert.equal(typeof body.categories, 'object');
});

test('GET / serves the web UI', async () => {
  const { status, body } = await get('/');
  assert.equal(status, 200);
  assert.ok(body.includes('<title>Quote Generator Engine</title>'));
});

test('unknown path returns 404', async () => {
  const { status } = await get('/nope.txt');
  assert.equal(status, 404);
});

test('path traversal is rejected', async () => {
  const { status } = await get('/../package.json');
  assert.ok(status === 403 || status === 404);
});

test('non-GET method is rejected', async () => {
  const res = await fetch(base + '/api/quote', { method: 'POST' });
  assert.equal(res.status, 405);
});
