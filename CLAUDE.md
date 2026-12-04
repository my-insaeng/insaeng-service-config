# CLAUDE.md

Shared TypeScript, Prettier and ESLint config packages for insaeng services, in a pnpm workspace under `packages/`.

## Rules

- No code comments.
- Pin dependencies and devDependencies exactly (`.npmrc` sets `save-exact=true`); peerDependencies use compatible ranges such as `^3.0.0`.
- Every package change carries a changeset (`pnpm changeset`).
- Tests use Vitest and live in each package's `tests/` folder.
- On a `pnpm-lock.yaml` conflict, rebase and rerun `pnpm install`. Never hand-merge the lockfile.
