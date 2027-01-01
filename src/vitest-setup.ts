import "@testing-library/jest-dom/vitest"

// Radix's select uses these, and jsdom doesn't have them.
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.scrollIntoView ??= () => {}
