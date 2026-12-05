# CLAUDE.md

Shared TypeScript, Prettier and ESLint config packages for insaeng services, in a pnpm workspace under `packages/`.

## Rules

- No code comments.
- Dependencies, devDependencies and peerDependencies may use compatible version ranges such as `^3.0.0`.
- Every package change carries a changeset (`pnpm changeset`).
- Tests use Vitest and live in each package's `tests/` folder.
- Packages that use the service layout, such as `packages/auth`, follow the file and export names in `ARCHITECTURE.md`. Use [my-insaeng/insaeng-service-template](https://github.com/my-insaeng/insaeng-service-template) as the worked example for their layout, names and tests.
- On a `pnpm-lock.yaml` conflict, rebase and rerun `pnpm install`. Never hand-merge the lockfile.
