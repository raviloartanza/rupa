// The mode as the browser wears it, and how it is changed (DESIGN.md, Lights of the room):
// the new light spreads from the switch behind a soft front, over a still picture of the old,
// so that words are whole on both sides of it.
import { pressThrough } from "../press";
import { MODE_KEY, readMode, type Mode } from "./mode";
import { announce, useClient } from "./use-client";

export type Light = "light" | "dark";

/** The last choice made here, which stands before the root has changed to it. */
let chosen: Mode | undefined;
/** The last change was made behind a view transition: what draws its own light has the new
    one at once, and not over time. */
let covered = false;

const root = () => document.documentElement;

/** The choice, or what the root wears, which stays right when storage is refused. */
const current = (): Mode => chosen ?? readMode(root().dataset.mode);

const systems = () => window.matchMedia("(prefers-color-scheme: dark)");
const lightOf = (mode: Mode): Light => (mode === "system" ? (systems().matches ? "dark" : "light") : mode);
/** The light the page wears now. Under the system's mode it is held on the root, so that a
    change of the system's waits to be spread. */
const worn = (): Light => (root().dataset.mode ?? root().dataset.scheme ?? lightOf("system")) as Light;

export const useMode = (): Mode => useClient(current, "system");
export const useLight = (): Light => useClient(worn, "dark");
export const lightAtOnce = () => covered;

/** The change of light that is under way, which a press turns round rather than cutting. */
let lighting:
  | {
      /** The light it goes to. */
      light: Light;
      /** What is to stand once it is over. */
      apply: () => void;
      drawn: boolean;
      back: boolean;
    }
  | undefined;

const spreading = () => document.getAnimations().filter((animation) => (animation.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition"));

const inSight = (element: Element) => {
  const { width, top, bottom } = element.getBoundingClientRect();
  return width > 0 && bottom > 0 && top < window.innerHeight && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
};

/** Puts on the root where the new light comes from, and how far its front has to go: what was
    pressed, else the switch where one is in sight, else the middle of the upper edge. */
function aim(pressed?: Element) {
  const source = [pressed, ...document.querySelectorAll('fieldset:has(input[name="mode"])'), ...document.querySelectorAll('[popovertarget="mode-menu"]')].find(
    (element): element is Element => !!element && inSight(element),
  );
  const box = source?.getBoundingClientRect();
  const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
  const y = box ? box.top + box.height / 2 : 0;
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  /** How wide the front is soft: narrow enough that few words are in it at once. */
  const soft = Math.max(48, reach / 12);
  const set = (name: string, value: number) => root().style.setProperty(name, `${Math.round(value)}px`);
  set("--light-x", x);
  set("--light-y", y);
  set("--light-soft", soft);
  set("--light-reach", reach + soft);
}

/** Colours that change over time by themselves, as the canvas's ground does, are there at
    once: behind the front the new light stands whole. */
function finishColours() {
  for (const animation of document.getAnimations()) if (animation instanceof CSSTransition && animation.transitionProperty.endsWith("color")) animation.finish();
}

export function setMode(mode: Mode, pressed?: Element) {
  // Said at once: a radio whose value waits for the transition springs back under the finger.
  chosen = mode;
  announce();
  const apply = () => {
    if (mode === "system") {
      delete root().dataset.mode;
      root().dataset.scheme = lightOf(mode);
    } else {
      root().dataset.mode = mode;
      delete root().dataset.scheme;
    }
    try {
      if (mode === "system") window.localStorage.removeItem(MODE_KEY);
      else window.localStorage.setItem(MODE_KEY, mode);
    } catch {
      // A browser that refuses storage still works; it just forgets.
    }
    if (covered) finishColours();
    announce();
  };
  const light = lightOf(mode);
  if (lighting) {
    lighting.apply = apply;
    if (!lighting.drawn) return;
    // Back to where it came from, the same light runs backwards, and what stands is changed
    // once it is over; to where it goes, it runs on.
    const back = light !== lighting.light;
    if (back !== lighting.back) spreading().forEach((animation) => animation.reverse());
    lighting.back = back;
    if (!back) apply();
    return;
  }
  // The light of the whole room changes over time where the browser can. Where it cannot,
  // and where the light stays as it is, what is chosen stands at once.
  covered = !!document.startViewTransition && light !== worn();
  if (!covered) return apply();
  const under = { light, apply, drawn: false, back: false };
  lighting = under;
  aim(pressed);
  // Under reduced motion nothing spreads: a short fade.
  root().dataset.lighting = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "fade" : "spread";
  const transition = document.startViewTransition(() => {
    under.apply();
    under.light = worn();
    under.drawn = true;
  });
  const over = () => {
    if (under.back) under.apply();
    if (lighting === under) lighting = undefined;
  };
  // Held until the pictures are gone: they would be crossfaded again without it.
  const gone = () => {
    if (!lighting) delete root().dataset.lighting;
  };
  void transition.finished.then(gone, gone);
  pressThrough(transition);
  void transition.ready.then(
    () => Promise.all(spreading().map((animation) => animation.finished)).then(over, over),
    over,
  );
}

/** Follows the system's light while the mode is the system's. Called once the page is up. */
export function followSystem() {
  const system = systems();
  if (!root().dataset.mode) root().dataset.scheme = lightOf("system");
  const changed = () => {
    if (current() === "system") setMode("system");
  };
  system.addEventListener("change", changed);
  return () => system.removeEventListener("change", changed);
}
