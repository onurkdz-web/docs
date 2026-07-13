#!/usr/bin/env node
import { QuoteEngine } from './engine.js';

/**
 * Command-line interface for the quote engine.
 *
 * Usage:
 *   node src/cli.js [options]
 *
 * Options:
 *   -n, --count <n>       number of quotes to print (default 1)
 *   -a, --author <name>   filter by author
 *   -c, --category <cat>  filter by category
 *   -t, --tags <a,b,c>    filter by tags (comma separated, ALL required)
 *   -s, --search <term>   full-text search instead of random generation
 *       --seed <int>      seed the RNG for reproducible output
 *       --list            list available categories, authors and tags
 *   -j, --json            output JSON instead of formatted text
 *   -h, --help            show this help
 */
export function run(argv = process.argv.slice(2), out = console.log) {
  const opts = parseArgs(argv);

  if (opts.help) {
    out(HELP);
    return 0;
  }

  const engine = new QuoteEngine({ seed: opts.seed });

  if (opts.list) {
    out(formatList(engine));
    return 0;
  }

  if (opts.search) {
    const results = engine.search(opts.search);
    if (opts.json) out(JSON.stringify(results, null, 2));
    else if (results.length === 0) out(`No quotes match "${opts.search}".`);
    else out(results.map(formatQuote).join('\n\n'));
    return 0;
  }

  const filter = {
    author: opts.author,
    category: opts.category,
    tags: opts.tags,
  };
  const quotes = engine.generateMany(opts.count, filter);

  if (quotes.length === 0) {
    out('No quotes match the given filters.');
    return 1;
  }

  if (opts.json) out(JSON.stringify(opts.count === 1 ? quotes[0] : quotes, null, 2));
  else out(quotes.map(formatQuote).join('\n\n'));
  return 0;
}

function parseArgs(argv) {
  const opts = { count: 1, seed: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => argv[++i];
    switch (arg) {
      case '-n':
      case '--count':
        opts.count = Math.max(1, Number.parseInt(next(), 10) || 1);
        break;
      case '-a':
      case '--author':
        opts.author = next();
        break;
      case '-c':
      case '--category':
        opts.category = next();
        break;
      case '-t':
      case '--tags':
        opts.tags = (next() ?? '').split(',').map((t) => t.trim()).filter(Boolean);
        break;
      case '-s':
      case '--search':
        opts.search = next();
        break;
      case '--seed':
        opts.seed = Number.parseInt(next(), 10);
        break;
      case '--list':
        opts.list = true;
        break;
      case '-j':
      case '--json':
        opts.json = true;
        break;
      case '-h':
      case '--help':
        opts.help = true;
        break;
      default:
        // ignore unknown args
        break;
    }
  }
  return opts;
}

function formatQuote(q) {
  const tags = q.tags.length ? `\n  [${q.tags.join(', ')}]` : '';
  return `"${q.text}"\n  — ${q.author} (${q.category})${tags}`;
}

function formatList(engine) {
  return [
    `Categories: ${engine.categories().join(', ')}`,
    `Authors:    ${engine.authors().join(', ')}`,
    `Tags:       ${engine.tags().join(', ')}`,
  ].join('\n');
}

const HELP = `Quote generator engine — CLI

Usage: node src/cli.js [options]

Options:
  -n, --count <n>       number of quotes to print (default 1)
  -a, --author <name>   filter by author
  -c, --category <cat>  filter by category
  -t, --tags <a,b,c>    filter by tags (comma separated, ALL required)
  -s, --search <term>   full-text search instead of random generation
      --seed <int>      seed the RNG for reproducible output
      --list            list available categories, authors and tags
  -j, --json            output JSON instead of formatted text
  -h, --help            show this help

Examples:
  node src/cli.js
  node src/cli.js -n 3 -c motivation
  node src/cli.js -a "Albert Einstein" --json
  node src/cli.js -s courage
`;

// Run when invoked directly.
if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  process.exit(run());
}

export default run;
