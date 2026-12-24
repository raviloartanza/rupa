// A theme's loop (theme.ts) as what the recorder does at each frame, and the frames' shares
// among its browsers. Two of the functions run in the page: they are sent there as their own
// source, and so use nothing from outside themselves.
import type { Swing } from "../src/engine/types.ts";

/** How long every value rests at the end of a loop, in seconds, so that what eases after it
    has come to rest when the first frame follows. */
export const REST = 1;

/** How far a value has gone of its way at this moment of a loop: 0 at the start, 1 half way,
    and 0 again when the rest begins. It sets out and comes back slowly. */
export const wayAt = (seconds: number, length: number) => Math.sin(Math.PI * Math.min(1, seconds / (length - REST))) ** 2;

/** Runs in the page: what each value of a loop is now. */
export function readValues(values: Swing[]): number[] {
  return values.map(({ selector, attribute }) => {
    const element = document.querySelector<HTMLInputElement>(selector);
    if (!element) throw new Error(`the loop sets ${selector}, which the page lacks`);
    return Number(attribute ? element.getAttribute(attribute) : element.value);
  });
}

/** Runs in the page: sets each value of a loop as the hero's own control would. A field is
    told of its new value as it is when a hand moves it; an attribute is written. */
export function setValues([values, to]: [Swing[], number[]]) {
  values.forEach(({ selector, attribute }, i) => {
    const element = document.querySelector<HTMLInputElement>(selector)!;
    const next = String(Math.round(to[i] * 1000) / 1000);
    if (attribute) return element.setAttribute(attribute, next);
    const before = element.value;
    element.value = next;
    // A field may round to its own steps: it is told only of a value that changed.
    if (element.value !== before) element.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** Frames 0 to count, cut into one run for each worker: [from, to) pairs. */
export function shares(count: number, workers: number): [number, number][] {
  const cuts = Array.from({ length: Math.min(workers, count) + 1 }, (_, i) => Math.ceil((i * count) / Math.min(workers, count)));
  return cuts.slice(1).map((to, i) => [cuts[i], to]);
}
