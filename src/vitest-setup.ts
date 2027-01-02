import "@testing-library/jest-dom/vitest"

// Vitest loads the real API keys from .env, so a test that forgot to stub fetch would use them.
globalThis.fetch = async input => {
  throw new Error(
    `Tests can't use the network. Stub fetch to answer ${new URL(String(input), location.href).host}.`,
  )
}

// Radix's select uses these, and jsdom doesn't have them.
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.scrollIntoView ??= () => {}
