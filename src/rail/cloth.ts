// The arithmetic of the cloth.
import { BEND } from "../motion/names";

/** Pixels the hem trails for each pixel a second of the rail. */
const DRAG = 0.022;

/** How far the hem trails its hanger, positive to the right as the panels move left. */
export const bendFor = (speed: number, width: number) => Math.min(Math.max(speed * DRAG, -BEND * width), BEND * width);

/** The widths of a variable face that a canvas can be asked for, narrowest first. */
const WIDTHS = [
  ["ultra-condensed", 50],
  ["extra-condensed", 62.5],
  ["condensed", 75],
  ["semi-condensed", 87.5],
  ["normal", 100],
  ["semi-expanded", 112.5],
  ["expanded", 125],
  ["extra-expanded", 150],
] as const;

export const stretchKeyword = (percent: number) =>
  WIDTHS.reduce((near, each) => (Math.abs(each[1] - percent) < Math.abs(near[1] - percent) ? each : near));

/**
 * The words in lines, `count` of them at most: as many as the page has. A canvas's named
 * widths can draw a word wider than the page does, which is no reason for another line.
 */
export function linesOf(words: string[], room: number, count: number, measure: (text: string) => number) {
  for (let limit = room + 1; ; limit += Math.max(room / 20, 1)) {
    const lines: string[] = [];
    for (const word of words) {
      const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
      if (lines.length && measure(joined) <= limit) lines[lines.length - 1] = joined;
      else lines.push(word);
    }
    if (lines.length <= Math.max(count, 1)) return lines;
  }
}
