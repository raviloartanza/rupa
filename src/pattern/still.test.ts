// How a prompt has the still photographed (frame/stills.mjs) and laid under the scene
// (content/prompt/still.md). It is
// laid with `object-fit: cover`: whatever a screen does not show of the picture chosen for it is cut
// from the object, and the picture is enlarged by as much.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const text = readFileSync(new URL("../../content/prompt/still.md", import.meta.url), "utf8");
const script = readFileSync(new URL("../frame/stills.mjs", import.meta.url), "utf8");
/** The pictures the script takes, by name: the window of each. */
const taken = Object.fromEntries([...script.matchAll(/\["(still-\w+)", (\d+), (\d+), [\d.]+\]/g)].map(([, name, width, height]) => [name, [Number(width), Number(height)]]));
/** Which picture a screen of this size is given: the first source whose media query holds, else the image. */
function chosen(width: number, height: number) {
  const holds = (media: string) =>
    [...media.matchAll(/\((min|max)-aspect-ratio: (\d+)\/(\d+)\)/g)].every(([, bound, over, under]) =>
      bound === "max" ? width / height <= Number(over) / Number(under) : width / height >= Number(over) / Number(under),
    );
  const source = [...text.matchAll(/<source media="([^"]+)" srcset="\/(still-\w+)\.webp">/g)].find(([, media]) => holds(media));
  return source?.[2] ?? /<img src="\/(still-\w+)\.webp"/.exec(text)![1];
}

describe("the still", () => {
  it.each([
    ["a laptop", 1440, 900],
    ["a tablet on its side", 1180, 820],
    ["an upright tablet", 820, 1180],
    ["a small upright tablet", 768, 1024],
    ["a phone", 390, 844],
  ])("shows nearly all of its picture on %s", (_, width, height) => {
    const [across, down] = taken[chosen(width, height)];
    const scale = Math.max(width / across, height / down);
    expect(1 - (width * height) / (across * down * scale * scale)).toBeLessThan(0.15);
  });
});

// On a tall screen the object is framed high: what a screen of another shape cuts must be the foot
// of the picture. On a wide one it stays centred, as the scene frames it.
it("lays Object Stage's still by its top on a tall screen", () => {
  const recipes = readFileSync(new URL("../themes/object-stage/recipes.css", import.meta.url), "utf8");
  expect(recipes).toMatch(/@media \(max-aspect-ratio: 4\/5\) \{[^@]*\.still img \{ object-position: top; \}/);
  expect(recipes.slice(0, recipes.indexOf("@media (max-aspect-ratio: 4/5) {"))).not.toContain("object-position");
});
