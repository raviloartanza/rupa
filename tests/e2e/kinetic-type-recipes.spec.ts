// Kinetic Type's recipes where a stranger's project puts them, not only where its own page does:
// a menu in a bar, an avatar in a list, a control on a coloured field.
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./frame-page";

const shown = "[data-poster] [data-view]:not([data-off]):not([inert])";

test.beforeEach(async ({ page }) => {
  await page.goto("/frame/kinetic-type");
  await ready(page);
});

/** Puts markup into a place of the page, as a project would, and hands back its first element. */
async function put(page: Page, holder: string, markup: string) {
  await page.locator(holder).first().evaluate((element, html) => element.insertAdjacentHTML("afterbegin", html), markup);
  return page.locator(`${holder} > :first-child`).first();
}

const style = (page: Page, selector: string, property: string) =>
  page.locator(selector).first().evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

test("a sheet in sight is as tall as what it holds, not as the tallest of them", async ({ page }) => {
  const height = () => page.locator(shown).evaluate((sheet) => sheet.getBoundingClientRect().height);
  for (const view of [1, 2]) {
    await page.goto("/frame/kinetic-type");
    await ready(page);
    await page.locator(`${shown} [data-to="${view}"]`).first().click();
    await expect(page.locator("[data-poster] [data-view]:not([data-off])")).toHaveCount(1);
    const among = await height();
    await page.evaluate((selector) => document.querySelectorAll("[data-poster] [data-view]").forEach((one) => one.matches(selector) || one.remove()), shown);
    expect(among, `view ${view}`).toBeCloseTo(await height(), 0);
  }
});

test("a menu in a bar opens over the word", async ({ page }) => {
  await put(page, `${shown} .segments`, '<details class="menu" open><summary class="button">More</summary><div class="menu-list"><button type="button" class="menu-item">Alpha and omega</button><button type="button" class="menu-item">Beta</button><button type="button" class="menu-item">Gamma</button></div></details>');
  const last = page.locator(`${shown} .menu-item`).last();
  await expect
    .poll(() =>
      last.evaluate((item) => {
        const box = item.getBoundingClientRect();
        return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === item;
      }),
    )
    .toBe(true);
});

test("rings a focused choice of a menu inside its list, where the list's clip cannot cut it", async ({ page }) => {
  await put(page, "main", '<details class="menu" open><summary class="button">More</summary><div class="menu-list"><button type="button" class="menu-item">Alpha</button></div></details>');
  await page.locator("main > .menu > summary").focus();
  await page.keyboard.press("Tab");
  const reach = await page.locator("main > .menu .menu-item").evaluate((item) => {
    const own = getComputedStyle(item);
    return item.matches(":focus-visible") ? parseFloat(own.outlineOffset) + parseFloat(own.outlineWidth) : null;
  });
  expect(reach).not.toBeNull();
  expect(reach!).toBeLessThanOrEqual(0);
});

test("keeps an avatar's letters their size at the head of a list row", async ({ page }) => {
  await put(page, "main", '<div id="put"><span class="avatar">AB</span><div class="list"><a class="entry" href="#put"><span class="avatar">CD</span><strong>A name</strong><span>A note</span></a></div></div>');
  expect(await style(page, "#put .entry .avatar", "font-size")).toBe(await style(page, "#put > .avatar", "font-size"));
});

test("shows the thin figure of a share that is nought", async ({ page }) => {
  await put(page, "main", '<div class="progress" id="put" role="progressbar" aria-valuenow="0" aria-valuemax="100"><div class="progress-fill"><svg viewBox="0 0 100 80" preserveAspectRatio="none"><text x="0" y="80">0</text></svg></div></div>');
  // The figure shrinks to its share on its own transition: it is read once that has run.
  await page.waitForTimeout(200);
  const width = await page.locator("#put svg").evaluate(async (one) => {
    await Promise.all(one.getAnimations().map((animation) => animation.finished));
    return one.getBoundingClientRect().width;
  });
  expect(width).toBeGreaterThan(8);
});

test("answers the pointer on a search's line", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "a pointer that can hover");
  await put(page, "main", '<label class="search" id="put"><span>Find</span><input class="input" type="search" placeholder="name"></label>');
  await page.locator("#put").hover({ position: { x: 100, y: 20 } });
  await expect.poll(() => style(page, "#put", "box-shadow")).not.toBe("none");
});

test("names the slider by its label, not the figure beside it", async ({ page }) => {
  const field = page.locator("#guide-slider .slider-field").first();
  await field.scrollIntoViewIfNeeded();
  await expect(field.getByRole("slider")).toHaveAccessibleName("Type size on your badge");
  // The figure still stands above the rule it tells.
  const [figure, rule] = await Promise.all([field.locator("output").boundingBox(), field.getByRole("slider").boundingBox()]);
  expect(figure!.y + figure!.height).toBeLessThanOrEqual(rule!.y + 1);
});

test("prints what stands on a coloured field in the field's one other colour", async ({ page }) => {
  await put(page, "main", '<section class="sheet" data-field="accent" id="put"><button type="button" class="button button-main">Go</button><span class="badge" data-status="positive">Ready</span><span class="avatar">AB</span></section>');
  const on = await style(page, "#put", "color");
  for (const part of [".button-main", ".badge", ".avatar"]) expect(await style(page, `#put ${part}`, "background-color"), part).toBe(on);
});

test("sets links, questions, names of a list, and a tip's word in capitals", async ({ page }) => {
  await put(page, "main", '<div id="put"><a class="link" href="#put">A link</a><div class="accordion"><details><summary>A question</summary></details></div><div class="list"><a class="entry" href="#put"><b>1</b><strong>A name</strong></a></div><span class="tip"><button type="button" class="tip-word">A word</button></span></div>');
  for (const part of [".link", "summary", "strong", ".tip-word"]) expect(await style(page, `#put ${part}`, "text-transform"), part).toBe("uppercase");
});

test("says that a sorting head, a tip's word, and a clear button are shut", async ({ page }) => {
  await put(page, "main", '<div id="put"><button type="button" class="sort" disabled>Name</button><button type="button" class="tip-word" disabled>Word</button><button type="button" class="clear" disabled>x</button></div>');
  for (const part of [".sort", ".tip-word", ".clear"]) expect(await style(page, `#put ${part}`, "text-decoration-line"), part).toBe("line-through");
});

test("rules a wrong select double, as it does a wrong input", async ({ page }) => {
  await put(page, "main", '<div id="put"><select class="select" aria-invalid="true"><option>One</option></select></div>');
  expect(await style(page, "#put .select", "border-bottom-style")).toBe("double");
});
