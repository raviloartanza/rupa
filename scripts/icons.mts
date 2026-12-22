// Makes every icon from the logo file, so a replaced logo renews them all: npm run icons
// The white logo sits on loden, in its Day value, read from the shell's tokens.
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { oklchToHex, parseOklch } from "./colour.mts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

function background(): string {
  const day = read("src/shell/tokens.css").match(/--color-loden:\s*light-dark\((oklch\([^)]*\))/);
  if (!day) throw new Error("src/shell/tokens.css has no --color-loden");
  return oklchToHex(parseOklch(day[1]));
}

/** The logo's shapes, untouched, as a square of the given size at x and y. */
function logo(x: number, y: number, size: number): string {
  const [, attributes, shapes] = read("src/assets/rupa_white.svg").match(/<svg\b([^>]*)>([\s\S]*)<\/svg>/)!;
  const viewBox = attributes.match(/viewBox="([^"]+)"/)![1];
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${viewBox}" fill="none">${shapes.trim()}</svg>`;
}

/** A rounded square with 20% corners; the logo's 75% of it is 12 px, sharp, at 16 px. */
function favicon(size?: number): string {
  const dimensions = size ? ` width="${size}" height="${size}"` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg"${dimensions} viewBox="0 0 1600 1600">` +
    `<rect width="1600" height="1600" rx="320" fill="${background()}"/>${logo(200, 200, 1200)}</svg>\n`
  );
}

/** An opaque PNG: the background edge to edge, the logo in the middle. */
function tile(width: number, height: number, size: number): Promise<Buffer> {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    `<rect width="${width}" height="${height}" fill="${background()}"/>` +
    `${logo(Math.floor((width - size) / 2), Math.floor((height - size) / 2), size)}</svg>`;
  return sharp(Buffer.from(svg)).flatten({ background: background() }).png().toBuffer();
}

/** An .ico file: a directory of the sizes, then each image as a PNG. */
async function ico(sizes: number[]): Promise<Buffer> {
  const images = await Promise.all(sizes.map((size) => sharp(Buffer.from(favicon(size))).png().toBuffer()));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2); // an icon
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  for (const [i, image] of images.entries()) {
    const at = 6 + 16 * i;
    header.writeUInt8(sizes[i], at); // width
    header.writeUInt8(sizes[i], at + 1); // height
    header.writeUInt16LE(1, at + 4); // planes
    header.writeUInt16LE(32, at + 6); // bits per pixel
    header.writeUInt32LE(image.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += image.length;
  }
  return Buffer.concat([header, ...images]);
}

/** Every icon, by the path where Next.js looks for it. */
export async function buildIcons() {
  return {
    "src/app/icon.svg": Buffer.from(favicon()),
    "src/app/favicon.ico": await ico([16, 32, 48]),
    "src/app/apple-icon.png": await tile(180, 180, 112),
    "src/app/(shell)/opengraph-image.png": await tile(1200, 630, 320),
  };
}

if (import.meta.main) {
  for (const [path, file] of Object.entries(await buildIcons())) {
    writeFileSync(new URL(`../${path}`, import.meta.url), file);
  }
}
