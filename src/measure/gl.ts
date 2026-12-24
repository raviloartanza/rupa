// What the canvas sends to the graphics card, seen from outside: WebGL 2's own methods are
// wrapped for the length of a run, and counted for the one context the canvas draws with.
// Only the gallery's measuring page loads this.

export type Tally = {
  /** Draw calls. */
  calls: number;
  /** New pictures of videos that arrived, whether or not they were sent on. */
  videos: number;
  /** Pictures sent to the card, of videos and of stills. */
  sent: number;
  /** The processor's time in sending them, in milliseconds. */
  ms: number;
};

type Context = { canvas: unknown };
type Method = (this: Context, ...args: unknown[]) => unknown;

export function tapGL(prototype: object, stage: object) {
  const methods = prototype as Record<string, Method>;
  const undo: (() => void)[] = [];
  const none = (): Tally => ({ calls: 0, videos: 0, sent: 0, ms: 0 });
  let tally = none();
  let holding = false;
  /** Videos whose picture the card has: only these may be held back, or a slab would be black. */
  const had = new WeakSet<object>();

  const wrap = (name: string, make: (original: Method) => Method) => {
    const original = methods[name];
    methods[name] = make(original);
    undo.push(() => void (methods[name] = original));
  };

  for (const name of ["texImage2D", "texSubImage2D"]) {
    wrap(name, (original) => function (...args) {
      const source = args.at(-1) as { tagName?: string } | null | undefined;
      const tag = this.canvas === stage ? source?.tagName : undefined;
      if (tag !== "VIDEO" && tag !== "IMG") return original.apply(this, args);
      if (tag === "VIDEO") {
        tally.videos++;
        if (holding && had.has(source!)) return;
        had.add(source!);
      }
      tally.sent++;
      const before = performance.now();
      try {
        return original.apply(this, args);
      } finally {
        tally.ms += performance.now() - before;
      }
    });
  }
  for (const name of ["drawArrays", "drawElements"]) {
    wrap(name, (original) => function (...args) {
      if (this.canvas === stage) tally.calls++;
      return original.apply(this, args);
    });
  }

  return {
    /** What was sent and drawn since it was last asked. */
    take() {
      const taken = tally;
      tally = none();
      return taken;
    },
    hold(on: boolean) {
      holding = on;
    },
    restore() {
      undo.splice(0).forEach((each) => each());
    },
  };
}
