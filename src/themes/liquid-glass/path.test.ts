// Rill's own composition of the drop, as numbers: how cover and title travel, when each row of the
// queue comes, and where the small drops of the opening come from.
import { describe, expect, it } from "vitest";
import { arrived, beside, between, flight } from "./path";

describe("the way between the two forms", () => {
  // The phone's two layouts, as the styles draw them: the cover over the title, then beside it.
  const cover = { closed: { left: 110, top: 44, width: 208, height: 208, radius: 104 }, open: { left: 24, top: 24, width: 72, height: 72, radius: 36 } };
  const title = { closed: { left: 95, top: 260, width: 200, height: 48 }, open: { left: 116, top: 24, width: 120, height: 29 } };

  it("starts in the closed layout and arrives in the open one", () => {
    expect(between(cover.closed, cover.open, 0)).toEqual(cover.closed);
    expect(between(cover.closed, cover.open, 1)).toEqual(cover.open);
  });

  // How far the words' box stands from the round cover at p of the way; under nought, they cross.
  const gap = (p: number) => {
    const round = between(cover.closed, cover.open, p), words = beside([cover.closed, cover.open], title.closed, title.open, p) as typeof title.open;
    const r = round.width / 2, cx = round.left + r, cy = round.top + r;
    const dx = Math.max(words.left - cx, 0, cx - words.left - words.width), dy = Math.max(words.top - cy, 0, cy - words.top - words.height);
    return Math.hypot(dx, dy) - r;
  };

  it("starts the title in the closed layout and arrives with it in the open one", () => {
    expect(beside([cover.closed, cover.open], title.closed, title.open, 0)).toEqual(title.closed);
    expect(beside([cover.closed, cover.open], title.closed, title.open, 1)).toEqual(title.open);
  });

  it("keeps the title by its cover all the way, never through it, as they go from a column to a row", () => {
    for (let p = 0; p <= 1; p += 0.02) {
      expect(gap(p), `at ${p.toFixed(2)}`).toBeGreaterThanOrEqual(0);
      expect(gap(p), `at ${p.toFixed(2)}`).toBeLessThanOrEqual(24);
    }
  });

  it("brings both home together: near the end, neither has more than a little way left", () => {
    const round = between(cover.closed, cover.open, 0.9), words = beside([cover.closed, cover.open], title.closed, title.open, 0.9);
    for (const [now, home] of [[round, cover.open], [words, title.open]] as const) {
      expect(Math.abs(now.left - home.left)).toBeLessThan(3);
      expect(Math.abs(now.top - home.top)).toBeLessThan(3);
    }
  });
});

describe("the way of a cover and a title that are side by side in both forms", () => {
  // The laptop's two layouts, as the styles draw them.
  const cover = { closed: { left: 32, top: 24, width: 192, height: 192 }, open: { left: 24, top: 24, width: 72, height: 72 } };
  const title = { closed: { left: 312, top: 30, width: 300, height: 120 }, open: { left: 116, top: 32, width: 120, height: 29 } };

  it("keeps the title beside its cover all the way", () => {
    for (let p = 0; p <= 1; p += 0.02) {
      const round = between(cover.closed, cover.open, p), words = beside([cover.closed, cover.open], title.closed, title.open, p) as typeof title.open;
      const clear = words.left - (round.left + round.width);
      expect(clear, `across at ${p.toFixed(2)}`).toBeGreaterThanOrEqual(0);
      expect(clear, `across at ${p.toFixed(2)}`).toBeLessThanOrEqual(title.closed.left - (cover.closed.left + cover.closed.width));
      expect(words.top, `down at ${p.toFixed(2)}`).toBeGreaterThanOrEqual(round.top);
      expect(words.top, `down at ${p.toFixed(2)}`).toBeLessThanOrEqual(round.top + round.height);
    }
  });
});


describe("the rows of the queue", () => {
  it("come one after another from the top, the first while the neck still holds", () => {
    expect(arrived(0.3, 0)).toBe(0);
    expect(arrived(0.45, 0)).toBeGreaterThan(0.4);
    for (let i = 1; i < 4; i++) expect(arrived(0.55, i)).toBeLessThan(arrived(0.55, i - 1));
  });

  it("are all there once the drop is open, and none while it is closed", () => {
    for (let i = 0; i < 4; i++) {
      expect(arrived(1, i)).toBe(1);
      expect(arrived(0, i)).toBe(0);
    }
  });
});

describe("a small drop of the opening", () => {
  const home = { left: 100, top: 40, width: 80, height: 80, radius: 40 };
  const whole = { left: 0, top: 0, width: 600, height: 300 };
  const centre = (box: { left: number; top: number; width: number; height: number }) => [box.left + box.width / 2, box.top + box.height / 2];

  it("starts small and far off, and comes to where the body will hold it", () => {
    const begun = flight(0, home, whole, 0), here = flight(0, home, whole, 1);
    expect(begun.width).toBeLessThan(here.width);
    expect(Math.hypot(centre(begun)[0] - centre(home)[0], centre(begun)[1] - centre(home)[1])).toBeGreaterThan(whole.width / 3);
    expect(centre(here)).toEqual(centre(home));
  });

  it("comes from another side than its neighbour", () => {
    expect(centre(flight(0, home, whole, 0))).not.toEqual(centre(flight(1, home, whole, 0)));
  });
});
