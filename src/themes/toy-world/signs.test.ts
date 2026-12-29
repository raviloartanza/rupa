// Where the scene lays the signs: by their own places, clear of the words and of one another, or faded.
import { describe, expect, it } from "vitest";
import { lay } from "./scene.js";

type Box = [left: number, top: number, right: number, bottom: number];
type Sign = { name: string; x: number; y: number; w: number; h: number; far?: boolean; was?: number; shy?: boolean; rank?: number; side?: string };

/** A sign 100 by 40 whose foot point is (x, y): it stands from y - 52 to y - 12. */
const sign = (name: string, x: number, y: number, more: Partial<Sign> = {}): Sign => ({ name, x, y, w: 100, h: 40, far: false, ...more });
const laid = (signs: Sign[], words: Box[] = [], width = 1440, height = 900) =>
  Object.fromEntries((lay(signs, words, width, height) as Sign[]).map((one) => [one.name, one]));

describe("Toy World's signs", () => {
  it("stands by its own place where nothing is in the way", () => {
    expect(laid([sign("a", 700, 500)]).a).toMatchObject({ x: 700, y: 500, shy: false });
  });

  it("fades rather than leave its place for the words over it", () => {
    const { a } = laid([sign("a", 200, 300)], [[24, 90, 366, 360]], 390, 844);
    expect(a.shy).toBe(true);
  });

  it("steps aside, a little, to clear the words", () => {
    // The words end at 640; the sign, 100 wide at 700, begins at 650: 2 more than the room it keeps.
    const { a } = laid([sign("a", 695, 500)], [[0, 0, 640, 900]]);
    expect(a.shy).toBe(false);
    expect(a.x).toBe(698);
    expect(a.y).toBe(500);
  });

  it("never steps further than half its width aside, or up by three quarters of its height", () => {
    for (const words of [[[0, 0, 720, 900]], [[600, 400, 800, 510]]] as Box[][]) expect(laid([sign("a", 700, 500)], words).a.shy).toBe(true);
  });

  it("may come down over its own place, by no more than one and a half times its height", () => {
    expect(laid([sign("a", 700, 500)], [[600, 400, 800, 497]]).a).toMatchObject({ x: 700, y: 557, shy: false });
  });

  it("lies on no other sign: the one higher up gives way", () => {
    const { low, high } = laid([sign("high", 700, 495), sign("low", 700, 500)]);
    expect(low).toMatchObject({ y: 500, shy: false });
    expect(high.shy).toBe(true);
  });

  it("never comes to stand nearer another place than its own", () => {
    // Stepping right of the words would leave a wide sign over the other place.
    const { a } = laid([sign("a", 700, 500, { w: 300 }), sign("b", 850, 560)], [[0, 0, 690, 560]]);
    expect(a.shy).toBe(true);
  });

  it("stays below the bar, or fades", () => {
    expect(laid([sign("a", 700, 80)]).a).toMatchObject({ y: 124, shy: false });
    expect(laid([sign("a", 700, 40)]).a.shy).toBe(true);
  });

  it("brings a sign for a place behind the horizon in from the rim, and lets it give way too", () => {
    const far = sign("a", -200, 500, { far: true });
    expect(laid([far], [], 390, 844).a).toMatchObject({ x: 58, shy: false });
    expect(laid([sign("a", -200, 300, { far: true })], [[24, 90, 366, 360]], 390, 844).a.shy).toBe(true);
  });

  it("keeps to the side it stepped to while that is nearly as near", () => {
    const words: Box[] = [[740, 420, 900, 470]];
    expect(laid([sign("a", 700, 500)], words).a).toMatchObject({ x: 682, y: 500 });
    const below = laid([sign("a", 700, 530)], [[600, 400, 800, 480]]).a;
    expect(laid([sign("a", 700, 500, { was: below.was })], words).a).toMatchObject({ x: 700, y: 530 });
  });

  it("finds that step anew from the words: a place come back has its sign exactly where it was", () => {
    const words: Box[] = [[600, 420, 800, 445]];
    const first = laid([sign("a", 700, 500)], words).a;
    const moved = laid([sign("a", 700, 501, { was: first.was })], words).a;
    expect([moved.x, moved.y]).toEqual([first.x, first.y]);
  });

  it("gives way to the sign with more to say: the chosen place, then a building site", () => {
    const { low, high } = laid([sign("high", 700, 495, { rank: 1 }), sign("low", 700, 500)]);
    expect(high).toMatchObject({ y: 495, shy: false });
    expect(low.y).toBeGreaterThan(500);
  });

  it("says what it says on a side with nothing in the way: over it, where that is clear", () => {
    expect(laid([sign("a", 700, 500)]).a.side).toBe("over");
    // Words over it: to the right. Words over and to the right: to the left. All three: under it.
    const over: Box = [600, 360, 800, 430];
    const right: Box = [765, 440, 1000, 490];
    const left: Box = [400, 440, 635, 490];
    expect(laid([sign("a", 700, 500)], [over]).a.side).toBe("right");
    expect(laid([sign("a", 700, 500)], [over, right]).a.side).toBe("left");
    expect(laid([sign("a", 700, 500)], [over, right, left]).a.side).toBe("under");
    expect(laid([sign("a", 700, 80)]).a.side).not.toBe("over");
  });
});
