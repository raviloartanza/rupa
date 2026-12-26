// What every theme's script gives an application to change its page with (src/frame/move.js),
// tried as a prompt carries it: the file's own text on a bare page.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const source = readFileSync(join(__dirname, "../../src/frame/move.js"), "utf8");

/** Curves and lengths that are easy to read: a movement of a second, a fade of half, both even. */
const STYLE = `:root { --duration-move: 1s; --duration-quick: 500ms; --ease-out: linear; }
body { margin: 0; font: 16px/20px monospace; }
ul { list-style: none; margin: 0; padding: 0; }
li, td { height: 40px; }
.card { background: #ddd; }
.card p { height: 60px; margin: 0; }
[hidden] { display: none !important; }`;

const ROWS = `<ul id="list"><li id="a">Ada</li><li id="b">Bo</li><li id="c">Cy</li></ul><p id="after">After the list</p>`;

async function bare(page: Page, markup: string) {
  await page.setContent(`<!doctype html><style>${STYLE}</style><body>${markup}</body>`);
  await page.addScriptTag({ type: "module", content: `${source}\nwindow.move = move;` });
  await page.waitForFunction(() => "move" in window);
}

/** Makes a change through `move`, and holds what it set going at its start. */
const change = (page: Page, script: string) =>
  page.evaluate((script) => {
    const { move } = window as unknown as { move: (change: () => void) => unknown };
    move(() => new Function(script)());
    for (const one of document.getAnimations()) {
      one.pause();
      one.currentTime = 0;
    }
  }, script);

/** Every movement set to a part of its own way. */
const at = (page: Page, part: number) =>
  page.evaluate((part) => {
    for (const one of document.getAnimations()) one.currentTime = Math.min(part * Number(one.effect!.getComputedTiming().endTime), Number(one.effect!.getComputedTiming().endTime) - 0.01);
  }, part);

const top = (page: Page, selector: string) => page.locator(selector).evaluate((element) => Math.round(element.getBoundingClientRect().top));
const opacity = (page: Page, selector: string) => page.locator(selector).evaluate((element) => Number(getComputedStyle(element).opacity));
const moving = (page: Page) => page.evaluate(() => document.getAnimations().length);

test.describe("a change made through move()", () => {
  test.beforeEach(({ page }) => {
    test.skip(page.viewportSize()!.width !== 1440, "one size tells it");
  });

  test("slides what stays from where it was to where it is", async ({ page }) => {
    await bare(page, ROWS);
    await change(page, `list.prepend(c)`);
    expect([await top(page, "#a"), await top(page, "#c")]).toEqual([0, 80]);
    await at(page, 0.5);
    expect([await top(page, "#a"), await top(page, "#c")]).toEqual([20, 40]);
    await at(page, 1);
    expect([await top(page, "#a"), await top(page, "#c")]).toEqual([40, 0]);
  });

  test("grows what comes, fades what goes where it stood, and slides what that pushes", async ({ page }) => {
    await bare(page, ROWS);
    await change(page, `b.remove(); list.append(Object.assign(document.createElement("li"), { id: "d", textContent: "Di" })); list.append(Object.assign(document.createElement("li"), { id: "e", textContent: "Ed" }))`);
    expect(await opacity(page, "#d")).toBe(0);
    const gone = page.locator("[data-gone]");
    await expect(gone).toHaveText("Bo");
    expect(await gone.boundingBox()).toMatchObject({ y: 40, height: 40 });
    expect(await gone.evaluate((element) => [element.id, (element as HTMLElement).inert])).toEqual(["", true]);
    expect([await top(page, "#c"), await top(page, "#after")]).toEqual([80, 136]);
    await at(page, 1);
    expect(await top(page, "#after")).toBe(176);
    await page.evaluate(() => document.getAnimations().forEach((one) => one.finish()));
    await expect(gone).toHaveCount(0);
  });

  // A row that lifts by itself, as a theme's does: its copy is set where it stood, not sent there.
  test("fades what goes where it stood though its style makes a move of its own", async ({ page }) => {
    await bare(page, `<style>li { transition: translate 1s linear; }</style>${ROWS}`);
    await change(page, `b.remove()`);
    for (const part of [0, 0.5]) {
      await at(page, part);
      expect(await page.locator("li[data-gone]").boundingBox(), `${part}`).toMatchObject({ x: 0, y: 40 });
    }
  });

  test("grows a card with a face of its own, and what follows goes down with it", async ({ page }) => {
    await bare(page, `<div class="card" id="card"><p>One</p></div><p id="after">After the card</p>`);
    const before = await top(page, "#after");
    await change(page, `card.insertAdjacentHTML("beforeend", "<p>Two</p>")`);
    for (const [part, height] of [[0, 60], [0.5, 90], [1, 120]] as const) {
      await at(page, part);
      expect(await page.locator("#card").evaluate((element) => Math.round(element.getBoundingClientRect().height)), `${part}`).toBe(height);
      expect(await top(page, "#after"), `${part}`).toBe(before + height - 60);
    }
  });

  // Chromium 160 kills the renderer when `overflow` is animated on a select that draws itself.
  test("grows a select that draws itself without taking the page down", async ({ page }) => {
    await bare(page, `<style>select { appearance: base-select; border: 1px solid; height: 40px; }</style><select id="pick"><option>one</option></select>`);
    let crashed = false;
    page.on("crash", () => (crashed = true));
    await change(page, `pick.style.height = "60px"`).catch(() => {});
    await at(page, 0.5).catch(() => {});
    await page.waitForTimeout(500);
    expect(crashed).toBe(false);
    expect(await page.locator("#pick").evaluate((element) => Math.round(element.getBoundingClientRect().height))).toBe(50);
  });

  test("crosses over words that change where they stand", async ({ page }) => {
    await bare(page, `<p>Seats: <b id="seats">2</b></p>`);
    await change(page, `seats.textContent = "3"`);
    await at(page, 0.5);
    await expect(page.locator("[data-gone]")).toHaveText("2");
    for (const selector of ["[data-gone]", "#seats"]) expect(await opacity(page, selector), selector).toBeCloseTo(0.5, 1);
  });

  test("moves the cells of a sorted table, and brings no row across the window from out of sight", async ({ page }) => {
    const rows = Array.from({ length: 60 }, (_, i) => `<tr><td>${String(i).padStart(2, "0")}</td></tr>`).join("");
    await bare(page, `<table><tbody id="body">${rows}</tbody></table>`);
    await change(page, `body.append(...[...body.rows].reverse())`);
    const travel = await page.evaluate(() => document.getAnimations().map((one) => parseFloat(String((one.effect as KeyframeEffect).getKeyframes()[0].translate ?? "0px 0px").split(" ")[1] ?? "0")));
    expect(Math.max(0, ...travel.map(Math.abs))).toBeLessThanOrEqual(await page.evaluate(() => innerHeight));
    // What lands in sight from out of it grows where it lands, and what leaves fades where it stood.
    expect(await opacity(page, "#body tr:first-child")).toBe(0);
    expect(await page.locator("tr[data-gone]").count()).toBeGreaterThan(10);
  });

  // A narrow screen folds a row: its cells stand over one another.
  test("fades a folded row as it stood, not unfolded", async ({ page }) => {
    await bare(page, `<style>tr { display: grid; } td { display: block; }</style><table><tbody id="body"><tr id="one"><td>Ada</td><td>1</td></tr><tr><td>Bo</td><td>2</td></tr></tbody></table>`);
    await change(page, `one.remove()`);
    const gone = page.locator("tr[data-gone]");
    expect(await gone.evaluate((row) => [getComputedStyle(row).display, (row as HTMLElement).id])).toEqual(["grid", ""]);
  });

  test("takes a press where a thing is seen on its way", async ({ page }) => {
    await bare(page, ROWS);
    await page.evaluate(() => document.querySelector("#a")!.addEventListener("click", () => (document.body.dataset.pressed = "")));
    await change(page, `list.insertAdjacentHTML("afterbegin", "<li>Zed</li>")`);
    await at(page, 0.5);
    expect(await top(page, "#a")).toBe(20);
    await page.mouse.click(10, 40);
    await expect(page.locator("body")).toHaveAttribute("data-pressed", "");
  });

  test("turns back from wherever it is", async ({ page }) => {
    await bare(page, ROWS);
    await change(page, `list.prepend(c)`);
    await at(page, 0.5);
    const seen = [await top(page, "#a"), await top(page, "#c")];
    await change(page, `list.append(c)`);
    expect([await top(page, "#a"), await top(page, "#c")]).toEqual(seen);
    await at(page, 1);
    expect([await top(page, "#a"), await top(page, "#c")]).toEqual([0, 80]);
  });

  test("only makes the change for a visitor who asks for less motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await bare(page, ROWS);
    await change(page, `list.prepend(c); b.remove()`);
    expect(await moving(page)).toBe(0);
    await expect(page.locator("[data-gone]")).toHaveCount(0);
    expect(await top(page, "#c")).toBe(0);
  });
});
