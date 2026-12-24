// The journey that matters, in the engines Rupa is not built in (PRD, NFR-07). CI runs this
// file in Firefox and in WebKit, laptop and phone, beside the three Chromium sizes, which
// run it with the rest.
import { expect, test } from "@playwright/test";
import { themes } from "../../src/themes";
import { theme as fixture } from "../fixtures/theme/theme";

test("opens the gallery without an error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test("opens a theme, changes its palette, and gives its prompt and its design document", async ({ page, context, browserName }) => {
  // These engines draw without a graphics card in CI, and slowly.
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/themes/fixture");
  const inside = page.frameLocator("iframe");
  await expect(inside.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });

  const dock = page.getByRole("group", { name: "Theme dock" });
  const narrow = page.viewportSize()!.width < 600;
  if (narrow) await dock.getByRole("button", { name: /^Palette/ }).click();
  await page.getByRole("radio", { name: "Night", exact: true }).check();
  if (narrow) await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/palette=night/);
  await expect.poll(() => inside.locator("html").evaluate((root) => getComputedStyle(root).getPropertyValue("--scheme").trim())).toBe("dark");

  // An engine that refuses the clipboard gets the prompt in a sheet, to copy by hand.
  await dock.getByRole("button", { name: "Copy prompt" }).click();
  const sheet = page.getByRole("dialog", { name: "Copy it by hand" });
  await expect(page.getByRole("status").getByText("Prompt copied.").or(sheet)).toBeVisible();
  if (await sheet.isVisible()) await page.keyboard.press("Escape");

  if (narrow) await dock.getByRole("button", { name: "More" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download DESIGN.md" }).click();
  expect((await download).suggestedFilename()).toBe("DESIGN.md");
  expect(errors).toEqual([]);
});

for (const { slug, name } of [fixture, ...themes]) {
  test(`draws the page of ${name} without an error`, async ({ page }) => {
    test.slow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/frame/${slug}`);
    await expect(page.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

// Object Stage's controls move by features the engines have in different measure: whatever of it
// an engine can animate, each control has to end where it says.
test("works the controls of Object Stage", async ({ page }) => {
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/frame/object-stage");
  await expect(page.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  const room = (part: string) => page.locator(`#guide-${part} > .room-stage`);

  for (const [part, choice] of [["segmented", ".segment:nth-child(3)"], ["tabs", "[role=tab]:nth-child(3)"], ["navigation", ".place:nth-child(4)"]]) {
    const chosen = room(part).locator(choice);
    await chosen.click();
    const off = () =>
      chosen.evaluate((element) => {
        const mark = element.parentElement!.querySelector(".mark")!.getBoundingClientRect(), box = element.getBoundingClientRect();
        return Math.abs(mark.left - box.left) + Math.abs(mark.width - box.width);
      });
    await expect.poll(off, part).toBeLessThan(3);
  }

  const summary = room("menu").locator("summary"), list = room("menu").locator(".menu-list");
  await summary.click(); // the presses above shut it
  await expect(list).toHaveCSS("opacity", "1");
  await summary.click();
  // An engine may hide what closes a frame before its fade's last value: all but out is out.
  await expect.poll(() => list.evaluate((element) => Number(getComputedStyle(element).opacity))).toBeLessThan(0.05);

  const over = room("dialog").locator("dialog:modal");
  await room("dialog").locator("[data-open]").click();
  await expect(over).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(over).toHaveCount(0);
  await expect(room("dialog").locator("dialog")).toBeVisible();
  await expect(page.locator("dialog[data-leaving]")).toHaveCount(0);

  const second = room("accordion").locator("details").nth(1);
  const unfolded = () => second.evaluate((details: HTMLElement) => details.offsetHeight - details.querySelector("summary")!.offsetHeight);
  await second.locator("summary").click();
  await expect.poll(unfolded).toBeGreaterThan(20);
  await page.waitForTimeout(800); // open to the full
  // Its words stay until the fold is all but shut: how much of it is left when they are first gone.
  const bare = await second.evaluate(
    (details: HTMLElement) =>
      new Promise<number>((done) => {
        const summary = details.querySelector("summary")!, words = summary.nextElementSibling!;
        const left = () => details.offsetHeight - summary.offsetHeight, whole = left();
        let frames = 0;
        const look = () => {
          if (!words.checkVisibility()) done(left() / whole);
          else if (++frames < 200) requestAnimationFrame(look);
          else done(1);
        };
        summary.click();
        requestAnimationFrame(look);
      }),
  );
  expect(bare).toBeLessThan(0.1);
  await expect.poll(unfolded).toBeLessThan(3);

  const message = room("message").locator(".message").nth(1);
  await message.locator("[data-dismiss]").click();
  await expect(message).toBeHidden();

  await room("table").locator("th:nth-child(2) .sort").click();
  await expect(room("table").locator("tbody tr").first()).toContainText("Cone");
  expect(errors).toEqual([]);
});

test("diag: how what closes is held", async ({ page }) => {
  await page.goto("/frame/object-stage#guide-menu");
  await page.locator("html[data-ready]").waitFor({ state: "attached" });
  console.log("DIAG supports", await page.evaluate(() => [CSS.supports("selector(::details-content)"), CSS.supports("transition-behavior", "allow-discrete")].join()));
  const variants = {
    now: "",
    long: ".menu:not([open])::details-content { transition: content-visibility 2s step-end allow-discrete !important; } .accordion details:not([open])::details-content { transition: height 2s linear, content-visibility 2s step-end allow-discrete !important; }",
    kept: ".menu::details-content, .accordion details::details-content { content-visibility: visible !important; }",
  };
  for (const [name, css] of Object.entries(variants)) {
    const style = css ? await page.addStyleTag({ content: css }) : undefined;
    for (const [details, inner] of [["#guide-menu > .room-stage details.menu", ".menu-list"], ["#guide-accordion > .room-stage details:nth-child(2)", "summary + *"]]) {
      const box = page.locator(details);
      await box.scrollIntoViewIfNeeded();
      await box.evaluate((element: HTMLDetailsElement) => void (element.open = true));
      await page.waitForTimeout(900);
      const seen = await box.evaluate(
        (element: HTMLDetailsElement, inner) =>
          new Promise<string[]>((done) => {
            const part = element.querySelector<HTMLElement>(inner)!, out: string[] = [];
            let began: number | undefined;
            const look = (now: number) => {
              began ??= now;
              const pseudo = getComputedStyle(element, "::details-content");
              const moving = element.getAnimations({ subtree: true }).map((one) => (one as CSSTransition).transitionProperty);
              out.push([Math.round(now - began), element.open, pseudo.contentVisibility, part.checkVisibility(), getComputedStyle(part).opacity.slice(0, 4), element.offsetHeight, Math.round(part.getBoundingClientRect().height), moving.join("+")].join(" "));
              if (now - began < 700) setTimeout(() => requestAnimationFrame(look), 40);
              else done(out);
            };
            element.querySelector("summary")!.click();
            requestAnimationFrame(look);
          }),
        inner,
      );
      console.log(`DIAG ${name} ${inner}\n${seen.map((line) => `DIAG   ${line}`).join("\n")}`);
      await page.waitForTimeout(2200);
    }
    await style?.evaluate((node) => (node as Element).remove());
  }
});
