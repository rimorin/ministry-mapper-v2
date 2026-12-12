// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";
import { MotionGlobalConfig } from "motion/react";

// Animations finish at once, so content that fades in is visible to tests.
MotionGlobalConfig.skipAnimations = true;

// jsdom doesn't implement the Web Animations API used by @base-ui/react ScrollArea
if (typeof Element !== "undefined" && !Element.prototype.getAnimations) {
  Element.prototype.getAnimations = () => [];
}
// jsdom has no IntersectionObserver, which the Carousel (Embla) needs.
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;
window.matchMedia =
  window.matchMedia ||
  function () {
    return {
      matches: false,
      addListener: function () {},
      removeListener: function () {},
      addEventListener: function () {},
      removeEventListener: function () {}
    };
  };
