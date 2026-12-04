# @insaeng/prettier-config

## 0.1.0

### Minor Changes

- d0f9db8: First release of the shared TypeScript, Prettier and ESLint configs for insaeng services. The ESLint config includes the hexagonal boundaries rules, which keep the domain layer free of I/O by banning Node I/O modules and the `fetch`, `WebSocket` and `EventSource` globals.
