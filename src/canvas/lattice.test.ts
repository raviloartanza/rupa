import { describe, expect, it } from "vitest";
import { lattice } from "./lattice";

/** The six slabs that touch one, in a lattice whose rows are each shifted by part of a column. */
const beside = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [-1, 1],
  [0, -1],
  [1, -1],
] as const;

function window(count: number, reach = 20) {
  const places: { column: number; row: number; theme: number }[] = [];
  for (let row = -reach; row <= reach; row++) {
    for (let column = -reach; column <= reach; column++) places.push({ column, row, theme: lattice(column, row, count) });
  }
  return places;
}

describe("lattice", () => {
  it("opens on the first theme", () => {
    for (const count of [1, 2, 3, 15]) expect(lattice(0, 0, count)).toBe(0);
  });

  it("names a theme that exists, however far the place is, in both directions", () => {
    for (const count of [1, 2, 3, 15]) {
      for (const [column, row] of [
        [1_000_003, -999_999],
        [-1_000_003, 999_999],
        [-1, -1],
      ]) {
        const theme = lattice(column, row, count);
        expect(Number.isInteger(theme)).toBe(true);
        expect(theme).toBeGreaterThanOrEqual(0);
        expect(theme).toBeLessThan(count);
      }
    }
  });

  it("shows the same theme at the same place", () => {
    expect(lattice(7, -4, 15)).toBe(lattice(7, -4, 15));
  });

  it("never puts a theme beside itself, from three themes on", () => {
    // Gathered and judged once: an assertion at each of so many places takes seconds.
    const twins: string[] = [];
    for (let count = 3; count <= 30; count++) {
      for (const { column, row, theme } of window(count, 12)) {
        for (const [dc, dr] of beside) if (lattice(column + dc, row + dr, count) === theme) twins.push(`${count} themes at ${column},${row}`);
      }
    }
    expect(twins).toEqual([]);
  });

  it("alternates two themes along a row and from a row to the one straight above it", () => {
    for (const { column, row, theme } of window(2, 6)) {
      expect(lattice(column + 1, row, 2)).not.toBe(theme);
      expect(lattice(column, row + 1, 2)).not.toBe(theme);
    }
  });

  it("is the one theme everywhere when there is one", () => {
    expect(new Set(window(1, 4).map((place) => place.theme))).toEqual(new Set([0]));
  });

  it("shows every theme", () => {
    for (const count of [2, 3, 15]) expect(new Set(window(count).map((place) => place.theme)).size).toBe(count);
  });

  it("keeps fifteen themes apart: none twice among a slab and its neighbours two deep", () => {
    for (const { column, row } of window(15, 6)) {
      const near: number[] = [];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) near.push(lattice(column + dc, row + dr, 15));
      expect(new Set(near).size, `at ${column},${row}`).toBe(near.length);
    }
  });
});
