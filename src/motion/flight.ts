// The way into a theme and back, as numbers (docs/ARCHITECTURE.md, Flight): one clock that the
// canvas behind and the carrier in front both follow, and the shape that grows from a panel to
// the window. No DOM and no time of its own, so that both can be asked about any moment.

export type Box = { x: number; y: number; width: number; height: number };
export type Size = { width: number; height: number };
export type Move = { x: number; y: number };

/** The box part of the way from one to another, each edge going straight. */
export function boxAt(from: Box, to: Box, t: number): Box {
  // Written so that both ends are exact.
  const edge = (a: number, b: number) => a * (1 - t) + b * t;
  const x = edge(from.x, to.x);
  const y = edge(from.y, to.y);
  return { x, y, width: edge(from.x + from.width, to.x + to.width) - x, height: edge(from.y + from.height, to.y + to.height) - y };
}

/** A curve of the four numbers of a cubic-bezier, as `cubic-bezier()` reads them. */
export function curveOf(numbers: string): (t: number) => number {
  const [x1, y1, x2, y2] = numbers.split(",").map(Number);
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let [low, high] = [0, 1];
    for (let i = 0; i < 40; i++) {
      const middle = (low + high) / 2;
      if (at(x1, x2, middle) < t) low = middle;
      else high = middle;
    }
    return at(y1, y2, (low + high) / 2);
  };
}

/** How far past the window the shape grows, so that its round corners leave it. */
const past = (radius: number) => Math.ceil(radius * (1 - Math.SQRT1_2)) + 1;

/**
 * The shape that grows from `panel` to the window, at `p` of the way: what is seen of it
 * (`clip`), where the page of the theme stands in it at its own shape, where the film of the
 * panel does, and how the four boxes that round its corners stand. Nothing is stretched: the
 * page and the film are moved and scaled alike in both directions, and the boxes only moved.
 */
export function shapeOf(panel: Box, win: Size, radius: number) {
  const out = past(radius);
  // The window and a little more, wherever the panel stands: what of it was past an edge comes
  // to the middle with the rest, and nothing seen is uncovered on the way.
  const end = { x: -out, y: -out, width: win.width + out * 2, height: win.height + out * 2 };
  // The page in the panel: at its own shape, large enough to fill it, from its top and its left
  // side, where its words begin: what the panel has no room for is cut at the right alone.
  const small = Math.max(panel.width / win.width, panel.height / win.height);
  const start = { x: panel.x, y: panel.y, width: win.width * small, height: win.height * small };
  const whole = { x: 0, y: 0, ...win };
  /** Each of the four is large enough for the shape at either end, and its corners. */
  const size = { width: Math.max(end.width, panel.width) + radius * 2, height: Math.max(end.height, panel.height) + radius * 2 };

  return (p: number) => {
    const clip = boxAt(panel, end, p);
    const page = boxAt(start, whole, p);
    const scale = Math.max(clip.width / panel.width, clip.height / panel.height);
    const film = { x: clip.x + (clip.width - panel.width * scale) / 2, y: clip.y + (clip.height - panel.height * scale) / 2, scale };
    const right = clip.x + clip.width - size.width;
    const bottom = clip.y + clip.height - size.height;
    // Top left, bottom right, top right, bottom left, and then what they hold, each moved from
    // the one that holds it: the last comes out where the window is.
    const moves: [Move, Move, Move, Move, Move] = [
      { x: clip.x, y: clip.y },
      { x: right - clip.x, y: bottom - clip.y },
      { x: 0, y: clip.y - bottom },
      { x: clip.x - right, y: bottom - clip.y },
      { x: -clip.x, y: -bottom },
    ];
    return { clip, page: { x: page.x, y: page.y, scale: page.width / win.width }, film, clips: { size, moves } };
  };
}

export type FlightClock = ReturnType<typeof createFlightClock>;

/**
 * The time of one flight, in milliseconds: first the panel is lifted and straightened
 * (`lift`), then it grows (`grow`, along `curve`). It runs towards the window or back, and can
 * be turned at any moment, going on from where it is.
 */
export function createFlightClock({ now, lift, grow, curve, towards = 1, held = false }: { now: number; lift: number; grow: number; curve: (t: number) => number; towards?: 1 | -1; held?: boolean }) {
  const total = lift + grow;
  let way = towards;
  let base = towards === 1 ? 0 : total;
  let since = now;
  let still = held;
  const at = (time: number) => (still ? base : Math.min(total, Math.max(0, base + way * (time - since))));
  return {
    lift,
    grow,
    curve,
    get towards() {
      return way;
    },
    /** Made held, it stands where it starts until `go`. */
    get held() {
      return still;
    },
    go(time: number) {
      since = time;
      still = false;
    },
    state(time: number) {
      const here = at(time);
      return { at: here, lift: lift ? Math.min(1, here / lift) : 1, p: curve(Math.max(0, here - lift) / grow) };
    },
    turn(next: 1 | -1, time: number) {
      base = at(time);
      since = time;
      way = next;
    },
    /** When, on the same clock, it comes to its end. */
    end(time: number) {
      return time + (way === 1 ? total - at(time) : at(time));
    },
  };
}
