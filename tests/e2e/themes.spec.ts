// What every theme must hold as the browser shows it, on its own page, the fixture first
// (docs/ARCHITECTURE.md, Testing Strategy). A new theme is tried here without a change.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readValues } from "../../scripts/loop.mts";
import { themes } from "../../src/themes";
import { theme as fixture } from "../fixtures/theme/theme";
import { differ, hold, picture } from "./frames";
import { ready, withGraphics } from "./frame-page";

/** Opens the theme's page and returns what went wrong and what was asked for. */
async function open(page: Page, slug: string) {
  const seen = { errors: [] as string[], requests: [] as string[] };
  page.on("pageerror", (error) => seen.errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && !message.text().startsWith("Failed to load resource") && seen.errors.push(message.text()));
  page.on("request", (request) => seen.requests.push(request.url()));
  await page.goto(`/frame/${slug}`);
  await ready(page);
  return seen;
}

for (const { slug, name, loop } of [fixture, ...themes]) {
  test.describe(name, () => {
    test("has nothing serious for axe to find, asks no other party, and logs no error", async ({ page, baseURL }) => {
      const seen = await open(page, slug);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter(({ impact }) => impact === "serious" || impact === "critical").map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(" ")}`)).toEqual([]);
      expect(seen.requests.filter((url) => !url.startsWith(baseURL!) && !/^(data|blob):/.test(url))).toEqual([]);
      expect(seen.errors).toEqual([]);
    });

    test("has every value its preview's loop moves", async ({ page }) => {
      await open(page, slug);
      const now = await page.evaluate(readValues, loop.values);
      expect(now.filter((value) => !Number.isFinite(value))).toEqual([]);
    });

    test("stands whole where WebGL is off", async ({ page }) => {
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
          return type.startsWith("webgl") ? null : (get as (...args: unknown[]) => unknown).call(this, type, ...rest);
        } as typeof get;
      });
      const seen = await open(page, slug);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(seen.errors).toEqual([]);
    });

    test("keeps its scene whole when its files are refused", async ({ page }) => {
      // The one test here that draws the scene, in software: a rich one takes longer than most.
      test.slow();
      await withGraphics(page);
      await page.route(`**/files/${slug}/*`, (route) => route.abort());
      const seen = await open(page, slug);
      // A theme without a scene has no place for one.
      const places = await page.locator("[data-scene]").count();
      await expect(page.locator("[data-scene] canvas")).toHaveCount(places);
      expect(seen.errors).toEqual([]);
    });

    test("moves nothing endlessly for a visitor who asks for less motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, slug);
      const endless = () =>
        page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running" && animation.effect?.getTiming().iterations === Infinity).length);
      await expect.poll(endless).toBe(0);
    });

    // What an application's dialog does on a press: it comes and it goes, it and what dims the
    // page behind it, a frame at a time, and turns back from wherever it is.
    test("changes a tab without what follows it jumping", async ({ page }) => {
      await open(page, slug);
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
      await open(page, slug);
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
        document.body.insertAdjacentHTML("beforeend", '<button type="button" data-open="probe" data-probe-key="" style="position:fixed;inset:0 auto auto 0;opacity:0">Open</button>');
        document.body.append(dialog);
        document.head.insertAdjacentHTML("beforeend", "<style>body > :not(dialog, [data-probe-key]) { visibility: hidden !important; } html, body { background: #808080 !important; }</style>");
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

    test("gives every control 44 px to touch on a phone", async ({ page }) => {
      test.skip(page.viewportSize()!.width >= 600, "a phone's rule");
      await open(page, slug);
      const small = await page.evaluate(() =>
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
      expect(small).toEqual([]);
    });
  });
}
