# Tests
Run: `npm test` (Vitest), `npm run typecheck`, `npm run build`.
Coverage: 13 unit tests in `tests/engine.test.ts` — cost maths, model/caching/batching/routing levers, no-double-counting/lever-sum, honesty case (small savings), routing not-applied cases, lead store row mapping/PostgREST/env selection.
Latest run (25 Dec 2026): 13/13 passed, typecheck clean, production build succeeded, live API smoke-tested on the deployed URL.
CI: a GitHub Actions workflow exists locally (`.github/workflows/ci.yml`) but could not be pushed through the GitHub integration (403 on workflow files), so CI is not running on GitHub yet.
