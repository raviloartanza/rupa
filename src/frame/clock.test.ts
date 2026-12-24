import { afterEach, describe, expect, it, vi } from "vitest";
import { heldClock } from "./clock";

/** What the clock does to an animation, and nothing more. */
const animation = () => ({ pause: vi.fn(), currentTime: null as number | null });

afterEach(() => vi.unstubAllGlobals());

describe("the held clock", () => {
  const running: ReturnType<typeof animation>[] = [];
  const clock = () => {
    running.length = 0;
    vi.stubGlobal("document", { getAnimations: () => running });
    return heldClock(() => []);
  };

  it("counts what was there at the start from the start, and draws it at the moment asked for", () => {
    const held = clock();
    running.push(animation());
    held.seek(0);
    held.seek(2);
    expect(running[0].currentTime).toBe(2000);
  });

  // A value that moves in every frame starts a new transition in every frame: counted from
  // the frame it is first seen in, none would ever leave its start.
  it("counts what began since from the moment drawn before", () => {
    const held = clock();
    held.seek(0);
    held.seek(1);
    const later = animation();
    running.push(later);
    held.seek(1.25);
    expect(later.currentTime).toBe(250);
    held.seek(2);
    expect(later.currentTime).toBe(1000);
  });
});
