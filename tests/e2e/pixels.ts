import type { Locator } from "@playwright/test";
import sharp from "sharp";

/** The relative luminance of every pixel of a picture (WCAG 2). */
async function luminances(picture: Buffer): Promise<number[]> {
  const { data, info } = await sharp(picture).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const linear = (value: number) => (value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4);
  return Array.from({ length: info.width * info.height }, (_, i) => 0.2126 * linear(data[i * 3]) + 0.7152 * linear(data[i * 3 + 1]) + 0.0722 * linear(data[i * 3 + 2]));
}

/**
 * How many pixels of a box, and a little around it, a change turns into a colour 3:1 or more
 * from the one before. A state or a level told only by a fainter colour changes none.
 */
export async function toldApart(target: Locator, change: () => Promise<unknown>): Promise<number> {
  await target.scrollIntoViewIfNeeded();
  const page = target.page();
  const box = (await target.boundingBox())!;
  const around = { x: Math.max(0, box.x - 4), y: Math.max(0, box.y - 4), width: box.width + 8, height: box.height + 8 };
  const shot = async () => luminances(await page.screenshot({ clip: around, animations: "disabled", scale: "css" }));
  const before = await shot();
  await change();
  const after = await shot();
  return before.filter((one, i) => (Math.max(one, after[i]) + 0.05) / (Math.min(one, after[i]) + 0.05) >= 3).length;
}
