import { quotes as defaultQuotes } from './quotes.js';

/**
 * A small, deterministic-optional quote generation engine.
 *
 * Features:
 *   - weighted random selection (quote.weight biases the draw)
 *   - filtering by author, category and tags
 *   - "no-repeat" history so the same quote is not served twice in a row
 *     (configurable window)
 *   - optional seeded PRNG so output is reproducible for tests / snapshots
 *   - full-text search and simple stats
 */
export class QuoteEngine {
  /**
   * @param {object} [options]
   * @param {Array}  [options.quotes]        quote records (defaults to bundled set)
   * @param {number} [options.seed]          seed for reproducible output
   * @param {number} [options.historySize]   how many recent ids to avoid repeating
   */
  constructor(options = {}) {
    const {
      quotes = defaultQuotes,
      seed = null,
      historySize = 5,
    } = options;

    this.quotes = quotes.map(normalizeQuote);
    this._assertUniqueIds(this.quotes);

    this.historySize = Math.max(0, Math.floor(historySize));
    this._history = [];
    this._rng = seed === null ? Math.random : mulberry32(seed >>> 0);
  }

  /** Total number of quotes loaded. */
  get size() {
    return this.quotes.length;
  }

  /**
   * Return the subset of quotes matching the given filters.
   * All filters are optional; an empty filter returns every quote.
   *
   * @param {object} [filter]
   * @param {string} [filter.author]    case-insensitive exact author match
   * @param {string} [filter.category]  case-insensitive exact category match
   * @param {string|string[]} [filter.tags]  require ALL listed tags
   */
  filter(filter = {}) {
    const author = filter.author?.trim().toLowerCase();
    const category = filter.category?.trim().toLowerCase();
    const tags = toArray(filter.tags).map((t) => t.trim().toLowerCase()).filter(Boolean);

    return this.quotes.filter((q) => {
      if (author && q.author.toLowerCase() !== author) return false;
      if (category && q.category.toLowerCase() !== category) return false;
      if (tags.length) {
        const qTags = q.tags.map((t) => t.toLowerCase());
        if (!tags.every((t) => qTags.includes(t))) return false;
      }
      return true;
    });
  }

  /**
   * Generate a single quote.
   *
   * @param {object} [options]
   * @param {string} [options.author]
   * @param {string} [options.category]
   * @param {string|string[]} [options.tags]
   * @param {boolean} [options.allowRepeat=false]  skip the no-repeat history
   * @returns {object|null} the chosen quote, or null if nothing matches
   */
  generate(options = {}) {
    const { allowRepeat = false, ...filter } = options;
    let pool = this.filter(filter);

    if (pool.length === 0) return null;

    // Avoid recently served quotes unless doing so would leave nothing to pick.
    if (!allowRepeat && this.historySize > 0 && pool.length > 1) {
      const fresh = pool.filter((q) => !this._history.includes(q.id));
      if (fresh.length > 0) pool = fresh;
    }

    const chosen = this._weightedPick(pool);
    this._remember(chosen.id);
    return chosen;
  }

  /**
   * Generate up to `count` distinct quotes (no repeats within the batch).
   * Returns fewer than `count` only when the filtered pool is smaller.
   *
   * @param {number} count
   * @param {object} [filter] same shape as generate()
   * @returns {object[]}
   */
  generateMany(count, filter = {}) {
    const n = Math.max(0, Math.floor(count));
    const pool = this.filter(filter);
    const picked = [];
    const used = new Set();

    while (picked.length < n && used.size < pool.length) {
      const remaining = pool.filter((q) => !used.has(q.id));
      const chosen = this._weightedPick(remaining);
      used.add(chosen.id);
      picked.push(chosen);
    }
    return picked;
  }

  /** Look up a quote by its id. Returns null when not found. */
  getById(id) {
    return this.quotes.find((q) => q.id === id) ?? null;
  }

  /**
   * Full-text (case-insensitive substring) search across text and author.
   * @param {string} term
   * @returns {object[]}
   */
  search(term) {
    const needle = String(term ?? '').trim().toLowerCase();
    if (!needle) return [];
    return this.quotes.filter(
      (q) =>
        q.text.toLowerCase().includes(needle) ||
        q.author.toLowerCase().includes(needle),
    );
  }

  /** Sorted list of distinct categories. */
  categories() {
    return distinctSorted(this.quotes.map((q) => q.category));
  }

  /** Sorted list of distinct authors. */
  authors() {
    return distinctSorted(this.quotes.map((q) => q.author));
  }

  /** Sorted list of distinct tags across all quotes. */
  tags() {
    return distinctSorted(this.quotes.flatMap((q) => q.tags));
  }

  /** Aggregate counts useful for a dashboard or /stats endpoint. */
  stats() {
    return {
      total: this.quotes.length,
      categories: countBy(this.quotes, (q) => q.category),
      authors: countBy(this.quotes, (q) => q.author),
      tags: countBy(this.quotes.flatMap((q) => q.tags), (t) => t),
    };
  }

  /** Clear the no-repeat history. */
  resetHistory() {
    this._history = [];
  }

  // --- internals -----------------------------------------------------------

  _remember(id) {
    if (this.historySize === 0) return;
    this._history.push(id);
    while (this._history.length > this.historySize) this._history.shift();
  }

  /**
   * Weighted random selection over a non-empty pool.
   * Weight <= 0 is treated as 0 (never chosen unless all are 0, in which
   * case selection is uniform).
   */
  _weightedPick(pool) {
    const weights = pool.map((q) => (q.weight > 0 ? q.weight : 0));
    const total = weights.reduce((a, b) => a + b, 0);

    if (total <= 0) {
      // Degenerate case: fall back to uniform selection.
      return pool[Math.floor(this._rng() * pool.length)];
    }

    let r = this._rng() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r < 0) return pool[i];
    }
    return pool[pool.length - 1]; // floating-point safety net
  }

  _assertUniqueIds(list) {
    const seen = new Set();
    for (const q of list) {
      if (seen.has(q.id)) throw new Error(`Duplicate quote id: ${q.id}`);
      seen.add(q.id);
    }
  }
}

// --- helpers ---------------------------------------------------------------

function normalizeQuote(q, index) {
  if (!q || typeof q.text !== 'string' || q.text.trim() === '') {
    throw new Error(`Quote at index ${index} is missing required "text"`);
  }
  return {
    id: q.id ?? `q${String(index + 1).padStart(3, '0')}`,
    text: q.text.trim(),
    author: (q.author ?? 'Unknown').trim() || 'Unknown',
    category: (q.category ?? 'general').trim() || 'general',
    tags: Array.isArray(q.tags) ? q.tags.map((t) => String(t).trim()).filter(Boolean) : [],
    weight: Number.isFinite(q.weight) ? q.weight : 1,
  };
}

function toArray(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function distinctSorted(values) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

function countBy(items, keyFn) {
  const out = {};
  for (const item of items) {
    const key = keyFn(item);
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}

/**
 * mulberry32 — a tiny, fast, well-distributed seeded PRNG.
 * Returns a function producing floats in [0, 1).
 */
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default QuoteEngine;
