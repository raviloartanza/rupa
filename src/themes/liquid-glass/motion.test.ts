// The drop's behaviour, as numbers: when it gathers, how cover and title travel, and how far a
// thrown body may go.
import { describe, expect, it } from "vitest";
import { beside, between, bounds, gathering, gel, judged, walled } from "./motion.js";

describe("the opening", () => {
  it("waits for the light: nothing gathers while the liquid is still dark", () => {
    expect(gathering({ gathered: 0, waited: 0.4, lit: false, passed: 0.1 })).toBe(0);
  });

  it("gathers once the light has risen, and comes to an end", () => {
    expect(gathering({ gathered: 0, waited: 0.4, lit: true, passed: 0.1 })).toBeGreaterThan(0);
    expect(gathering({ gathered: 0.99, waited: 2, lit: true, passed: 1 })).toBe(1);
  });

  it("does not wait for ever where no liquid comes", () => {
    expect(gathering({ gathered: 0, waited: 3, lit: false, passed: 0.1 })).toBeGreaterThan(0);
  });
});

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

describe("a thrown body", () => {
  // A phone: the window 428 by 926, a body 390 wide in the middle of it.
  const window = { left: 0, top: 0, right: 428, bottom: 926 };
  const body = { left: 19, top: 200, right: 409, bottom: 700 };

  it("rests with the page's margin on every side", () => {
    expect(bounds({ body, window, margin: 16, under: 0, at: { x: 0, y: 0 } })).toEqual({ left: -3, right: 3, top: -184, bottom: 210 });
  });

  it("stays clear of what floats over the lower edge", () => {
    expect(bounds({ body, window, margin: 16, under: 80, at: { x: 0, y: 0 } }).bottom).toBe(130);
  });

  it("measures from where the body has been put", () => {
    const put = { left: body.left + 50, right: body.right + 50, top: body.top, bottom: body.bottom };
    expect(bounds({ body: put, window, margin: 16, under: 0, at: { x: 50, y: 0 } }).right).toBe(3);
  });

  it("may pass a wall on its way by a little only", () => {
    expect(walled(500, -3, 3)).toBe(3 + 14);
    expect(walled(-500, -3, 3)).toBe(-3 - 14);
    expect(walled(1, -3, 3)).toBe(1);
  });
});

describe("a slider's drop, stretched by the hand that moves it", () => {
  it("is drawn out as it is moved, either way, and never past its length", () => {
    const moved = gel(0, 0.1, 1 / 60);
    expect(moved).toBeGreaterThan(0);
    expect(gel(0, -0.1, 1 / 60)).toBe(moved);
    expect(gel(0, 1, 1 / 60)).toBe(gel(moved, 1, 1 / 60));
  });

  it("comes back round when it rests, without passing", () => {
    let stretch = gel(0, 0.3, 1 / 60);
    for (let frame = 0; frame < 120; frame++) {
      const next = gel(stretch, 0, 1 / 60);
      expect(next).toBeLessThanOrEqual(stretch);
      expect(next).toBeGreaterThanOrEqual(0);
      stretch = next;
    }
    expect(stretch).toBe(0);
  });
});

describe("whether a field is called wrong", () => {
  it("is not, while its first words are typed", () => {
    expect(judged({ marked: false, valid: false, leaving: false })).toBe(false);
  });

  it("is, once it is left wrong", () => {
    expect(judged({ marked: false, valid: false, leaving: true })).toBe(true);
  });

  it("stays so while it is put right, and is cleared the moment it is", () => {
    expect(judged({ marked: true, valid: false, leaving: false })).toBe(true);
    expect(judged({ marked: true, valid: true, leaving: false })).toBe(false);
  });
});
