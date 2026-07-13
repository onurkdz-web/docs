import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { QuoteEngine } from './engine.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(__dirname, '..', 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

/**
 * Build an http.Server exposing the quote engine over a small JSON API and
 * serving the static UI from ../public.
 *
 * API:
 *   GET /api/quote        -> one quote (query: author, category, tags, allowRepeat)
 *   GET /api/quotes       -> many quotes (query: count + filters)
 *   GET /api/search?q=    -> full-text search
 *   GET /api/meta         -> categories, authors, tags
 *   GET /api/stats        -> aggregate counts
 *   GET /health           -> { ok: true }
 *
 * @param {object} [options]
 * @param {QuoteEngine} [options.engine]
 * @returns {import('node:http').Server}
 */
export function createServer(options = {}) {
  const engine = options.engine ?? new QuoteEngine();

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
      const { pathname, searchParams } = url;

      if (req.method !== 'GET') {
        return sendJson(res, 405, { error: 'Method not allowed' });
      }

      if (pathname === '/health') {
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/quote') {
        const quote = engine.generate(readFilter(searchParams));
        if (!quote) return sendJson(res, 404, { error: 'No quote matches the given filters' });
        return sendJson(res, 200, quote);
      }

      if (pathname === '/api/quotes') {
        const count = clampInt(searchParams.get('count'), 1, 50, 5);
        const quotes = engine.generateMany(count, readFilter(searchParams));
        return sendJson(res, 200, { count: quotes.length, quotes });
      }

      if (pathname === '/api/search') {
        const results = engine.search(searchParams.get('q') ?? '');
        return sendJson(res, 200, { count: results.length, results });
      }

      if (pathname === '/api/meta') {
        return sendJson(res, 200, {
          categories: engine.categories(),
          authors: engine.authors(),
          tags: engine.tags(),
        });
      }

      if (pathname === '/api/stats') {
        return sendJson(res, 200, engine.stats());
      }

      // Static files (UI).
      return await serveStatic(pathname, res);
    } catch (err) {
      sendJson(res, 500, { error: 'Internal server error', detail: String(err?.message ?? err) });
    }
  });
}

function readFilter(searchParams) {
  const filter = {};
  const author = searchParams.get('author');
  const category = searchParams.get('category');
  const tags = searchParams.get('tags');
  if (author) filter.author = author;
  if (category) filter.category = category;
  if (tags) filter.tags = tags.split(',').map((t) => t.trim()).filter(Boolean);
  if (searchParams.get('allowRepeat') === 'true') filter.allowRepeat = true;
  return filter;
}

function clampInt(raw, min, max, fallback) {
  const n = Number.parseInt(raw ?? '', 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

async function serveStatic(pathname, res) {
  const rel = pathname === '/' ? '/index.html' : pathname;
  // Prevent path traversal: resolve within PUBLIC_DIR only.
  const filePath = normalize(join(PUBLIC_DIR, rel));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    return sendJson(res, 403, { error: 'Forbidden' });
  }

  try {
    const data = await readFile(filePath);
    const ext = filePath.slice(filePath.lastIndexOf('.'));
    res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    sendJson(res, 404, { error: 'Not found' });
  }
}

// Start the server when run directly: `node src/server.js`
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT) || 3000;
  const server = createServer();
  server.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`Quote generator engine running at http://localhost:${port}`);
  });
}

export default createServer;
