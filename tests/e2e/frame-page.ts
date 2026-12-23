// What the tests of a theme's own page share.
import type { Frame, Page } from "@playwright/test";

/** Tells the page it has a graphics card: this browser draws WebGL in software, where no scene starts. */
export const withGraphics = (page: Page) =>
  page.addInitScript(() => {
    const ask = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name: number) {
      return name === 0x9246 ? "A graphics card" : ask.call(this, name);
    };
  });

export const ready = (page: Page | Frame) => page.locator("html[data-ready]").waitFor({ state: "attached", timeout: 60_000 });
