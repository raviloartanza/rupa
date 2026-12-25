// The look's movement, as numbers (DESIGN.md, Motion, "Soft, not hurried").
import { describe, expect, it } from "vitest";
import { theme } from "./theme";

/** How far a CSS curve has come at each thousandth of its time. */
function curve(value: string) {
  const [x1, y1, x2, y2] = value.match(/-?[\d.]+/g)!.map(Number);
  const at = (one: number, two: number, t: number) => 3 * one * t * (1 - t) ** 2 + 3 * two * t ** 2 * (1 - t) + t ** 3;
  return Array.from({ length: 1001 }, (_, step) => {
    let low = 0, high = 1;
    for (let i = 0; i < 40; i++) {
      const middle = (low + high) / 2;
      if (at(x1, x2, middle) < step / 1000) low = middle;
      else high = middle;
    }
    return at(y1, y2, low);
  });
}

describe("Object Stage's movement", () => {
  // What makes a movement look rushed is its top speed, not its length.
  it.each(["ease-out", "ease-spring"])("covers no more than about a third of its way early, at no more than about three times its average speed: %s", (name) => {
    const way = curve(theme.tokens[name as keyof typeof theme.tokens]);
    expect(way[200]).toBeLessThan(0.36);
    expect(Math.max(...way.slice(1).map((place, step) => (place - way[step]) * 1000))).toBeLessThan(3.1);
  });
});
