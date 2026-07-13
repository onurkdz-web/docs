# Quote Generator Engine

A tiny, **zero-dependency** quote generation engine for Node.js. It ships as a
reusable library, a REST API + web UI, and a CLI — all running on the Node
standard library only (no `npm install` required).

## Features

- **Weighted random selection** — each quote has a `weight` that biases how
  often it is drawn.
- **Filtering** — by author, category and tags (all-tags-required).
- **No-repeat history** — the engine avoids serving recently returned quotes,
  with a configurable window.
- **Seeded RNG** — pass a `seed` for fully reproducible output (used in tests).
- **Search & stats** — full-text search across text/author, plus aggregate
  counts for dashboards.
- **Three surfaces** — embed the `QuoteEngine` class, run the HTTP server, or
  use the CLI.

## Requirements

Node.js **>= 18** (developed and tested on Node 22). No third-party packages.

## Quick start

```bash
cd quote-generator

# Run the web app + REST API
npm start                     # http://localhost:3000  (or PORT=8080 npm start)

# Use the CLI
npm run cli -- --help
node src/cli.js -n 3 -c motivation

# Run the tests
npm test
```

## CLI

```
node src/cli.js [options]

  -n, --count <n>       number of quotes to print (default 1)
  -a, --author <name>   filter by author
  -c, --category <cat>  filter by category
  -t, --tags <a,b,c>    filter by tags (comma separated, ALL required)
  -s, --search <term>   full-text search instead of random generation
      --seed <int>      seed the RNG for reproducible output
      --list            list available categories, authors and tags
  -j, --json            output JSON instead of formatted text
  -h, --help            show this help
```

## REST API

| Method & path        | Description                                        |
| -------------------- | -------------------------------------------------- |
| `GET /api/quote`     | One quote. Query: `author`, `category`, `tags`, `allowRepeat` |
| `GET /api/quotes`    | A batch. Query: `count` (1–50) plus the same filters |
| `GET /api/search`    | Full-text search. Query: `q`                       |
| `GET /api/meta`      | Distinct `categories`, `authors`, `tags`           |
| `GET /api/stats`     | Aggregate counts                                   |
| `GET /health`        | Liveness probe `{ "ok": true }`                    |
| `GET /`              | Web UI                                             |

`tags` is comma-separated and requires **all** listed tags, e.g.
`/api/quote?tags=courage,success`.

```bash
curl "http://localhost:3000/api/quote?category=wisdom"
curl "http://localhost:3000/api/quotes?count=3&author=Buddha"
curl "http://localhost:3000/api/search?q=courage"
```

## Library usage

```js
import { QuoteEngine } from './src/engine.js';

const engine = new QuoteEngine({ seed: 42, historySize: 5 });

engine.generate();                          // random weighted quote
engine.generate({ category: 'motivation' }); // filtered
engine.generateMany(3, { author: 'Buddha' }); // distinct batch
engine.search('courage');                   // full-text search
engine.stats();                             // aggregate counts
```

### Custom dataset

```js
import { QuoteEngine } from './src/engine.js';

const engine = new QuoteEngine({
  quotes: [
    { id: 'x1', text: 'Ship it.', author: 'Team', category: 'work', tags: ['ship'], weight: 2 },
    { text: 'Keep it simple.' }, // id/author/category default automatically
  ],
});
```

Each quote record supports: `id`, `text` (required), `author`, `category`,
`tags` (array) and `weight` (number, default `1`). Missing fields are filled
with sensible defaults; duplicate ids and empty text are rejected at
construction time.

## Project layout

```
quote-generator/
├── package.json
├── src/
│   ├── engine.js     # QuoteEngine — core selection/filter/search logic
│   ├── quotes.js     # bundled quote dataset
│   ├── server.js     # zero-dependency HTTP server (REST API + static UI)
│   └── cli.js        # command-line interface
├── public/
│   └── index.html    # single-file web UI (light/dark, no build step)
└── test/
    ├── engine.test.js
    └── server.test.js
```

## License

MIT
