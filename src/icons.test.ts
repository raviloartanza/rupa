// The family of DESIGN.md (Icons): what every one of them holds to.
import { describe, expect, it } from "vitest";
import { FRAME, ICONS, pathsOf, svgOf, type IconName } from "./icons";

const FAMILY: IconName[] = ["search", "close", "pick", "how", "play", "pause", "sun", "moon", "screen", "back", "arrow", "components", "reset", "copy", "copied", "download", "plus", "pencil"];

/** Where a path goes: its commands, and every place it passes. */
function walk(d: string) {
  const parts = d.match(/[a-zA-Z]|-?\d*\.?\d+/g)!;
  const commands: string[] = [];
  const places: [number, number][] = [];
  let command = "";
  let [x, y, fromX, fromY] = [0, 0, 0, 0];
  for (let at = 0; at < parts.length; ) {
    if (/[a-zA-Z]/.test(parts[at])) {
      command = parts[at++];
      commands.push(command);
      if (command.toLowerCase() === "z") [x, y] = [fromX, fromY];
      continue;
    }
    const relative = command === command.toLowerCase();
    const next = () => Number(parts[at++]);
    if (command.toLowerCase() === "h") x = (relative ? x : 0) + next();
    else if (command.toLowerCase() === "v") y = (relative ? y : 0) + next();
    else [x, y] = [(relative ? x : 0) + next(), (relative ? y : 0) + next()];
    if (command.toLowerCase() === "m") [fromX, fromY, command] = [x, y, relative ? "l" : "L"];
    places.push([x, y]);
  }
  return { commands, places };
}

describe("the icons", () => {
  it("are the family the design names", () => {
    expect(Object.keys(ICONS).sort()).toEqual([...FAMILY].sort());
  });

  it("are drawn with straight lines only: what is round in the world is an octagon", () => {
    for (const [name, parts] of Object.entries(ICONS))
      for (const { d } of parts) expect(walk(d).commands.filter((command) => !/^[mlhvz]$/i.test(command)), name).toEqual([]);
  });

  it("stay within a grid of 24", () => {
    for (const [name, parts] of Object.entries(ICONS))
      for (const { d } of parts) expect(walk(d).places.filter(([x, y]) => x < 0 || y < 0 || x > 24 || y > 24), name).toEqual([]);
  });

  it("have at most one solid block each", () => {
    for (const [name, parts] of Object.entries(ICONS)) expect(parts.filter((part) => part.solid).length, name).toBeLessThanOrEqual(1);
  });

  it("turn no corner of a single stroke by less than 45 degrees short of straight", () => {
    // A stroked corner of a right angle or sharper is cut: lines meet at 135 degrees or go their own ways.
    for (const [name, parts] of Object.entries(ICONS))
      for (const part of parts.filter((part) => !part.solid)) {
        for (const piece of part.d.split(/(?=[Mm])/)) {
          const { places } = walk(piece.startsWith("m") ? `M${piece.slice(1)}` : piece);
          if (/z\s*$/i.test(piece)) places.push(places[0], places[1]);
          for (let at = 2; at < places.length; at++) {
            const [a, b, c] = [places[at - 2], places[at - 1], places[at]];
            const turn = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
            expect(Math.min(turn, 2 * Math.PI - turn), `${name} at ${b}`).toBeLessThanOrEqual(Math.PI / 4 + 0.01);
          }
        }
      }
  });

  it("are one stroke of 2 px, butt ends and mitred corners, in the colour of what holds them", () => {
    expect(FRAME).toMatchObject({ viewBox: "0 0 24 24", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "butt", "stroke-linejoin": "miter", fill: "none", "aria-hidden": "true" });
  });

  it("fill their solid block, and stroke the rest", () => {
    const [solid] = pathsOf("pencil");
    expect(solid).toMatchObject({ fill: "currentColor", stroke: "none" });
    expect(pathsOf("plus")[0]).not.toHaveProperty("fill");
  });

  it("are the same drawing as a string, for what is not a component", () => {
    const svg = svgOf("pencil", 14);
    expect(svg).toMatch(/^<svg width="14" height="14" viewBox="0 0 24 24" [^>]*data-icon="pencil">/);
    expect(svg).toContain(`d="${ICONS.pencil[0].d}" fill="currentColor"`);
    expect(svg.endsWith("</svg>")).toBe(true);
  });
});
