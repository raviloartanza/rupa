import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { COMPONENTS } from "../engine/components";
import { AppScreen } from "./app-screen";

const html = renderToStaticMarkup(<AppScreen />);
const count = (pattern: RegExp) => (html.match(pattern) ?? []).length;

describe("the app screen", () => {
  it("has every interface part a prompt describes", () => {
    for (const [component, className] of COMPONENTS) {
      expect(html, component).toMatch(new RegExp(`class="(?:[^"]* )?${className}(?: [^"]*)?"`));
    }
  });

  it("has a navigation of five, four figures, ten orders, and four statuses", () => {
    expect(count(/class="app-link"/g)).toBe(5);
    expect(count(/class="card figure"/g)).toBe(4);
    expect(count(/<tr class="row"/g)).toBe(10);
    for (const status of ["new", "roasting", "packed", "shipped"]) expect(html).toContain(`data-status="${status}"`);
  });

  it("charts two series", () => {
    expect(count(/class="chart-bar" data-series="1"/g)).toBe(8);
    expect(count(/class="chart-bar" data-series="2"/g)).toBe(8);
  });

  it("carries the slots a theme fills, and no style of its own", () => {
    const filled = renderToStaticMarkup(<AppScreen slots={{ brand: <i data-test="mark" />, backdrop: <i data-test="sky" /> }} />);
    expect(filled).toContain('data-test="mark"');
    expect(filled).toContain('data-test="sky"');
    expect([...html.matchAll(/style="([^"]*)"/g)].every(([, style]) => style.split(";").every((part) => part.startsWith("--")))).toBe(true);
  });
});
