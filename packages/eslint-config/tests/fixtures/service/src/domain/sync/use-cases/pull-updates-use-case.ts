export const directUseCase = () => fetch("https://example.com");
export const viaGlobalThisUseCase = () =>
  globalThis.fetch("https://example.com");
export const viaGlobalUseCase = () => global.fetch("https://example.com");
export const socketUseCase = () => new WebSocket("wss://example.com");
export const eventsUseCase = () => new EventSource("https://example.com");
