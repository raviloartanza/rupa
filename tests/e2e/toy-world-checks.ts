// What Toy World's page is asked about in a browser: how its signs, keys, and toys stand, and how
// they move. Read by toy-world-look.spec.ts.
import type { Page } from "@playwright/test";

/** The signs laid on the planet and showing, and whatever of the first screen's words or keys they lie on. */
export const signsOverWords = (page: Page) =>
  page.evaluate(() => {
    const box = (element: Element) => element.getBoundingClientRect();
    const near = (a: DOMRect, b: DOMRect, gap: number) => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
    const laid = [...document.querySelectorAll<HTMLElement>(".sign[data-laid]")];
    const shown = laid.filter((sign) => sign.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
    const words = [...document.querySelectorAll<HTMLElement>(".step-first :is(h1, .lead, .actions .button)")];
    return {
      laid: laid.length,
      shown: shown.map((sign) => sign.textContent!.trim()),
      over: shown.flatMap((sign) => words.filter((word) => near(box(sign), box(word), 6)).map((word) => `${sign.textContent!.trim()} on "${word.textContent!.trim() || word.ariaLabel}"`)),
    };
  });

/** How far the two turning keys stand from the screen's sides and foot. */
export const turningKeys = (page: Page) =>
  page.evaluate(() => {
    const [left, right] = [...document.querySelectorAll("[data-turn-by]")].map((key) => key.getBoundingClientRect());
    return { left: left.left, right: innerWidth - right.right, leftFoot: innerHeight - left.bottom, rightFoot: innerHeight - right.bottom };
  });

/** Whether closing the dialog, the select, and the menu, and leaving a tab, is seen to move. */
export async function leavings(page: Page) {
  const seen = await page.evaluate(async () => {
    const frame = () => new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next)));
    const rest = (ms: number) => new Promise((done) => setTimeout(done, ms));
    // What a transition of the pseudo-element changes, as the browser runs it.
    const moving = (pseudo: string, target: Element) =>
      document
        .getAnimations()
        .map((animation) => animation.effect as KeyframeEffect)
        .filter((effect) => effect.target === target && effect.pseudoElement === pseudo)
        .flatMap((effect) => effect.getKeyframes().flatMap((keyframe) => Object.keys(keyframe)));

    // A dialog of the guide, opened as a press would, then closed: the dimming goes with it.
    const dialog = document.querySelector<HTMLDialogElement>('dialog[data-name="unload"]')!;
    dialog.close();
    dialog.showModal();
    await rest(600);
    dialog.close();
    await frame();
    const backdrop = moving("::backdrop", dialog).includes("opacity");

    const menu = document.querySelector<HTMLDetailsElement>("details.menu")!;
    menu.scrollIntoView({ block: "center", behavior: "instant" });
    menu.open = true;
    await rest(600);
    menu.open = false;
    await rest(150);
    const content = getComputedStyle(menu, "::details-content");
    const menuStays = content.contentVisibility === "visible" && Number(content.opacity) < 1;

    const tabs = document.querySelector('.tabs [role="tablist"]')!.parentElement!;
    const [first, second] = [...tabs.querySelectorAll<HTMLElement>('[role="tab"]')];
    first.click();
    await rest(600);
    const old = tabs.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden])')!;
    second.click();
    await rest(40);
    const panelStays = old.checkVisibility({ opacityProperty: true, visibilityProperty: true });

    // The day and night faces: the night lies over the day and comes by its opacity.
    const face = getComputedStyle(document.querySelector(".bar .switch")!, "::after");
    const faces = [face.content !== "none", face.transitionProperty.includes("opacity")];

    const entrances = [...document.querySelectorAll('.menu[open] .menu-list, .tabs [role="tabpanel"], .spot[aria-current="page"] svg')]
      .map((element) => getComputedStyle(element).animationName)
      .filter((name) => name !== "none");

    return { backdrop, menuStays, panelStays, faces, entrances };
  });

  // The list closes by the key alone. It is watched from within, from before the key, and read
  // in the first frame that finds it closed: a look taken from outside 40 ms later came after it
  // had gone, or before a frame of it was drawn, on a busy machine. Held there to fade, and told
  // to: a browser does not list what runs on this part among its animations.
  const select = page.locator(".select").first();
  await select.click();
  await page.waitForTimeout(600);
  await select.evaluate((element) => {
    (window as unknown as { left: Promise<boolean> }).left = new Promise((done) => {
      const look = () => {
        if (element.matches(":open")) return void requestAnimationFrame(look);
        const list = getComputedStyle(element, "::picker(select)");
        done(list.display !== "none" && list.transitionProperty.includes("opacity") && parseFloat(list.transitionDuration) > 0);
      };
      requestAnimationFrame(look);
    });
  });
  await page.keyboard.press("Escape");
  const picker = await page.evaluate(() => (window as unknown as { left: Promise<boolean> }).left);
  return { ...seen, picker };
}

/** Whether a key that is switched off looks it, and whether the hidden clear key can be reached. */
export const states = (page: Page) =>
  page.evaluate(() => {
    const look = (element: HTMLElement) => {
      const style = getComputedStyle(element);
      return `${style.color} ${style.backgroundColor} ${style.cursor}`;
    };
    const changes = (selector: string) => {
      const element = document.querySelector<HTMLButtonElement>(selector)!;
      const before = look(element);
      element.disabled = true;
      const after = look(element);
      element.disabled = false;
      return before !== after && after.endsWith("default");
    };
    const input = document.querySelector<HTMLInputElement>(".search input")!;
    input.value = "";
    const clear = document.querySelector<HTMLElement>(".search .clear")!;
    return new Promise<{ sort: boolean; sign: boolean; hiddenClearReached: boolean }>((done) =>
      setTimeout(() => {
        clear.focus();
        done({ sort: changes(".sort"), sign: changes(".sign"), hiddenClearReached: document.activeElement === clear });
      }, 600),
    );
  });

/** A menu in a row that rises under the pointer: what stands where its first choice should be. */
export async function menuInRow(page: Page) {
  await page.evaluate(() => {
    const row = (words: string) => `<div class="entry" data-row="${words}"><span>${words}</span><details class="menu"><summary class="button">${words} more</summary><div class="menu-list"><button type="button" class="menu-item">Choose ${words}</button><button type="button" class="menu-item">Leave it</button></div></details></div>`;
    const list = Object.assign(document.createElement("div"), { className: "list", innerHTML: row("One") + row("Two") + row("Three") });
    list.id = "probe";
    list.style.cssText = "position:fixed;left:1rem;top:8rem;width:20rem;z-index:50";
    document.body.append(list);
    list.querySelector("details")!.open = true;
  });
  await page.locator('#probe [data-row="One"]').hover({ position: { x: 8, y: 8 } });
  await page.waitForTimeout(600);
  return page.evaluate(() => {
    const choice = document.querySelector<HTMLElement>("#probe .menu-item")!;
    const { left, top, width, height } = choice.getBoundingClientRect();
    const topmost = document.elementFromPoint(left + width / 2, top + height / 2);
    document.querySelector("#probe")!.remove();
    return choice.contains(topmost);
  });
}

/** How wide the page can be scrolled beyond its window. */
export const sideways = (page: Page) =>
  page.evaluate(() => {
    scrollTo({ left: 10_000, behavior: "instant" });
    const by = Math.max(scrollX, document.documentElement.scrollWidth - document.documentElement.clientWidth);
    scrollTo({ left: 0, behavior: "instant" });
    return by;
  });

/** The open places' cards against the foot of the bar: the least room any leaves it. */
export async function cardUnderBar(page: Page) {
  let room = Infinity;
  for (const place of ["harbour", "observatory", "garden", "workshop"]) {
    await page.locator(`.sign[data-open-place="${place}"]`).click();
    await page.waitForTimeout(800);
    room = Math.min(
      room,
      await page.evaluate((name) => {
        const foot = Math.max(...[...document.querySelectorAll(".bar :is(.brand, .bar-end > *)")].map((piece) => piece.getBoundingClientRect().bottom));
        return document.querySelector(`.place[data-place="${name}"]`)!.getBoundingClientRect().top - foot;
      }, place),
    );
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
  }
  return room;
}

/** A place that is an `article` under the pointer: it stays where a place stands. */
export async function placeAsArticle(page: Page) {
  await page.evaluate(() => {
    const card = Object.assign(document.createElement("article"), { className: "card place", innerHTML: "<p>A place</p>" });
    card.id = "probe";
    document.body.append(card);
  });
  const measure = () => page.evaluate(() => { const style = getComputedStyle(document.querySelector("#probe")!); return `${style.position} ${style.translate}`; });
  await page.waitForTimeout(1500);
  const rest = await measure();
  await page.locator("#probe").hover();
  await page.waitForTimeout(1500);
  const hovered = await measure();
  await page.evaluate(() => document.querySelector("#probe")!.remove());
  return { rest, hovered };
}
