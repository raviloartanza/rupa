// Rill's own composition of the drop, which no prompt carries: the cover and its title travel as one
// from the tall body to the short one, the rows of the queue come one after another, and in the
// opening the side drops fly in from far off. The look's script (motion.js) parts the drop, says
// where every part stands in both layouts, and places it; this places Rill's a second time, in the
// same frame.
import { clamp, mix, soft } from "./motion.js";

export type Box = { left: number; top: number; width: number; height: number; radius?: number; type?: number; indent?: number };
/** What a drop says after each frame it lays (the event "drop:laid"). */
export type Laid = {
  p: number;
  gathered: number;
  moving: boolean;
  of: (part: Element) => { closed: Box; open: Box };
  place: (part: Element, box: Box) => void;
};

const ahead = (p: number) => 1 - (1 - p) ** 3; // the way across, of two parts that change sides
const shrunk = (p: number) => 1 - (1 - p) ** 2.4; // and the way their sizes go

/** Where one of two parts that change sides stands at p of the way: across and in size ahead of its
    way down. */
export function between(from: Box, to: Box, p: number): Box {
  const across = ahead(p), size = shrunk(p);
  const share: Record<string, number> = { left: across, top: p, indent: across };
  return Object.fromEntries(Object.keys(from).map((name) => [name, mix(from[name as keyof Box]!, to[name as keyof Box]!, share[name] ?? size)])) as Box;
}

/** Where the second of the two stands at p: held to the first as the first stands now, so that they
    travel as one and arrive together. One that starts under the first goes across and only then up
    beside it, round the first and not through it; one already beside it is held by its middle, and
    draws in toward it as the first grows smaller. */
export function beside([began, ends]: [Box, Box], from: Box, to: Box, p: number): Box {
  const first = between(began, ends, p);
  const middle = (box: Box) => box.left + box.width / 2, under = from.top >= began.top + began.height;
  const hold = (box: Box) => box.top + box.height * (under ? 1 : 0.5); // the first's foot, or its middle
  const down = under ? soft(clamp((p - 0.35) / 0.55)) : shrunk(p);
  return {
    ...between(from, to, p),
    left: middle(first) + mix(from.left - middle(began), to.left - middle(ends), ahead(p)),
    top: hold(first) + mix(from.top - hold(began), to.top - hold(ends), down),
  };
}

/** How far the row at `i` from the top has come when the drop is p of the way open. The first begins
    while the neck still holds it to the body. */
export const arrived = (p: number, i: number) => soft(clamp((p - 0.3 - i * 0.08) / 0.22));

/** A side drop of the opening: a bead far off on its own side, which grows as it runs home. */
export function flight(i: number, home: Box, whole: Box, gathered: number): Box {
  const way = soft(gathered), size = home.width * mix(0.3, 0.7, way);
  const angle = i * 2.6 + 2.4, far = (1 - way) * whole.width * 0.62;
  return {
    left: home.left + home.width / 2 - size / 2 + Math.cos(angle) * far,
    top: home.top + home.height / 2 - size / 2 + Math.sin(angle) * far * 0.7,
    width: size,
    height: size,
    radius: size / 2,
  };
}

/** Places Rill's parts over what the script has laid. */
export function compose(drop: HTMLElement, { p, gathered, moving, of, place }: Laid) {
  if (moving) {
    const [cover, title] = drop.querySelectorAll<HTMLElement>("[data-beside]");
    const picture = of(cover), words = of(title);
    place(cover, between(picture.closed, picture.open, p));
    place(title, beside([picture.closed, picture.open], words.closed, words.open, p));
    for (const line of title.querySelectorAll<HTMLElement>("[data-morph]")) place(line, between(of(line).closed, of(line).open, p));
  }
  if (gathered > 0 && gathered < 1) {
    const body = of(drop.querySelector('[data-morph="box"]:not([data-later])')!).closed;
    drop.querySelectorAll<HTMLElement>('[data-morph="box"][data-later]').forEach((side, i) => {
      place(side, flight(i, of(side).closed, body, gathered));
      side.style.removeProperty("--glass");
    });
  }
  const queue = drop.querySelector<HTMLElement>(".queue");
  if (!queue) return;
  queue.style.opacity = moving ? "1" : "";
  [queue.querySelector<HTMLElement>("h2")!, ...queue.querySelectorAll<HTMLElement>("li")].forEach((row, i) => {
    const share = arrived(p, i);
    row.style.opacity = moving ? share.toFixed(3) : "";
    row.style.translate = moving ? `0 ${((1 - share) * 0.75).toFixed(3)}em` : "";
  });
}
