// What every theme must hold as the browser shows it, on its own page, the fixture first
// (docs/ARCHITECTURE.md, Testing Strategy). A new theme is tried here without a change.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { readValues } from "../../scripts/loop.mts";
import { defaultLook } from "../../src/engine/look";
import { prompt } from "../../src/engine/prompt";
import { resolve } from "../../src/engine/resolve";
import type { Pattern } from "../../src/engine/types";
import type { Page as PageName } from "../../src/engine/pages";
import { pagesOfTheme, themes } from "../../src/themes";
import { theme as fixture } from "../fixtures/theme/theme";
import { differ, hold, picture } from "./frames";
import { ready, withGraphics } from "./frame-page";
import { CHOSEN, laidOut, unringed } from "./states";

/** Opens one of the theme's pages and returns what went wrong and what was asked for. */
async function open(page: Page, slug: string, at: PageName = "landing") {
  const seen = { errors: [] as string[], requests: [] as string[] };
  page.on("pageerror", (error) => seen.errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && !message.text().startsWith("Failed to load resource") && seen.errors.push(message.text()));
  page.on("request", (request) => seen.requests.push(request.url()));
  await page.goto(at === "landing" ? `/frame/${slug}` : `/frame/${slug}/${at}`);
  await ready(page);
  return seen;
}

for (const theme of [fixture, ...themes]) {
  const { slug, name, loop } = theme;
  const pages = slug === fixture.slug ? (["landing", "dashboard", "docs"] as const) : pagesOfTheme(slug);
  test.describe(name, () => {
    for (const at of pages) {
      test(`has nothing serious for axe to find on its ${at} page, asks no other party, and logs no error`, async ({ page, baseURL }) => {
        const seen = await open(page, slug, at);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.filter(({ impact }) => impact === "serious" || impact === "critical").map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(" ")}`)).toEqual([]);
        expect(seen.requests.filter((url) => !url.startsWith(baseURL!) && !/^(data|blob):/.test(url))).toEqual([]);
        expect(seen.errors).toEqual([]);
      });
    }

    // The story of a landing page is told in four windows, the first screen and the close among them.
    if (slug !== fixture.slug)
      test("holds its landing page in four windows", async ({ page }) => {
        await open(page, slug);
        const windows = () => page.evaluate(() => Math.round((document.scrollingElement!.scrollHeight / window.innerHeight) * 100) / 100);
        await expect.poll(windows).toBeLessThanOrEqual(4);
      });

    test("has every value its preview's loop moves", async ({ page }) => {
      await open(page, slug);
      const now = await page.evaluate(readValues, loop.values);
      expect(now.filter((value) => !Number.isFinite(value))).toEqual([]);
    });

    for (const at of pages) {
      test(`stands whole on its ${at} page where WebGL is off`, async ({ page }) => {
        await page.addInitScript(() => {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
            return type.startsWith("webgl") ? null : (get as (...args: unknown[]) => unknown).call(this, type, ...rest);
          } as typeof get;
        });
        const seen = await open(page, slug, at);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect(seen.errors).toEqual([]);
      });
    }

    for (const at of pages) {
      test(`keeps the scene of its ${at} page whole when its files are refused`, async ({ page }) => {
        // The one test here that draws the scene, in software: a rich one takes longer than most.
        test.slow();
        await withGraphics(page);
        await page.route(`**/files/${slug}/*`, (route) => route.abort());
        const seen = await open(page, slug, at);
        // A theme without a scene has no place for one.
        const places = await page.locator("[data-page]:not([hidden]) [data-scene]").count();
        await expect(page.locator("[data-page]:not([hidden]) [data-scene] canvas")).toHaveCount(places);
        expect(seen.errors).toEqual([]);
      });
    }

    // As a stranger takes it: the prompt's tokens and the two modules it has downloaded on an empty
    // page, three beside them, and a story of two screens, whatever the camera places the module
    // carries.
    test("runs the scene its prompt gives, as it stands", async ({ page }, info) => {
      test.skip(info.project.name !== "laptop", "one size is enough");
      test.slow();
      const pattern = (await (await page.request.get(`/patterns/${slug}.json`)).json()) as Pattern;
      test.skip(!pattern.scene, "has no scene");
      const text = prompt(pattern, resolve(theme, defaultLook(theme)));
      const block = (head: string, lang: string) => new RegExp("\\n```" + lang + "\\n([\\s\\S]*?)\\n```\\n").exec(text.slice(text.indexOf(`\n${head}\n`)))![1];
      const taken = async (name: string) => {
        const file = pattern.files.find((one) => one.name === name)!;
        return (await page.request.get(`/files/${slug}/${file.at}`)).text();
      };
      const served: Record<string, string> = {
        "index.html": `<!doctype html><html lang="en"><head><title>A stranger's page</title><style>${block("## Tokens", "css")}
          body{margin:0}[data-scene]{position:sticky;top:0;height:100vh}section{height:100vh}</style>
          <script type="importmap">{"imports":{"three":"./three/build/three.module.js","three/webgpu":"./three/build/three.webgpu.js","three/tsl":"./three/build/three.tsl.js","three/addons/":"./three/examples/jsm/"}}</script></head>
          <body><div data-story><div data-scene></div><section></section><section></section></div>
          <script type="module">import { startScene } from "./start-scene.js";
          startScene(document.querySelector("[data-scene]"), () => import("./scene.js"), { files: "/files/${slug}" });</script></body></html>`,
        "scene.js": await taken("scene.js"),
        "start-scene.js": await taken("start-scene.js"),
      };
      await page.route("**/stranger/**", (route) => {
        const path = new URL(route.request().url()).pathname.split("/stranger/")[1];
        const body = served[path] ?? readFileSync(`node_modules/${path}`, "utf8");
        return route.fulfill({ body, contentType: path.endsWith(".html") ? "text/html" : "text/javascript" });
      });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => message.type() === "error" && !message.text().startsWith("Failed to load resource") && errors.push(message.text()));
      await withGraphics(page);
      await page.goto("/stranger/index.html");
      await expect(async () => expect(errors.length || (await page.locator("[data-scene] canvas").count())).toBeTruthy()).toPass({ timeout: 90_000 });
      await page.evaluate(() => window.scrollTo(0, window.innerHeight));
      await page.waitForTimeout(1000);
      expect(errors).toEqual([]);
      await expect(page.locator("[data-scene] canvas")).toHaveCount(1);
    });

    for (const at of pages) {
      test(`rings every focused control of its ${at} page so that it is seen`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await open(page, slug, at);
        await laidOut(page);
        expect(await unringed(page)).toEqual([]);
      });
    }

    test("answers a pointer and a press on what is chosen, and moves nothing beside it", async ({ page }, info) => {
      test.skip(slug === fixture.slug, "the fixture is not held to what a theme must reach");
      test.skip(info.project.name !== "laptop", "a pointer that can hover");
      test.slow();
      await page.emulateMedia({ reducedMotion: "reduce" });
      const silent: string[] = [];
      for (const at of pages) {
        await open(page, slug, at);
        // Every room drawn, and no menu opened over another: what is chosen stands in the page.
        await page.addStyleTag({ content: "* { content-visibility: visible !important; } html { scroll-behavior: auto !important; }" });
        for (const one of await page.locator(CHOSEN).all()) {
          await one.scrollIntoViewIfNeeded();
          await page.mouse.move(0, 0);
          const box = (await one.boundingBox())!;
          const clip = { x: Math.max(0, box.x - 12), y: Math.max(0, box.y - 12), width: box.width + 24, height: box.height + 24 };
          const beside = () => one.evaluate((chosen) => [...chosen.parentElement!.children].filter((each) => each !== chosen && each.tagName !== "I" && !(chosen.matches("input") && each === chosen.nextElementSibling)).map((each) => { const { x, y, width, height } = each.getBoundingClientRect(); return [x, y, width, height].map(Math.round).join(); }));
          const [rest, stood] = [await page.screenshot({ clip }), await beside()];
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          const [pointed, stands] = [await page.screenshot({ clip }), await beside()];
          await page.mouse.down();
          const [pressed, held] = [await page.screenshot({ clip }), await beside()];
          // Let go elsewhere, so that nothing is pressed for good.
          await page.mouse.move(0, 0);
          await page.mouse.up();
          const name = await one.evaluate((chosen) => `${chosen.tagName.toLowerCase()}.${chosen.className} "${chosen.textContent!.trim().slice(0, 20)}" in ${chosen.closest("[id]")?.id}`);
          if (rest.equals(pointed)) silent.push(`${name}: pointed at`);
          if (rest.equals(pressed)) silent.push(`${name}: pressed`);
          expect([stands, held], `${name}: what stands beside it`).toEqual([stood, stood]);
        }
      }
      expect(silent).toEqual([]);
    });

    test("lets what has an end run to it while motion is paused", async ({ page }) => {
      test.skip(slug === fixture.slug, "the fixture is not held to what a theme must reach");
      await open(page, slug, "docs");
      await laidOut(page);
      // The page's switch for what moves by itself, and then a control shut and a tab turned.
      await page.evaluate(() => {
        document.documentElement.setAttribute("data-paused", "");
        document.querySelector<HTMLButtonElement>("#guide-button .room-stage button:not(:disabled)")!.disabled = true;
        document.querySelector<HTMLElement>('#guide-tabs [data-part="tabs"] [role="tab"]:nth-of-type(2)')!.click();
      });
      await page.waitForTimeout(3000);
      const stuck = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((one) => one.playState === "paused" && one.effect!.getTiming().iterations !== Infinity)
          .map((one) => { const on = (one.effect as KeyframeEffect).target as Element; return `${(one as CSSAnimation).animationName ?? (one as CSSTransition).transitionProperty} on ${on.tagName.toLowerCase()}.${on.getAttribute("class")} ${on.closest("[data-state]")?.getAttribute("data-state") ?? ""} in ${on.closest(".room")?.id}`; }),
      );
      expect(stuck).toEqual([]);
    });

    test("shuts a menu and opens the dialog its entry asks for, and gives the focus back to the menu", async ({ page }) => {
      test.skip(slug === fixture.slug, "the fixture's script has no menu");
      await open(page, slug);
      await page.evaluate(() =>
        document.querySelector("[data-page]:not([hidden]) main")!.insertAdjacentHTML(
          "afterbegin",
          '<div data-probe style="position:relative;z-index:9"><details class="menu"><summary class="button">Ask</summary><div class="menu-list"><button type="button" class="menu-item" data-open="probe">Remind</button></div></details></div><dialog class="dialog" data-name="probe"><button type="button" class="button button-main" data-close="">Done</button></dialog>',
        ),
      );
      const menu = page.locator("[data-probe] details"), summary = menu.locator("summary"), entry = menu.locator(".menu-item"), dialog = page.locator('dialog[data-name="probe"]');
      for (const shut of [() => dialog.locator("[data-close]").click(), () => page.keyboard.press("Escape")]) {
        await summary.focus();
        await page.keyboard.press("Enter");
        // A list that opens on a beat takes the focus a moment later.
        await expect(async () => {
          await entry.focus();
          await expect(entry).toBeFocused({ timeout: 100 });
        }).toPass();
        await page.keyboard.press("Enter");
        await expect(dialog).toBeVisible();
        await expect(menu).not.toHaveAttribute("open", "");
        await shut();
        await expect(dialog).toBeHidden();
        await expect(summary).toBeFocused();
      }
    });

    for (const at of pages) {
      test(`moves nothing endlessly on its ${at} page for a visitor who asks for less motion`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await open(page, slug, at);
        const endless = () =>
          page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running" && animation.effect?.getTiming().iterations === Infinity).length);
        await expect.poll(endless).toBe(0);
      });
    }

    // What an application's dialog does on a press: it comes and it goes, it and what dims the
    // page behind it, a frame at a time, and turns back from wherever it is.
    test("keeps a full bar, with a menu at its end, inside every narrow window", async ({ page }, info) => {
      test.skip(info.project.name !== "laptop", "sets its own sizes");
      await open(page, slug);
      // As an application fills it: a longer name, and a menu for the places a bar cannot hold.
      await page.evaluate(() => {
        const bar = document.querySelector(".bar, .masthead, .nav")!;
        (bar.querySelector("[data-brand]") ?? bar.querySelector(".brand")!).textContent = "Muddy Paws Club";
        (bar.querySelector(".bar-end") ?? bar).insertAdjacentHTML("beforeend", '<details class="menu"><summary class="button">Office</summary><div class="menu-list"><a class="menu-item" href="#top">Days</a></div></details>');
      });
      // A laptop at 200% is 720 by 450.
      for (const [width, height] of [[320, 640], [480, 800], [600, 800], [720, 450], [820, 1180]]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(600);
        const faults = await page.evaluate(() => {
          const bar = document.querySelector(".bar, .masthead, .nav")!;
          // What a reader of the bar sees standing in it: its pieces, and those of its end and its ways.
          // A drawing that is for the eye alone, such as a mark under the place one is on, is none.
          const pieces = [...bar.children].flatMap((one) => (one.matches(".bar-end, nav") ? [...one.children] : [one])).filter((one) => one.checkVisibility() && one.getAttribute("aria-hidden") !== "true");
          const boxes = pieces.map((one) => [one.getAttribute("class") ?? one.tagName, one.getBoundingClientRect()] as const);
          const out = boxes.filter(([, box]) => box.left < -0.5 || box.right > document.documentElement.clientWidth + 0.5).map(([name, box]) => `${name} at ${Math.round(box.left)} to ${Math.round(box.right)}`);
          const over = boxes.flatMap(([name, box], i) => boxes.slice(i + 1).filter(([, other]) => Math.min(box.right, other.right) - Math.max(box.left, other.left) > 1 && Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1).map(([other]) => `${name} over ${other}`));
          return [...out, ...over];
        });
        expect(faults, `${width} by ${height}`).toEqual([]);
      }
    });

    test("gives five choices of a segmented control their room on a phone", async ({ page }, info) => {
      test.skip(info.project.name !== "phone", "a phone's targets");
      await open(page, slug, "docs");
      test.skip((await page.locator("#guide-segmented .segment").count()) === 0, "no sample to fill");
      // The sample its guide shows, with five choices, set on the page as an application would.
      await page.evaluate(() => {
        const sample = document.querySelector('#guide-segmented [data-part="segmented"], #guide-segmented .segments')!.cloneNode(true) as HTMLElement;
        const [first] = sample.querySelectorAll(".segment");
        sample.querySelectorAll(".segment, .mark").forEach((one) => one.remove());
        delete sample.dataset.marked;
        for (const words of ["Morning", "Noon", "Afternoon", "Evening", "Night"]) {
          const choice = first.cloneNode() as HTMLElement;
          choice.textContent = words;
          choice.setAttribute("aria-pressed", String(words === "Night"));
          sample.append(choice);
        }
        const room = document.createElement("div");
        room.setAttribute("data-probe", "");
        room.style.cssText = "position:absolute;z-index:999;inset:0 0 auto;padding:16px;background:var(--color-ground)";
        room.append(sample);
        document.body.append(room);
        window.scrollTo(0, 0);
      });
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await page.waitForTimeout(600);
        const faults = await page.evaluate(() => {
          const group = document.querySelector("[data-probe] > *")!;
          const scrolls = /auto|scroll/.test(getComputedStyle(group).overflowX);
          const own = group.getBoundingClientRect();
          const out = own.left < -0.5 || own.right > document.documentElement.clientWidth + 0.5 ? [`the control at ${Math.round(own.left)} to ${Math.round(own.right)}`] : [];
          return [
            ...out,
            ...[...group.querySelectorAll(".segment")].flatMap((one) => {
              const box = one.getBoundingClientRect();
              const small = box.width < 43.5 || box.height < 43.5;
              const cut = one.scrollWidth > one.clientWidth + 1;
              const gone = !scrolls && (box.left < own.left - 0.5 || box.right > own.right + 0.5);
              return small || cut || gone ? [`${one.textContent}: ${Math.round(box.width)} by ${Math.round(box.height)}${cut ? ", its word cut" : ""}${gone ? ", outside the control" : ""}`] : [];
            }),
          ];
        });
        expect(faults, `${width} wide`).toEqual([]);
      }
    });

    test("changes a tab without what follows it jumping", async ({ page }) => {
      await open(page, slug, "docs");
      const tabs = page.locator('#guide-tabs [data-part="tabs"], #guide-tabs .tabs').first();
      // The fixture's sample is a bare row of tabs.
      test.skip((await tabs.locator('[role="tabpanel"]').count()) === 0, "no panels to change between");
      await tabs.scrollIntoViewIfNeeded();
      // The panel shown is made tall, so that there is some way for what follows to travel.
      await tabs.evaluate((one) => {
        one.querySelector('[role="tabpanel"]:not([hidden])')!.insertAdjacentHTML("beforeend", '<p style="height:120px">and more</p>');
        one.insertAdjacentHTML("afterend", '<div data-follower style="height:20px"></div>');
      });
      await page.waitForTimeout(1500);
      const below = () => page.evaluate(() => document.querySelector("[data-follower]")!.getBoundingClientRect().top - document.querySelector('#guide-tabs [data-part="tabs"]')!.getBoundingClientRect().top);
      const held = await hold(page);
      for (const [which, way] of [[1, "to a shorter panel"], [0, "back to the taller"]] as const) {
        const tops = await held.watch(() => tabs.getByRole("tab").nth(which).click(), 1, below);
        const travel = Math.abs(tops.at(-1)! - tops[0]);
        const steps = tops.slice(1).map((next, i) => Math.abs(next - tops[i]));
        expect(Math.max(...steps), `${way}: ${tops.map(Math.round).join(" ")}`).toBeLessThanOrEqual(Math.max(1, 0.5 * travel));
      }
    });

    test("opens, closes, and turns its dialog back without a step", async ({ page }) => {
      // Some hundred pictures of the page: a laptop and a phone say what a tablet would.
      test.skip(page.viewportSize()!.width === 820, "between the two sizes tried");
      test.slow();
      await open(page, slug, "docs");
      // The sample its guide shows standing, where it has one: closed and opened again, as its replay does.
      const sample = page.locator('#guide-dialog dialog[data-part="dialog"][open]');
      if (await sample.count()) {
        await sample.scrollIntoViewIfNeeded();
        await page.waitForTimeout(1500);
        const stands = (await sample.boundingBox())!;
        const held = await hold(page);
        const shut = await held.watch(() => sample.evaluate((one) => one.removeAttribute("open")));
        const travel = differ(shut[0], shut.at(-1)!, stands).inside;
        const reopened = await held.watch(() => page.evaluate(() => document.querySelector('#guide-dialog dialog[data-part="dialog"]')!.setAttribute("open", "")));
        for (const frames of [shut, reopened]) {
          const steps = frames.slice(1).map((next, i) => differ(frames[i], next, stands).inside);
          expect(Math.max(...steps), `the guide's sample, ${frames === shut ? "closed" : "opened"}: frame ${steps.indexOf(Math.max(...steps))} of ${steps.length}`).toBeLessThanOrEqual(0.5 * travel);
        }
        await held.release();
        // Put over the page in the guide, by its key where the room has one: what dims the page goes a frame at a time there too.
        const over = page.locator('#guide-dialog .room-stage [data-open]');
        if (await over.count()) await over.click();
        else await sample.evaluate((one: HTMLDialogElement) => (one.close(), one.showModal()));
        await page.waitForTimeout(1500);
        const there = (await page.locator('#guide-dialog dialog[data-part="dialog"]').first().boundingBox())!;
        const box = { x: there.x - 80, y: there.y - 80, width: there.width + 160, height: there.height + 160 };
        const watching = await hold(page);
        const leaving = await watching.watch(() => page.keyboard.press("Escape"));
        const way = differ(leaving[0], leaving.at(-1)!, box).outside;
        const dims = leaving.slice(1).map((next, i) => differ(leaving[i], next, box).outside);
        expect(way, "the page was dimmed").toBeGreaterThan(1);
        expect(Math.max(...dims), `the guide's dialog over the page, closed: frame ${dims.indexOf(Math.max(...dims))} of ${dims.length}`).toBeLessThanOrEqual(0.5 * way);
        await watching.release();
      }
      // The guide's own dialog, set on a bare grey page as an application would set it.
      await page.evaluate(() => {
        const dialog = document.querySelector('#guide-dialog [data-part="dialog"]')!.cloneNode(true) as HTMLDialogElement;
        dialog.removeAttribute("open");
        dialog.removeAttribute("aria-labelledby");
        dialog.querySelectorAll("[id]").forEach((one) => one.removeAttribute("id"));
        dialog.dataset.name = "probe";
        dialog.insertAdjacentHTML("beforeend", '<button type="button" data-close="" data-probe-close="">Done</button>');
        // In the page in view, which the theme's script was mounted on.
        const within = document.querySelector<HTMLElement>("[data-page]:not([hidden])")!;
        within.insertAdjacentHTML("beforeend", '<button type="button" data-open="probe" data-probe-key="" style="position:fixed;inset:0 auto auto 0;opacity:0">Open</button>');
        within.append(dialog);
        document.head.insertAdjacentHTML("beforeend", "<style>body > :not([data-page], dialog), [data-page] > :not(dialog, [data-probe-key]) { visibility: hidden !important; } html, body, [data-page] { background: #808080 !important; }</style>");
        // Well down the page, where a dialog that stops being fixed would be left behind.
        window.scrollTo({ top: 600, behavior: "instant" });
      });
      const key = page.locator("[data-probe-key]");
      const enter = async (target: typeof key) => {
        await target.focus();
        await page.keyboard.press("Enter");
      };
      const close = page.locator("[data-probe-close]");

      // Once without watching, to know where it stands and how much there is to travel.
      await key.focus();
      await page.screenshot();
      const shut = await picture(page);
      await enter(key);
      await page.waitForTimeout(1500);
      const rest = (await page.locator('dialog[data-name="probe"]').boundingBox())!;
      const box = { x: rest.x - 80, y: rest.y - 80, width: rest.width + 160, height: rest.height + 160 };
      const whole = differ(shut, await picture(page), box);
      expect(whole.inside, "the dialog is there").toBeGreaterThan(1);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(1500);

      const held = await hold(page);
      const paths: Record<string, Awaited<ReturnType<typeof picture>>[]> = {};
      paths["opened by its key"] = await held.watch(() => enter(key));
      paths["closed by its key"] = await held.watch(() => enter(close));
      await held.watch(() => enter(key));
      paths["closed by Escape"] = await held.watch(() => page.keyboard.press("Escape"));
      const half = await held.watch(() => enter(key), 0.5);
      paths["turned back while it opens"] = [...half, ...(await held.watch(() => page.keyboard.press("Escape"))).slice(1)];
      await held.watch(() => enter(key));
      const going = await held.watch(() => page.keyboard.press("Escape"), 0.5);
      paths["turned back while it closes"] = [...going, ...(await held.watch(() => enter(key))).slice(1)];

      for (const [name, frames] of Object.entries(paths)) {
        const steps = frames.slice(1).map((next, i) => differ(frames[i], next, box));
        for (const where of ["inside", "outside"] as const) {
          const most = Math.max(...steps.map((step) => step[where]));
          // The fastest curve takes less than half of the way between two moments; a step takes all of it.
          expect(most, `${name}, ${where} the dialog: frame ${steps.findIndex((step) => step[where] === most)} of ${steps.length}`).toBeLessThanOrEqual(Math.max(0.2, 0.5 * whole[where]));
        }
      }
    });

    test("gives every control 44 px to touch on a phone, on each of its pages", async ({ page }) => {
      test.skip(page.viewportSize()!.width >= 600, "a phone's rule");
      for (const at of pages) {
        await open(page, slug, at);
        const small = () => page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>("a[href], button, input:not([type=hidden]), select, textarea, summary")]
            // A link among words is as tall as they are.
            .filter((control) => !(control.matches("a") && getComputedStyle(control).display === "inline"))
            // A state shown in a guide is a picture of a control.
            .filter((control) => !control.closest("[inert]"))
            // A box or a radio is touched by its label.
            .map((control) => (control.matches("[type=checkbox], [type=radio]") ? (control.closest("label") ?? control) : control))
            .filter((control) => control.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
            .map((control) => ({ control: control.outerHTML.slice(0, 80), ...control.getBoundingClientRect().toJSON() }))
            .filter((box) => box.width > 0 && (box.width < 43.5 || box.height < 43.5))
            .map(({ control, width, height }) => `${control} ${width}x${height}`),
        );
        // At rest: what grows into its place as the page opens is measured once it is there.
        await expect.poll(small).toEqual([]);
      }
    });
  });
}
