import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
afterEach(cleanup);

// jsdom does not implement matchMedia, which the sidebar uses to detect phones.
window.matchMedia ??= (query) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as MediaQueryList;

// jsdom does not implement ResizeObserver, which tooltips use once they open.
window.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
