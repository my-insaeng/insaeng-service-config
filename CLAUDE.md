# CLAUDE.md

Shared TypeScript, Prettier and ESLint config packages for insaeng services, in a pnpm workspace under `packages/`.

For design and decisions, read [`plans/platform/service-template.md`](https://github.com/my-insaeng/insaeng-tech-plan/blob/main/plans/platform/service-template.md) in `my-insaeng/insaeng-tech-plan`. Don't repeat it here.

## Rules

- No code comments.
- Pin dependency versions exactly. `.npmrc` sets `save-exact=true`; never use `^` or `~` ranges.
- Every package change carries a changeset (`pnpm changeset`).
- Tests use Vitest and live in each package's `tests/` folder.
- On a `pnpm-lock.yaml` conflict, rebase and rerun `pnpm install`. Never hand-merge the lockfile.

## Before pushing

```sh
pnpm install --frozen-lockfile && pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

When `.github/` changes, also run `actionlint` and `zizmor .github/workflows`.
