// Loaded before anything else in the server's copy of the daily check
// (today-core.jsx). The engine's modules expect a browser the moment they are
// imported: storage-shim.js sets window.storage and opens a WebSocket. On the
// server none of that should happen, so each is a stub that does nothing.
// smoke-globals.js is the same idea for the render tests; this one leaves the
// clock alone and signs nobody in.
globalThis.window = globalThis;
globalThis.self = globalThis;
globalThis.WebSocket = class { constructor() { this.readyState = 0; } send() {} close() {} };
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.location = globalThis.location || { pathname: "/", search: "", hash: "", origin: "", href: "" };
globalThis.history = globalThis.history || { pushState() {}, replaceState() {} };
globalThis.addEventListener = globalThis.addEventListener || (() => {});
globalThis.removeEventListener = globalThis.removeEventListener || (() => {});
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
