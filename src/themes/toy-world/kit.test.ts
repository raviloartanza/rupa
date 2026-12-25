import { afterEach, describe, expect, it, vi } from "vitest";
import { stage as typed } from "./scene.js";

/* eslint-disable @typescript-eslint/no-explicit-any -- the kit comes from a plain module and has no types. */

// The module's own types are those of its example world.
const stage = typed as unknown as (world: any) => any;

afterEach(() => vi.unstubAllGlobals());

describe("a world of one's own", () => {
  it("builds what moves from the kit as it does what stands", async () => {
    vi.stubGlobal("requestAnimationFrame", (next: () => void) => setTimeout(next));
    const all = (kit: any) => (o: any) => {
      kit.tree(o);
      kit.pine(o);
      kit.house(o);
      kit.tower(o);
      kit.lamp(o);
      kit.rock(o);
      kit.boat(o, kit.TINT.ROOF, kit.TINT.SNOW);
      kit.figure(o, kit.TINT.GOLD, kit.TINT.ROOF);
    };
    const world = (kit: any) => ({
      places: {
        yard: {
          at: [0, 0],
          flag: [0, 0],
          build: (_: unknown, __: unknown, actors: any) => void actors(all(kit), 2),
        },
      },
      seas: [],
      hills: [],
      routes: [],
      rail: [60, 14],
      around: () => [],
      movers: () => [{ build: all(kit), count: 1, shadow: 0.3, pose: () => new kit.THREE.Matrix4() }],
    });
    await expect(stage(world).build()).resolves.toBeUndefined();
  }, 30_000);

  it("lets a place that takes long hand the browser its turn", async () => {
    vi.stubGlobal("requestAnimationFrame", (next: () => void) => setTimeout(next));
    const act = () => {};
    const world = (kit: any) => ({
      places: {
        yard: {
          at: [0, 0],
          flag: [0, 0],
          build: async () => {
            await kit.breathe();
            return act;
          },
        },
      },
      seas: [],
      hills: [],
      routes: [],
      rail: [60, 14],
      around: () => [],
    });
    const set = stage(world);
    await set.build();
    expect(set.acts).toEqual([["yard", act]]);
  }, 30_000);

  it("leaves what has no ink out of the outline's pass, and spends few triangles on what is pixels large", async () => {
    vi.stubGlobal("requestAnimationFrame", (next: () => void) => setTimeout(next));
    let sizes: number[] = [];
    const world = (kit: any) => ({
      places: {
        yard: {
          at: [0, 0],
          flag: [0, 0],
          build: (at: any) => {
            const o = at(0, 0);
            o(kit.box(1, 1, 1), kit.TINT.INK, 0, 2, 0, { ink: 0 });
            o(kit.box(1, 1, 1), kit.TINT.WALL, 0, 0, 0);
            sizes = [kit.ball(0.022).attributes.position.count / 3, kit.drum(0.36, 0.46, 0.02, 8).index.count / 3];
          },
        },
      },
      seas: [],
      hills: [],
      routes: [],
      rail: [60, 14],
      around: () => [],
    });
    const set = stage(world);
    await set.build();
    const [body, line] = set.places.yard.group.children;
    expect(line.geometry.drawRange.count).toBe(body.geometry.index.count / 2);
    expect(body.geometry.drawRange.count).toBe(Infinity);
    // An eye is eight faces, and a pine's tier closes in one point.
    expect(sizes).toEqual([8, 64]);
  }, 30_000);
});
