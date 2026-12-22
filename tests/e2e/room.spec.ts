// The fitting room's alterations and the fitting it keeps (PRD, FR-08 to FR-16).
import { expect, test } from "@playwright/test";
import { hexToOklch } from "../../src/engine/colour";
import { defaultSettings, settingsToParams } from "../../src/engine/settings";
import { panelOf } from "../../src/shell/gallery/query";
import { themes } from "../../src/themes";
import { altered, aside, choose, dye, LISTS, NAMED, openRoom, radio, turnTo, wears } from "./room";

const [first] = themes;
const open = themes.find((theme) => !Object.keys(theme.locks).length)!;
const locked = themes.find((theme) => theme.locks.corners)!;
const panels = themes.map(panelOf);
const HEX = "#2266cc";

for (const theme of themes) {
  test(`${theme.name}: every setting reaches the frame at once, and all go back`, async ({ page }) => {
    await openRoom(page, `/themes/${theme.slug}`);
    const inside = page.frameLocator("iframe").locator("html");
    await inside.evaluate(() => void Object.assign(window, { marked: true }));

    const settings = altered(theme);
    for (const name of NAMED) if (!theme.locks[name]) await choose(page, name, settings[name]);
    if (!theme.locks.accent) {
      await dye(page, HEX);
      settings.accent = hexToOklch(HEX);
    }
    await wears(page, theme, settings);
    // Without a reload.
    expect(await inside.evaluate(() => (window as unknown as { marked?: boolean }).marked)).toBe(true);
    await expect(page).toHaveURL(`/themes/${theme.slug}?${settingsToParams(theme, settings)}`);

    await aside(page).getByRole("button", { name: "Reset all" }).click();
    await wears(page, theme, defaultSettings(theme));
    await expect(page).toHaveURL(`/themes/${theme.slug}`);
    expect(await page.evaluate((key) => localStorage.getItem(key), `rupa.fitting.${theme.slug}`)).toBeNull();
  });
}

test("a change does not lose the frame's place", async ({ page }) => {
  await openRoom(page, `/themes/${first.slug}`);
  await page.getByRole("button", { name: "App screen" }).click();
  await expect(page.locator(".curtain")).toHaveAttribute("data-drawn", "");
  const inside = page.frameLocator("iframe").locator("html");
  await expect.poll(() => inside.evaluate((root) => root.scrollHeight - window.innerHeight)).toBeGreaterThan(100);
  await inside.evaluate(() => window.scrollTo({ top: 100, behavior: "instant" }));
  await choose(page, "base", first.baseTones[1].id);
  await wears(page, first, { ...defaultSettings(first), base: first.baseTones[1].id });
  expect(await inside.evaluate(() => window.scrollY)).toBe(100);
});

test("one setting goes back on its own, and its mark is brushed off", async ({ page }) => {
  await openRoom(page, `/themes/${open.slug}`);
  await choose(page, "corners", open.corners[1].id);
  await choose(page, "density", open.densities[1].id);
  await turnTo(page, "corners");
  const corners = page.locator("#setting-corners");
  await expect(corners.locator(".alter-mark")).toBeVisible();
  await corners.getByRole("button", { name: "Reset corners" }).click();
  await expect(corners.locator(".alter-mark")).toHaveCount(0);
  await wears(page, open, { ...defaultSettings(open), density: open.densities[1].id });
});

test("a lock is seen, says why, and holds", async ({ page }) => {
  await openRoom(page, `/themes/${locked.slug}`);
  await turnTo(page, "corners");
  const setting = page.locator("#setting-corners");
  await expect(setting.getByText(locked.locks.corners!)).toBeVisible();
  await expect(setting.locator(".lock-seam .cross-stitch")).toBeVisible();
  const sewn = setting.locator(".sewn-shut");
  await expect(sewn).toBeHidden();
  const other = radio(page, "corners", locked.corners[1].id);
  await expect(other).toHaveAttribute("aria-disabled", "true");
  await other.click({ force: true });
  await expect(other).not.toBeChecked();
  await expect(setting.locator(".lock-seam")).toHaveAttribute("data-tug", "");
  // Sewn across what was pressed, saying so, and the reason lit above it.
  await expect(sewn).toBeVisible();
  await expect(sewn).toHaveText("Sewn shut");
  const over = (await sewn.boundingBox())!;
  const pressed = (await other.locator("..").boundingBox())!;
  expect(over.y).toBeLessThanOrEqual(pressed.y + pressed.height / 2);
  expect(over.y + over.height).toBeGreaterThanOrEqual(pressed.y + pressed.height / 2);
  const reason = setting.locator(".lock-reason-words");
  await expect.poll(() => reason.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  await expect(reason).toBeInViewport();
  // Then it is as it was, and a second try answers again.
  await expect(sewn).toBeHidden({ timeout: 6000 });
  await other.click({ force: true });
  await expect(sewn).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Corners is locked" })).toBeAttached();
  await wears(page, locked, defaultSettings(locked));
});

test("the fitting is kept, marked on the rail, and worn again on return", async ({ page }) => {
  await openRoom(page, `/themes/${open.slug}`);
  await choose(page, "type", open.types[1].id);
  await page.goto("/");
  const panel = page.getByRole("list", { name: "Themes" }).locator(`[data-slug="${open.slug}"]`);
  await expect(panel.getByText("Altered")).toBeAttached();

  await openRoom(page, `/themes/${open.slug}`);
  await wears(page, open, { ...defaultSettings(open), type: open.types[1].id });
  await expect(page).toHaveURL(`/themes/${open.slug}?type=${open.types[1].id}`);
});

test("an address that carries a fitting wins over what is kept, and leaves it kept", async ({ page }) => {
  await openRoom(page, `/themes/${open.slug}`);
  await choose(page, "base", open.baseTones[1].id);
  await openRoom(page, `/themes/${open.slug}?density=${open.densities[1].id}`);
  await wears(page, open, { ...defaultSettings(open), density: open.densities[1].id });
  await openRoom(page, `/themes/${open.slug}`);
  await wears(page, open, { ...defaultSettings(open), base: open.baseTones[1].id });
});

test("Copy link gives an address that opens the same fitting for someone else", async ({ page, context, browser }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openRoom(page, `/themes/${open.slug}`);
  await choose(page, "motion", open.motions[1].id);
  await dye(page, HEX);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Link copied" })).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const other = await browser.newContext();
  const theirs = await other.newPage();
  await theirs.goto(link);
  await wears(theirs, open, { ...defaultSettings(open), motion: open.motions[1].id, accent: hexToOklch(HEX) });
  await other.close();
});

test("what an address or the storage holds that was not offered falls back in silence", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("dialog", () => errors.push("a dialog opened"));
  const hostile = "%22%3E%3Cimg%20src=x%20onerror=alert(1)%3E";
  await openRoom(page, `/themes/${open.slug}?accent=red;}&base=${hostile}&type=__proto__&corners=constructor&density=&motion=${"a".repeat(2000)}`);
  await wears(page, open, defaultSettings(open));
  await expect(page).toHaveURL(`/themes/${open.slug}`);

  for (const kept of ["not json", "null", '{"accent":"<script>","base":{"toString":1},"__proto__":{"type":"x"}}', '{"accent":[1e999,0,0]}']) {
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [`rupa.fitting.${open.slug}`, kept]);
    await openRoom(page, `/themes/${open.slug}`);
    await wears(page, open, defaultSettings(open));
  }
  await page.evaluate(() => sessionStorage.setItem("rupa.left", '{"search":"?mood=<img src=x onerror=alert(1)>","top":"9e9"}'));
  await openRoom(page, `/themes/${open.slug}`);
  await expect(page.getByRole("link", { name: "Back to the rail" })).toHaveAttribute("href", "/");
  expect(errors).toEqual([]);
});

test("the frame switches to phone width and opens at full size in a tab of its own", async ({ page, viewport }) => {
  await openRoom(page, `/themes/${open.slug}`);
  const inside = () => page.frameLocator("iframe").locator("html").evaluate(() => window.innerWidth);
  await page.getByRole("button", { name: "Phone width" }).click();
  await expect.poll(inside).toBeLessThanOrEqual(Math.min(390, viewport!.width));
  await page.getByRole("button", { name: "Laptop width" }).click();
  await expect.poll(inside).toBe(1440);

  await choose(page, "base", open.baseTones[1].id);
  const full = page.getByRole("link", { name: "Open full size in a new tab" });
  await expect(full).toHaveAttribute("href", `/frame/${open.slug}/landing?base=${open.baseTones[1].id}`);
  await expect(full).toHaveAttribute("target", "_blank");
});

test("leads to the previous and the next theme within the search and filters, and back to them", async ({ page }) => {
  const mood = panels.find((panel) => panels.filter((other) => other.mood === panel.mood).length > 1)?.mood;
  const found = mood ? panels.filter((panel) => panel.mood === mood) : panels;
  const search = mood ? `?mood=${mood}` : "";
  await page.goto(`/${search}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("list", { name: "Themes" }).getByRole("link", { name: new RegExp(`^${found[0].name} `) }).press("Enter");
  await expect(page).toHaveURL(`/themes/${found[0].slug}`);

  await page.getByRole("link", { name: `Next theme: ${found[1].name}` }).click();
  await expect(page).toHaveURL(`/themes/${found[1].slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(found[1].name);
  await page.getByRole("link", { name: `Previous theme: ${found[0].name}` }).click();
  await expect(page).toHaveURL(`/themes/${found[0].slug}`);
  await page.getByRole("link", { name: `Previous theme: ${found[found.length - 1].name}` }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(found[found.length - 1].name);

  await page.getByRole("link", { name: "Back to the rail" }).click();
  await expect(page).toHaveURL(`/${search}`);
});

test("leads back to the place the visitor left", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Wall" }).click();
  // Once the clothes hang: measured on the way, the place would be another by the time it is left.
  await page.waitForTimeout(1000);
  const last = themes[themes.length - 1];
  const link = page.getByRole("list", { name: "Themes" }).getByRole("link", { name: new RegExp(`^${last.name} `) });
  await link.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  await link.press("Enter");
  await expect(page).toHaveURL(`/themes/${last.slug}`);
  await page.getByRole("link", { name: "Back to the rail" }).click();
  await expect(link).toBeInViewport();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before);
  await expect(page.locator(".hung[data-lifted]")).toHaveCount(0);
});

test("names its theme to whoever a link is sent to", async ({ page }) => {
  for (const theme of themes) {
    await page.goto(`/themes/${theme.slug}`);
    const card = (property: string) => page.locator(`meta[property="og:${property}"]`);
    await expect(card("title")).toHaveAttribute("content", `${theme.name} | Rupa`);
    await expect(card("description")).toHaveAttribute("content", new RegExp(`^${theme.name}: `));
    await expect(card("image")).toHaveAttribute("content", /opengraph-image/);
  }
});

test("says the accent stays readable, and gives the figures to who asks", async ({ page }) => {
  await openRoom(page, `/themes/${open.slug}`);
  await turnTo(page, "accent");
  const said = page.locator("#setting-accent .readable");
  await expect(said.getByText("Your accent stays readable")).toBeVisible();
  await expect(said.getByText("4.5:1", { exact: false })).toBeHidden();
  await said.getByText("Figures").click();
  await expect(said.locator("p")).toHaveText(/^Words on the button \d+\.\d:1, the accent as text \d+\.\d:1\./);
});

test("keeps its foot low: the main button over it, three in a row, and two settings whole in a low window", async ({ page }, { project }) => {
  test.skip(project.name !== "laptop", "the foot beside the frame");
  await page.setViewportSize({ width: 1366, height: 768 });
  await openRoom(page, `/themes/${open.slug}`);
  const box = async (selector: string) => (await page.locator(`.alterations ${selector}`).boundingBox())!;
  const [main, read, download, link] = await Promise.all([".copy-button", ".take-read", ".take-download", ".take-link"].map(box));
  expect([download.y, link.y]).toEqual([read.y, read.y]);
  expect(read.y).toBeGreaterThan(main.y + main.height);
  expect(main.width).toBeGreaterThan((link.x + link.width - read.x) * 0.98);
  const body = await box(".alterations-body");
  for (const name of ["accent", "base"]) {
    const setting = await box(`#setting-${name}`);
    expect(setting.y + setting.height, name).toBeLessThanOrEqual(body.y + body.height + 1);
  }
});

test("keeps the head of the alterations in sight on a low window", async ({ page }, { project }) => {
  test.skip(project.name === "laptop", "beside the frame there");
  // A phone on its side, and a laptop's page zoomed to twice its size.
  for (const [width, height] of [[844, 390], [720, 450], [640, 400]]) {
    await page.setViewportSize({ width, height });
    await openRoom(page, `/themes/${open.slug}`);
    const head = (await aside(page).boundingBox())!;
    expect(height - head.y, `${width}x${height}`).toBeGreaterThanOrEqual(40);
  }
});

test("shows what each setting does, not only its name", async ({ page }) => {
  await openRoom(page, `/themes/${open.slug}`);
  for (const name of NAMED) {
    await turnTo(page, name);
    const options = open[LISTS[name]];
    await expect(page.locator(`#setting-${name} input[type="radio"]`)).toHaveCount(options.length);
  }
  await turnTo(page, "corners");
  const radius = (i: number) => page.locator("#setting-corners .corner").nth(i).evaluate((corner) => getComputedStyle(corner).borderTopLeftRadius);
  expect(new Set(await Promise.all(open.corners.map((_, i) => radius(i)))).size).toBe(open.corners.length);
});
