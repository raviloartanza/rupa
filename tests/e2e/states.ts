// What a stranger's controls have to show in their states (docs/research/theme-styles.md, What
// every theme has to reach), measured in the browser as it computes them.
import type { Page } from "@playwright/test";

/** Everything a keyboard stops at. */
const CONTROLS = 'button, a[href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

type Colour = [number, number, number, number];
type Seen = { read: (colour: string) => Colour; ground: (from: Element | null) => Colour; contrast: (one: Colour, two: Colour) => number };

/** Puts into the page what reads a colour, finds the one something lies on, and weighs two. */
const see = (page: Page) =>
  page.evaluate(() => {
    const pen = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })!;
    const read = (colour: string): Colour => {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = colour;
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const ground = (from: Element | null) => {
      const layers: Colour[] = [];
      for (let one = from; one; one = one.parentElement) {
        const layer = read(getComputedStyle(one).backgroundColor);
        if (layer[3] > 0) layers.push(layer);
        if (layer[3] === 1) break;
      }
      return layers.reverse().reduce((under, [r, g, b, a]) => [r * a + under[0] * (1 - a), g * a + under[1] * (1 - a), b * a + under[2] * (1 - a), 1] as Colour, [255, 255, 255, 1] as Colour);
    };
    const light = ([r, g, b]: Colour) => {
      const [x, y, z] = [r, g, b].map((part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * x + 0.7152 * y + 0.0722 * z;
    };
    const contrast = (one: Colour, two: Colour) => (Math.max(light(one), light(two)) + 0.05) / (Math.min(light(one), light(two)) + 0.05);
    (window as unknown as { seen: Seen }).seen = { read, ground, contrast };
  });

/** Draws every room and opens every menu and question, so that each control stands to be tried. */
export async function laidOut(page: Page) {
  await page.addStyleTag({ content: "* { content-visibility: visible !important; }" });
  await page.evaluate(() => document.querySelectorAll("details").forEach((one) => (one.open = true)));
}

/** The focused controls under `within` whose ring is under 3:1 to what lies beside it, or that have none. */
export async function unringed(page: Page, within = "body") {
  await see(page);
  // A key first, so that focus() shows as it does for a keyboard.
  await page.keyboard.press("Shift");
  return page.evaluate(
    ({ within, controls }) => {
      const { read, ground, contrast } = (window as unknown as { seen: Seen }).seen;
      const shown = (one: Element) => one.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) && one.getClientRects().length > 0 && !one.closest("[inert]");
      const found: string[] = [];
      for (const one of document.querySelectorAll<HTMLElement>(`${within} :is(${controls})`)) {
        if (!shown(one) || one.matches(":disabled")) continue;
        // A control may show its focus on itself, on what is drawn in its place, or on its line.
        const near = [one, one.nextElementSibling, one.parentElement].filter((each): each is HTMLElement => each instanceof HTMLElement);
        const before = near.map((each) => getComputedStyle(each).boxShadow);
        one.focus({ preventScroll: true });
        if (document.activeElement !== one || !one.matches(":focus-visible")) continue;
        let ratio = 0;
        const ringed = near.find((each) => {
          const style = getComputedStyle(each);
          return style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0 && style.opacity !== "0";
        });
        if (ringed) {
          const style = getComputedStyle(ringed);
          // A ring drawn inside lies on the element's own face.
          ratio = contrast(read(style.outlineColor), ground(parseFloat(style.outlineOffset) < 0 ? ringed : ringed.parentElement));
        } else {
          const at = near.findIndex((each, i) => getComputedStyle(each).boxShadow !== before[i]);
          const colour = at < 0 ? undefined : getComputedStyle(near[at]).boxShadow.match(/(?:rgba?|oklch|oklab|color)\([^)]*\)/)?.[0];
          if (colour) ratio = contrast(read(colour), ground(near[at].parentElement));
        }
        if (ratio < 3) found.push(`${one.tagName.toLowerCase()}.${one.className} "${one.textContent?.trim().slice(0, 20)}" in ${one.closest("[id], [data-field], section, footer")?.getAttribute("data-field") ?? one.closest("[id]")?.id}: ${ratio.toFixed(2)}`);
        one.blur();
      }
      return found;
    },
    { within, controls: CONTROLS },
  );
}

/** The shut controls and the empty fields under `within` whose words are under 4.5:1 on what they lie on. */
export async function unread(page: Page, within: string) {
  await see(page);
  return page.evaluate((within) => {
    const { read, ground, contrast } = (window as unknown as { seen: Seen }).seen;
    const found: string[] = [];
    const weigh = (one: Element, colour: string, what: string) => {
      const ratio = contrast(read(colour), ground(one));
      if (ratio < 4.5) found.push(`${what} ${one.tagName.toLowerCase()}.${one.className} in ${one.closest("[data-ground]")?.getAttribute("data-ground")}: ${ratio.toFixed(2)}`);
    };
    for (const one of document.querySelectorAll(`${within} :is(:disabled, [aria-disabled="true"], .check:has(:disabled), .switch input:disabled + span):not(option)`)) {
      // A box or a rail that holds no word says it by its shape.
      if (one.textContent?.trim() || one.matches("input.input, select")) weigh(one, getComputedStyle(one).color, "shut");
    }
    for (const one of document.querySelectorAll(`${within} input[placeholder]`)) weigh(one, getComputedStyle(one, "::placeholder").color, "empty");
    return found;
  }, within);
}

/** What is chosen or ticked under `within` by a fill that is under 3:1 to what it lies on. */
export async function unfilled(page: Page, within: string) {
  await see(page);
  return page.evaluate((within) => {
    const { ground, contrast } = (window as unknown as { seen: Seen }).seen;
    const found: string[] = [];
    for (const one of document.querySelectorAll(`${within} :is(.card[aria-current="true"], .entry[aria-current="true"], .link[aria-current="page"], tr[aria-selected="true"], .checkbox:checked, .button-main:not(:disabled), .badge[data-status="positive"], .avatar:not([data-empty]))`)) {
      const ratio = contrast(ground(one), ground(one.parentElement));
      if (ratio < 3) found.push(`${one.tagName.toLowerCase()}.${one.className} in ${one.closest("[data-ground]")?.getAttribute("data-ground")}: ${ratio.toFixed(2)}`);
    }
    return found;
  }, within);
}

/** What is chosen, current, sorted, or ticked, and can be pressed: the guide's posed copies, which
    are inert, and its own contents aside. */
export const CHOSEN = [
  'button[aria-pressed="true"]',
  '[role="tab"][aria-selected="true"]',
  'tr[tabindex][aria-selected="true"]',
  'a[aria-current]:not([aria-current="false"])',
  'button[aria-current]:not([aria-current="false"])',
  "[aria-sort] button",
  "input:checked",
]
  .map((one) => `${one}:not(:is(.room-pose, .guide-contents) *):visible`)
  .join(", ");
