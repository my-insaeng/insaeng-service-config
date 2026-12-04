export const direct = () => fetch("https://example.com");
export const viaGlobalThis = () => globalThis.fetch("https://example.com");
export const viaGlobal = () => global.fetch("https://example.com");
export const socket = () => new WebSocket("wss://example.com");
export const events = () => new EventSource("https://example.com");
