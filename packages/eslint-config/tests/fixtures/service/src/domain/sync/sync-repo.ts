export interface SyncDeps {
  fetch: typeof fetch;
}

export const pull = (deps: SyncDeps) => deps.fetch("https://example.com");

export function relay({ fetch }: SyncDeps) {
  return fetch("https://example.com");
}
