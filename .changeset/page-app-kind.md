---
"@insaeng/eslint-config": minor
---

Add a `page` app kind for Hono JSX pages.

- `src/app/**/<name>-page.tsx` files are accepted by the layout lint, and their exported functions and constants must end with `Page`. Pages are function components, so they need no class or `implements` clause.
- `tests/<path>.test.tsx` mirrors `src/<path>.tsx`.
- Services set `"jsx": "react-jsx"` and `"jsxImportSource": "hono/jsx"` in their own `tsconfig.json`.
