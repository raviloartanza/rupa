// The drop's behaviour, as numbers: when it gathers, how far a thrown body may go, and the answers
// of the controls.
import { afterEach, describe, expect, it, vi } from "vitest";
import { bounds, gathering, gel, judged, mount, walled } from "./motion.js";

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

describe("what mounting a page gives back", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("lets whoever mounted the page part the drop, and is quiet where there is none", () => {
    class Watch {
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", Watch);
    vi.stubGlobal("MutationObserver", Watch);
    vi.stubGlobal("document", { addEventListener() {} });
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const page = mount({ addEventListener() {}, querySelectorAll: () => [], querySelector: () => null });
    expect(() => page.open(true)).not.toThrow();
    page.dispose();
  });
});
