// Kinetic Type's recipes where a stranger's project puts them, not only where its own page does:
// a menu in a bar, an avatar in a list, a control on a coloured field.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./frame-page";
import { laidOut, unfilled, unread, unringed } from "./states";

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
  await page.goto("/frame/kinetic-type/docs");
  await ready(page);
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

test("lets what follows tabs and a list move down with them, not across what they show", async ({ page }) => {
  // A project's own change of the page goes through the script's move(), which the frame keeps to itself.
  await page.addScriptTag({ type: "module", content: `${readFileSync("src/frame/move.js", "utf8")}\nwindow.move = move;` });
  await page.waitForFunction(() => "move" in window);
  const tab = (n: number) => `<button type="button" role="tab" data-label="Tab ${n}" aria-selected="${n === 1}" aria-controls="put-${n}">Tab ${n}</button>`;
  await put(page, "main", `<div id="put"><div class="tabs"><div role="tablist">${tab(1)}${tab(2)}</div><div role="tabpanel" id="put-1">One line.</div><div role="tabpanel" id="put-2" hidden><p>One</p><p>Two</p><p>Three</p><p>Four</p></div></div><p id="put-after">What follows.</p><div class="list"><a class="entry" href="#put"><b>1</b><strong>First</strong></a></div><p id="put-last">The end.</p></div>`);
  /** Holds every movement half way and says how far the second box starts below the first. */
  const gap = (above: string, below: string) =>
    page.evaluate(
      ([first, second]) => {
        for (const one of document.getAnimations()) {
          if (one.effect?.getTiming().iterations === Infinity) continue;
          one.pause();
          one.currentTime = Number(one.effect!.getComputedTiming().duration) / 2;
        }
        const between = document.querySelector(second)!.getBoundingClientRect().top - document.querySelector(first)!.getBoundingClientRect().bottom;
        for (const one of document.getAnimations()) one.play();
        return between;
      },
      [above, below],
    );
  await page.locator("#put [role=tab]").nth(1).click();
  expect(await gap("#put .tabs", "#put-after")).toBeGreaterThanOrEqual(-1);
  await page.waitForTimeout(1500);
  await page.evaluate(() => (window as unknown as { move: (change: () => void) => void }).move(() => document.querySelector("#put .list")!.insertAdjacentHTML("beforeend", '<a class="entry" href="#put"><b>2</b><strong>Second</strong></a><a class="entry" href="#put"><b>3</b><strong>Third</strong></a>')));
  expect(await gap("#put .list", "#put-last")).toBeGreaterThanOrEqual(-1);
});

test("rests only what moves without end while motion is paused", async ({ page }) => {
  // The theme's stylesheet alone, as another project has it: this page's frame pauses by a rule of its own.
  const times = "--duration-quick:1s;--duration-move:1s;--ease-out:linear;--ease-spring:linear;--kinetic-type-run:9s";
  const markup = '<div class="run-track">on</div><button class="button" aria-busy="true">Busy</button><button class="button" disabled>Shut</button><div role="tabpanel" data-turned>Turned</div>';
  await page.setContent(`<!doctype html><html data-paused><style>:root{${times}}</style><style>${readFileSync("src/themes/kinetic-type/recipes.css", "utf8")}</style><body>${markup}</body></html>`);
  const running = await page.evaluate(() => Object.fromEntries(document.getAnimations().map((one) => [(one as CSSAnimation).animationName, one.playState])));
  expect(running).toEqual({ run: "paused", "kinetic-breathe": "paused", "kinetic-shut": "running", "kinetic-set": "running" });
});

// What a stranger's project brings (docs/research/theme-styles.md, What every theme has to reach):
// every ground, and content our own page does not hold.

/** Every specimen of the guide, again on each of the theme's grounds. */
async function onEveryGround(page: Page) {
  await laidOut(page);
  await page.evaluate(() => {
    const samples = [...document.querySelectorAll("#guide .room-stage, #guide .room-states")].map((one) => one.innerHTML).join("");
    const grounds = { paper: 'class="sheet"', red: 'class="sheet" data-field="accent"', ink: 'class="sheet" data-field="ink"', setting: 'class="setting"', tally: 'class="tally"' };
    document.querySelector("main")!.insertAdjacentHTML("afterbegin", Object.entries(grounds).map(([name, as]) => `<section ${as} data-ground="${name}">${samples}</section>`).join(""));
  });
  await page.waitForTimeout(1500);
}

test("rings every control it is focused on, whatever ground it stands on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await onEveryGround(page);
  expect(await unringed(page, "[data-ground]")).toEqual([]);
});

test("keeps shut controls, empty fields, and what is chosen to be seen on every ground", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await onEveryGround(page);
  expect(await unread(page, "[data-ground]")).toEqual([]);
  expect(await unfilled(page, "[data-ground]")).toEqual([]);
});

test("rules a mast and a hung list that stand on no sheet", async ({ page }) => {
  await put(page, "main", '<div id="put"><div class="masthead">A head</div><ul class="hung"><li>One</li></ul></div>');
  expect(await style(page, "#put .masthead", "border-bottom-style")).toBe("solid");
  expect(await style(page, "#put .hung li", "border-top-style")).toBe("solid");
});

test("holds two initials, however wide, in the avatar", async ({ page }) => {
  await put(page, "main", '<div id="put" class="row"><span class="avatar">MA</span><span class="avatar">WW</span><span class="avatar">IM</span></div>');
  const spills = await page.locator("#put .avatar").evaluateAll((all) =>
    all.map((one) => {
      const words = document.createRange();
      words.selectNodeContents(one);
      return Math.max(0, Math.round(words.getBoundingClientRect().width - one.getBoundingClientRect().width));
    }),
  );
  expect(spills).toEqual([0, 0, 0]);
});

for (const width of [320, 390, 820, 1440]) {
  test(`keeps a sum of six figures in its card and clear of its name at ${width} px, pointed at and pressed`, async ({ page }, info) => {
    test.skip(info.project.name !== "laptop", "sets its own sizes");
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const card = (figure: string) => `<a class="card" href="#put"><b>${figure}</b><h4>Name</h4></a>`;
    await put(page, "main", `<div id="put"><div class="cards">${card("€128,400")}${card("€1,860")}${card("€4,200")}</div><div class="list"><a class="entry" href="#put"><b>€128,400</b><strong>A client of a long name</strong><span>A note</span></a></div></div>`);
    await page.locator("#put").scrollIntoViewIfNeeded();
    for (const [target, box] of [["#put .card:first-child", "#put .card:first-child"], ["#put .entry", "#put .entry strong"]]) {
      const at = () => page.evaluate(([figure, edge]) => {
        const words = document.createRange();
        words.selectNodeContents(document.querySelector(figure)!);
        const bound = document.querySelector(edge)!.getBoundingClientRect();
        return Math.round(words.getBoundingClientRect().right - (edge.endsWith("strong") ? bound.left : bound.right));
      }, [`${target} b`, box]);
      await page.mouse.move(0, 0);
      expect(await at(), `${target} at rest`).toBeLessThanOrEqual(0);
      await page.locator(target).hover();
      expect(await at(), `${target} pointed at`).toBeLessThanOrEqual(0);
      await page.mouse.down();
      expect(await at(), `${target} pressed`).toBeLessThanOrEqual(0);
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
  });
}

test("gives a segment of two letters a finger's width", async ({ page }) => {
  await put(page, "main", '<div id="put" class="segments" role="group" aria-label="Way"><button type="button" class="segment" aria-pressed="true">In</button><button type="button" class="segment" aria-pressed="false">Out</button></div>');
  expect((await page.locator("#put .segment").first().boundingBox())!.width).toBeGreaterThanOrEqual(44);
});

test("keeps four views of a mast inside the narrowest window", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "sets its own size");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.evaluate((selector) => {
    const views = document.querySelector(`${selector} .segments`)!;
    views.querySelectorAll(".segment").forEach((one) => one.remove());
    for (const words of ["Now", "Owed", "Spent", "Saved"]) views.insertAdjacentHTML("beforeend", `<button type="button" class="segment" data-label="${words}" aria-pressed="${words === "Owed"}">${words}</button>`);
  }, shown);
  const right = await page.locator(`${shown} .segment`).evaluateAll((all) => Math.max(...all.map((one) => one.getBoundingClientRect().right)));
  expect(right).toBeLessThanOrEqual(320);
});

test("lets the progress figure fill the column it is given", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "a phone's column is narrow");
  await put(page, "main", '<div id="put" style="width:700px"><div class="progress" role="progressbar" aria-valuenow="50"><div class="progress-fill"><svg viewBox="0 0 100 80" preserveAspectRatio="none"><text x="0" y="80" textLength="100">50</text></svg></div></div></div>');
  expect((await page.locator("#put .progress").boundingBox())!.width).toBe(700);
});

test("tells a list's chosen choice by its weight, with no tick of the browser's", async ({ page }) => {
  await put(page, "main", '<div id="put"><select class="select"><option>One</option><option>Two</option></select></div>');
  expect(await page.locator("#put option").first().evaluate((one) => getComputedStyle(one, "::checkmark").display)).toBe("none");
});

test("slides the rest into a dismissed message's room, and leaves the message in the page", async ({ page }) => {
  const message = (words: string, clear = "") => `<div class="message"><b>${words}</b>${clear}</div>`;
  await put(page, "main", `<div id="put">${message("One", '<button type="button" class="clear" data-dismiss="">\u00d7</button>')}${message("Two")}</div>`);
  const [first, second] = [page.locator("#put .message").first(), page.locator("#put .message").nth(1)];
  const room = (await first.boundingBox())!.y;
  await page.locator("#put .clear").click();
  // While the rest is on its way, the message that left is not seen again.
  await page.waitForFunction(() => document.getAnimations().some((one) => one.id === "move"));
  expect(await page.locator("#put [data-gone]").evaluateAll((all) => all.map((one) => getComputedStyle(one).opacity))).toEqual(["0"]);
  await expect(first).toBeHidden();
  await expect(page.locator("#put [data-gone]")).toHaveCount(0);
  // The slide outlasts the copy that fades: the rest is read where it comes to stand.
  await expect.poll(async () => (await second.boundingBox())!.y).toBeCloseTo(room, 0);
  await expect(first).toBeAttached();
});

test("breaks a sum that is the word at its thousands, never inside a group of digits", async ({ page }) => {
  await put(page, "main", '<div id="put"><h2 class="word" data-word="€14\u2009260" style="--word-lines: 3; width: 300px; height: 400px"><span class="sr">€14,260</span></h2></div>');
  await page.locator("#put").scrollIntoViewIfNeeded();
  // The letters of each row, by how far down they stand.
  const rows = () =>
    page.locator("#put .letters > span").evaluateAll((letters) => {
      const found = new Map<number, string>();
      for (const one of letters) {
        if (!one.textContent!.trim()) continue;
        const box = one.getBoundingClientRect(), at = Math.round((box.top + box.height / 2) / 20);
        found.set(at, (found.get(at) ?? "") + one.textContent);
      }
      return [...found].sort(([a], [b]) => a - b).map(([, word]) => word);
    });
  await expect.poll(rows).toEqual(["€14", "260"]);
});

test("gives the figures of one set one size, a sum's, until the last sum leaves it", async ({ page }) => {
  const set = (name: string, figures: string[]) =>
    `<div class="cards" id="${name}-cards">${figures.map((figure) => `<a class="card" href="#put"><b>${figure}</b><h4>A name</h4></a>`).join("")}</div>` +
    `<div class="list" id="${name}-list">${figures.map((figure) => `<a class="entry" href="#put"><b>${figure}</b><strong>A name</strong></a>`).join("")}</div>`;
  await put(page, "main", `<div id="put">${set("mixed", ["€0", "€860", "€14,260"])}${set("short", ["01", "02"])}</div>`);
  const sizes = (holder: string) => page.locator(`${holder} b`).evaluateAll((figures) => [...new Set(figures.map((one) => getComputedStyle(one).fontSize))]);
  const [card] = await sizes("#short-cards"), [entry] = await sizes("#short-list");
  await expect.poll(() => sizes("#mixed-cards")).toHaveLength(1);
  await expect.poll(() => sizes("#mixed-list")).toHaveLength(1);
  const [sum] = await sizes("#mixed-cards");
  expect(sum).not.toBe(card);
  expect((await sizes("#mixed-list"))[0]).not.toBe(entry);
  // The short figures of the set take the sum's hover too: narrower, not wider.
  await page.locator("#mixed-cards .card").first().hover();
  await expect.poll(() => style(page, "#mixed-cards b", "font-stretch")).toBe("75%");
  await page.mouse.move(0, 0);

  // A filter takes the sums away (in a card €860 is one too): the others go back, and slide.
  await page.evaluate(() => document.querySelectorAll("#mixed-cards .card:nth-child(n+2), #mixed-list .entry:nth-child(3)").forEach((one) => one.remove()));
  await page.waitForFunction(() => document.getAnimations().some((one) => one.id === "move"));
  await expect.poll(() => sizes("#mixed-cards")).toEqual([card]);
  await expect.poll(() => sizes("#mixed-list")).toEqual([entry]);

  // A figure that changes in place, and a sum that is hidden.
  await page.locator("#mixed-cards b").first().evaluate((one) => (one.textContent = "€14,260"));
  await expect.poll(() => sizes("#mixed-cards")).toEqual([sum]);
  await page.locator("#mixed-cards .card").first().evaluate((one) => ((one as HTMLElement).hidden = true));
  await expect.poll(() => sizes("#mixed-cards")).toEqual([card]);
});
