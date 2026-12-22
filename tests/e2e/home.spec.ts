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
  await expect(page).toHaveTitle("Rupa | Theme Gallery");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Rupa | Theme Gallery");
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "Rupa");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const banner = page.getByRole("banner");
  await expect(banner.getByText("Rupa", { exact: true })).toBeVisible();
  const logo = banner.locator("img:visible");
  await expect(logo).toHaveCount(1);
  // The logo stays sharp at a multiple of 4 px.
  expect((await logo.boundingBox())!.width % 4).toBe(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(headline);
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
      const source = await page.getByRole("banner").locator("img:visible").evaluate((img: HTMLImageElement) => img.currentSrc);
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
  expect(await font("footer p")).toContain("Instrument Sans");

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

/** The lines the headline breaks into, as they are painted. */
async function headlineLines(page: Page) {
  return page.locator("h1").evaluate((heading) => {
    const lines = new Map<number, string[]>();
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + word.length);
        const top = Math.round(range.getBoundingClientRect().top);
        lines.set(top, [...(lines.get(top) ?? []), word]);
      }
    }
    return [...lines].sort(([a], [b]) => a - b).map(([, words]) => words.join(" "));
  });
}

// The widths to try within each size, and the lines the headline takes there.
const breaks: Record<string, { widths: number[]; lines: string[] }> = {
  laptop: { widths: [1024, 1280, 1440, 1920], lines: ["Try it on. Alter it.", "Take the pattern."] },
  tablet: { widths: [768, 820, 1023], lines: ["Try it on.", "Alter it.", "Take the pattern."] },
  phone: { widths: [320, 390, 767], lines: ["Try it on.", "Alter it.", "Take the", "pattern."] },
};

test("breaks the headline where the design says, and fits the width", async ({ page, viewport }, { project }) => {
  // As it is before any letter is let out; the let-out headline keeps these lines (gallery.spec.ts).
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const width of breaks[project.name].widths) {
    await page.setViewportSize({ width, height: viewport!.height });
    expect(await headlineLines(page), `at ${width}`).toEqual(breaks[project.name].lines);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width}`).toBeLessThanOrEqual(width);
  }
});

test("runs the body text to at most 65 characters a line", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const longest = await page.getByRole("contentinfo").getByRole("paragraph").evaluate((paragraph) => {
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
