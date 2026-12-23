import { readFileSync } from "node:fs";
import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";
import { oklchToHex, parseOklch } from "./colour.mts";
import { buildIcons } from "./icons.mts";

const black = oklchToHex(parseOklch("oklch(0.17 0.008 50)"));
const white = "#ebe7df";

let icons: Awaited<ReturnType<typeof buildIcons>>;
beforeAll(async () => {
  icons = await buildIcons();
});

async function pixel(png: Buffer, x: number, y: number) {
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  const at = (y * info.width + x) * info.channels;
  const hex = "#" + [...data.subarray(at, at + 3)].map((c) => c.toString(16).padStart(2, "0")).join("");
  return { hex, alpha: info.channels === 4 ? data[at + 3] : 255 };
}

/** The images inside an .ico file. */
function entries(ico: Buffer) {
  expect([ico.readUInt16LE(0), ico.readUInt16LE(2)]).toEqual([0, 1]);
  return Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
    const at = 6 + i * 16;
    const length = ico.readUInt32LE(at + 8);
    const offset = ico.readUInt32LE(at + 12);
    return { size: ico.readUInt8(at), png: ico.subarray(offset, offset + length) };
  });
}

describe("icons made from the logo files", () => {
  it("draws the SVG favicon: the white logo, unchanged, on a black square with 20% corners", () => {
    const svg = icons["src/app/icon.svg"].toString();
    expect(svg).toContain('viewBox="0 0 1600 1600"');
    expect(svg).toContain(`<rect width="1600" height="1600" rx="320" fill="${black}"/>`);
    const logo = readFileSync("src/assets/rupa_white.svg", "utf8");
    expect(svg).toContain(logo.match(/<svg\b[^>]*>([\s\S]*)<\/svg>/)![1].trim());
  });

  it("packs 16, 32, and 48 px into favicon.ico, with the corners cut away", async () => {
    const images = entries(icons["src/app/favicon.ico"]);
    expect(images.map((image) => image.size)).toEqual([16, 32, 48]);
    for (const { size, png } of images) {
      expect(await sharp(png).metadata()).toMatchObject({ width: size, height: size, format: "png" });
      expect((await pixel(png, 0, 0)).alpha).toBeLessThan(64);
      expect((await pixel(png, size / 2, 1)).hex).toBe(black);
    }
  });

  it("makes the iOS icon opaque, black to the edges, with the white logo", async () => {
    const png = icons["src/app/apple-icon.png"];
    expect(await sharp(png).metadata()).toMatchObject({ width: 180, height: 180, hasAlpha: false });
    expect((await pixel(png, 0, 0)).hex).toBe(black);
    // The logo is 112 px at 34: its bottom-left block is filled, the cell to its right is not.
    expect((await pixel(png, 48, 132)).hex).toBe(white);
    expect((await pixel(png, 90, 132)).hex).toBe(black);
  });

  it("makes the link preview 1200 by 630, black with the white logo in the middle", async () => {
    const png = icons["src/app/(shell)/opengraph-image.png"];
    expect(await sharp(png).metadata()).toMatchObject({ width: 1200, height: 630 });
    expect((await pixel(png, 0, 0)).hex).toBe(black);
    expect((await pixel(png, 480, 435)).hex).toBe(white);
    expect((await pixel(png, 600, 435)).hex).toBe(black);
  });

  it("matches the committed files, so a replaced logo cannot go unnoticed", async () => {
    const raw = async (png: Buffer) => [...(await sharp(png).raw().toBuffer())];
    const images = (path: string, file: Buffer) =>
      path.endsWith(".ico") ? entries(file).map((entry) => entry.png) : [file];
    for (const [path, fresh] of Object.entries(icons)) {
      const committed = readFileSync(path);
      if (path.endsWith(".svg")) {
        expect(committed.toString(), path).toBe(fresh.toString());
        continue;
      }
      const [then, now] = [images(path, committed), images(path, fresh)];
      expect(then.length, path).toBe(now.length);
      for (const [i, png] of now.entries()) {
        const [a, b] = [await raw(then[i]), await raw(png)];
        expect(a.length, path).toBe(b.length);
        // A step of rounding between two processors is not a changed icon.
        const furthest = a.reduce((most, channel, j) => Math.max(most, Math.abs(channel - b[j])), 0);
        expect(furthest, path).toBeLessThanOrEqual(2);
      }
    }
  });
});
