---
"@insaeng/eslint-config": minor
---

Add the `insaeng/mirrored-tests` rule for `tests/**` files: each `tests/<path>.test.ts` must mirror `src/<path>.ts` in its package (or `<path>.ts` when `<path>` starts with `scripts/`), and any other file under `tests/` must live in `tests/support/` or `tests/fixtures/`.
