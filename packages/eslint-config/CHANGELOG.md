# @insaeng/eslint-config

## 0.4.0

### Minor Changes

- 6cf66e8: Give `src/domain/*/*-repo.ts` its own `port` boundary category so code under `src/app/` can no longer import repo ports. Use cases, data adapters and the composition root still can.

## 0.3.0

### Minor Changes

- cab4f51: The composition root may span two files, `src/main.ts` and `src/dependencies.ts`. Both may import every layer, and `main.ts` may import `dependencies.ts`, so a service can build its dependencies in `dependencies.ts` and only start itself in `main.ts`. No other layer may import either file.

## 0.2.0

### Minor Changes

- d14f679: Domain files now carry their feature's name and use cases live one per file. The boundaries rules recognise `src/domain/<feature>/<name>-entity.ts`, `src/domain/<feature>/<name>-repo.ts` and `src/domain/<feature>/use-cases/<use-case>.ts`. The old `entity.ts`, `repo.ts` and `use-case.ts` names are no longer recognised, so rename them when upgrading: `boundaries/no-unknown-files` reports them otherwise.

## 0.1.0

### Minor Changes

- d0f9db8: First release of the shared TypeScript, Prettier and ESLint configs for insaeng services. The ESLint config includes the hexagonal boundaries rules, which keep the domain layer free of I/O by banning Node I/O modules and the `fetch`, `WebSocket` and `EventSource` globals.
