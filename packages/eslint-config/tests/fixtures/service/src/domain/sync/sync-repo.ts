export interface SyncDeps {
  fetch: typeof fetch;
}

export const pullRepo = (deps: SyncDeps) => deps.fetch("https://example.com");

export function relayRepo({ fetch }: SyncDeps) {
  return fetch("https://example.com");
}
