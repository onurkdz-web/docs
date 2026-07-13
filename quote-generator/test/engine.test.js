import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QuoteEngine } from '../src/engine.js';

const sample = [
  { id: 'a', text: 'Alpha quote', author: 'Ada', category: 'science', tags: ['x', 'y'], weight: 1 },
  { id: 'b', text: 'Beta quote', author: 'Bob', category: 'life', tags: ['y'], weight: 1 },
  { id: 'c', text: 'Gamma quote', author: 'Ada', category: 'science', tags: ['z'], weight: 1 },
];

test('loads and normalizes quotes', () => {
  const e = new QuoteEngine({ quotes: sample });
  assert.equal(e.size, 3);
  assert.deepEqual(e.categories(), ['life', 'science']);
  assert.deepEqual(e.authors(), ['Ada', 'Bob']);
  assert.deepEqual(e.tags(), ['x', 'y', 'z']);
});

test('normalizes missing fields with defaults', () => {
  const e = new QuoteEngine({ quotes: [{ text: '  hi  ' }] });
  const q = e.getById('q001');
  assert.equal(q.text, 'hi');
  assert.equal(q.author, 'Unknown');
  assert.equal(q.category, 'general');
  assert.deepEqual(q.tags, []);
  assert.equal(q.weight, 1);
});

test('rejects empty text', () => {
  assert.throws(() => new QuoteEngine({ quotes: [{ text: '   ' }] }), /missing required "text"/);
});

test('rejects duplicate ids', () => {
  assert.throws(
    () => new QuoteEngine({ quotes: [{ id: 'x', text: 'a' }, { id: 'x', text: 'b' }] }),
    /Duplicate quote id/,
  );
});

test('filter by category', () => {
  const e = new QuoteEngine({ quotes: sample });
  const res = e.filter({ category: 'science' });
  assert.deepEqual(res.map((q) => q.id).sort(), ['a', 'c']);
});

test('filter by author is case-insensitive', () => {
  const e = new QuoteEngine({ quotes: sample });
  assert.equal(e.filter({ author: 'ADA' }).length, 2);
});

test('filter by tags requires ALL listed tags', () => {
  const e = new QuoteEngine({ quotes: sample });
  assert.deepEqual(e.filter({ tags: ['x', 'y'] }).map((q) => q.id), ['a']);
  assert.deepEqual(e.filter({ tags: 'y' }).map((q) => q.id).sort(), ['a', 'b']);
});

test('generate respects filters', () => {
  const e = new QuoteEngine({ quotes: sample, seed: 1 });
  for (let i = 0; i < 20; i++) {
    const q = e.generate({ category: 'life' });
    assert.equal(q.id, 'b');
  }
});

test('generate returns null when nothing matches', () => {
  const e = new QuoteEngine({ quotes: sample });
  assert.equal(e.generate({ category: 'nonexistent' }), null);
});

test('seeded engine is reproducible', () => {
  const a = new QuoteEngine({ quotes: sample, seed: 42, historySize: 0 });
  const b = new QuoteEngine({ quotes: sample, seed: 42, historySize: 0 });
  const seqA = Array.from({ length: 10 }, () => a.generate().id);
  const seqB = Array.from({ length: 10 }, () => b.generate().id);
  assert.deepEqual(seqA, seqB);
});

test('no-repeat history avoids immediate repeats', () => {
  const e = new QuoteEngine({ quotes: sample, seed: 7, historySize: 2 });
  let prev = null;
  for (let i = 0; i < 30; i++) {
    const q = e.generate();
    assert.notEqual(q.id, prev, 'should not repeat the immediately previous quote');
    prev = q.id;
  }
});

test('allowRepeat bypasses history', () => {
  // Single-item pool: without allowRepeat the engine still returns it.
  const e = new QuoteEngine({ quotes: [{ id: 'only', text: 'one' }], historySize: 3 });
  assert.equal(e.generate().id, 'only');
  assert.equal(e.generate({ allowRepeat: true }).id, 'only');
});

test('weighted selection favors higher weights', () => {
  const weighted = [
    { id: 'heavy', text: 'h', weight: 9 },
    { id: 'light', text: 'l', weight: 1 },
  ];
  const e = new QuoteEngine({ quotes: weighted, seed: 3, historySize: 0 });
  const counts = { heavy: 0, light: 0 };
  for (let i = 0; i < 1000; i++) counts[e.generate().id]++;
  assert.ok(counts.heavy > counts.light * 3, `expected heavy to dominate, got ${JSON.stringify(counts)}`);
});

test('zero-weight pool falls back to uniform (no crash)', () => {
  const e = new QuoteEngine({
    quotes: [{ id: 'a', text: 'a', weight: 0 }, { id: 'b', text: 'b', weight: 0 }],
    seed: 1,
    historySize: 0,
  });
  const q = e.generate();
  assert.ok(['a', 'b'].includes(q.id));
});

test('generateMany returns distinct quotes and caps at pool size', () => {
  const e = new QuoteEngine({ quotes: sample, seed: 5 });
  const many = e.generateMany(10);
  assert.equal(many.length, 3);
  assert.equal(new Set(many.map((q) => q.id)).size, 3);
});

test('generateMany with filter', () => {
  const e = new QuoteEngine({ quotes: sample, seed: 5 });
  const many = e.generateMany(5, { category: 'science' });
  assert.equal(many.length, 2);
});

test('search matches text and author, case-insensitive', () => {
  const e = new QuoteEngine({ quotes: sample });
  assert.deepEqual(e.search('beta').map((q) => q.id), ['b']);
  assert.deepEqual(e.search('ada').map((q) => q.id).sort(), ['a', 'c']);
  assert.deepEqual(e.search(''), []);
});

test('stats aggregates counts', () => {
  const e = new QuoteEngine({ quotes: sample });
  const s = e.stats();
  assert.equal(s.total, 3);
  assert.equal(s.categories.science, 2);
  assert.equal(s.authors.Ada, 2);
  assert.equal(s.tags.y, 2);
});

test('resetHistory clears the no-repeat window', () => {
  const e = new QuoteEngine({ quotes: sample, seed: 1, historySize: 5 });
  e.generate();
  e.resetHistory();
  assert.deepEqual(e._history, []);
});

test('bundled default dataset loads', () => {
  const e = new QuoteEngine();
  assert.ok(e.size >= 20);
  assert.ok(e.generate().text.length > 0);
});
