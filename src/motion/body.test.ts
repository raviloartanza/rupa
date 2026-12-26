import { describe, expect, it, vi } from "vitest";
import { clipFor, createBody, roomFor } from "./body";

// A form 800 wide, a row 56 high: the body around it is centred on it.
const form = 800;

describe("how much room there is for a thing", () => {
  const brand = { left: 20, top: 16, width: 90, height: 24 };
  const middle = { left: 380, top: 6, width: 60, height: 44 };

  it("is all of it where the body holds the whole form", () => {
    for (const spot of [brand, middle]) expect(roomFor(spot, form, { width: 800, height: 56 })).toBe(1);
  });

  it("is none of it where it lies far outside the body, and all of one in the middle", () => {
    expect(roomFor(brand, form, { width: 200, height: 56 })).toBe(0);
    expect(roomFor(middle, form, { width: 200, height: 56 })).toBe(1);
  });

  it("comes as the body's end passes over it", () => {
    const rooms = [600, 640, 680, 720, 760].map((width) => roomFor(brand, form, { width, height: 56 }));
    expect(rooms).toEqual([...rooms].sort((a, b) => a - b));
    expect(rooms[0]).toBeLessThan(rooms.at(-1)!);
    expect(rooms.at(-1)).toBe(1);
  });

  it("comes as the body's lower edge passes over it, row after row", () => {
    const rows = [68, 120, 172].map((top) => roomFor({ left: 300, top, width: 200, height: 40 }, form, { width: 800, height: 140 }));
    expect(rows).toEqual([1, expect.any(Number), 0]);
    expect(rows[1]).toBeGreaterThan(0);
    expect(rows[1]).toBeLessThan(1);
  });
});

describe("what a form is cut to", () => {
  it("is the body around it, out of the form where the body is larger", () => {
    expect(clipFor({ width: 800, height: 56 }, { width: 400, height: 56 }, 28)).toBe("inset(0px 200px 0px 200px round 28px)");
    expect(clipFor({ width: 800, height: 56 }, { width: 900, height: 200 }, 28)).toBe("inset(0px -50px -144px -50px round 28px)");
  });
});

describe("a body turned back", () => {
  it("is still once it has arrived", async () => {
    let [width, moving] = [0, true];
    const body = createBody((now, on) => ([width, moving] = [now.width, on]), []);
    body.to({ open: true, width: 800, height: 56 }, true);
    body.to({ open: false, width: 80, height: 44 }, false);
    // Before the body has set out: its contents leave first.
    await new Promise((done) => setTimeout(done, 40));
    body.to({ open: true, width: 800, height: 56 }, false);
    await vi.waitFor(() => expect(moving).toBe(false), { timeout: 4000 });
    expect(width).toBe(800);
    body.dispose();
  });
});
