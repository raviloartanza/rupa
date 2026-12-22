import { expect, test, type Page } from "@playwright/test";

const headline = "Try it on. Alter it. Take the pattern.";

/** A computed colour as red, green, blue, whatever form the browser reports it in. */
async function rgb(page: Page, property: "color" | "backgroundColor") {
  return page.evaluate((property) => {
    const context = document.createElement("canvas").getContext("2d")!;
    context.fillStyle = getComputedStyle(document.body)[property];
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, property);
}

const black = [18, 14, 12];
const white = [235, 231, 223];

test("shows the logo, the name, the headline, and what Rupa is", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Rupa");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const banner = page.getByRole("banner");
  await expect(banner.getByText("Rupa", { exact: true })).toBeVisible();
  await expect(banner.locator("img")).toBeVisible();
  // The logo stays sharp at a multiple of 4 px.
  expect((await banner.locator("img").boundingBox())!.width % 4).toBe(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(headline);
  await expect(page.getByRole("main").getByRole("paragraph")).toContainText("coding agent");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /coding agent/);
});

for (const [mode, colorScheme, ground, ink, logo] of [
  ["Day", "light", white, black, "rupa_black"],
  ["Evening", "dark", black, white, "rupa_white"],
] as const) {
  test.describe(mode, () => {
    test.use({ colorScheme });

    test("follows the system", async ({ page }) => {
      await page.goto("/");
      expect(await rgb(page, "backgroundColor")).toEqual(ground);
      expect(await rgb(page, "color")).toEqual(ink);
      const source = await page.getByRole("banner").locator("img").evaluate((img: HTMLImageElement) => img.currentSrc);
      expect(source).toContain(logo);
    });
  });
}

test("sets its text in the four typefaces, self-hosted", async ({ page }) => {
  await page.goto("/");
  const font = (selector: string) =>
    page.locator(selector).first().evaluate((element) => getComputedStyle(element).fontFamily);
  expect(await font("header span")).toContain("Antonio");
  expect(await font("h1")).toContain("Anybody");
  expect(await font("main p")).toContain("Instrument Sans");

  const faces = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].map(({ family, stretch, status }) => ({ family, stretch, status }));
  });
  const loaded = faces.filter((face) => face.status === "loaded").map((face) => face.family);
  expect(loaded).toEqual(expect.arrayContaining(["Antonio", "Anybody", "Instrument Sans"]));
  // The two faces that are let out and taken in carry their width axis.
  expect(faces.find((face) => face.family === "Anybody")?.stretch).toBe("50% 150%");
  expect(faces.find((face) => face.family === "Martian Mono")?.stretch).toBe("75% 112.5%");
});

test("asks no other party for anything, and logs no error", async ({ page, baseURL }) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/", { waitUntil: "networkidle" });
  expect(requests.filter((url) => !url.startsWith(baseURL!) && !url.startsWith("data:"))).toEqual([]);
  expect(errors).toEqual([]);
});

test("fits the width, down to 320 px, with display lines of at most 14 characters", async ({ page, viewport }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [viewport!.width, 320]) {
    await page.setViewportSize({ width, height: viewport!.height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const lines = await page.locator("h1 > span").evaluateAll((spans) =>
      spans.map((span) => ({
        characters: span.textContent!.length,
        rows: Math.round(span.getBoundingClientRect().height / parseFloat(getComputedStyle(span).lineHeight)),
      })),
    );
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line.characters).toBeLessThanOrEqual(14);
      expect(line.rows).toBe(1);
    }
  }
});

test("runs the body text to at most 65 characters a line", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const longest = await page.getByRole("main").getByRole("paragraph").evaluate((paragraph) => {
    const text = paragraph.firstChild as Text;
    const range = document.createRange();
    const lines = new Map<number, string>();
    for (let i = 0; i < text.length; i++) {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const top = Math.round(range.getBoundingClientRect().top);
      lines.set(top, (lines.get(top) ?? "") + text.data[i]);
    }
    return Math.max(...[...lines.values()].map((line) => line.trim().length));
  });
  expect(longest).toBeLessThanOrEqual(65);
});
