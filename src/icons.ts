// Rupa's own icons (DESIGN.md, Icons), drawn from the geometry of its logo: a grid of 24
// with the logo's four by four in it, one stroke of 2 px with butt ends, corners cut at 45
// degrees where another set would round them, and an octagon for what is round in the world.
// A solid block carries the part that acts, and no icon has more than one. Plain paths, so
// that the shell's components and the canvas's labels draw the same ones.

type Part = {
  d: string;
  /** Filled, not stroked. */
  solid?: true;
  /** What moves when the icon answers its button (shell.css). */
  part?: string;
};

const DRAWN = {
  search: [
    { d: "M13.5 16l2.5-2.5 5 5V21h-2.5z", solid: true },
    { d: "M7.5 3.5h5l4 4v5l-4 4h-5l-4-4v-5z" },
  ],
  close: [{ d: "M5.5 5.5l13 13M18.5 5.5l-13 13" }],
  pick: [
    // One face of a die, its three pips joined corner to corner.
    { d: "M6.75 6.75h3.5v3.5h3.5v3.5h3.5v3.5h-3.5v-3.5h-3.5v-3.5h-3.5z", solid: true },
    { d: "M7 3h10l4 4v10l-4 4H7l-4-4V7z" },
  ],
  how: [
    { d: "M11 16.5h2v2h-2z", solid: true },
    { d: "M9 9.5V9l2-2h2l2 2v1l-3 3v1.5" },
    { d: "M8 2.5h8L21.5 8v8L16 21.5H8L2.5 16V8z" },
  ],
  play: [{ d: "M7 3h2l8 8v2l-8 8H7z", solid: true }],
  // Two strokes, not two blocks: a block is what acts, and there is one at most.
  pause: [{ d: "M8.5 3v18M15.5 3v18" }],
  sun: [
    { d: "M10.5 8h3l2.5 2.5v3L13.5 16h-3L8 13.5v-3z", solid: true, part: "disc" },
    { d: "M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22M4.9 4.9l2.5 2.5M16.6 16.6l2.5 2.5M19.1 4.9l-2.5 2.5M7.4 16.6l-2.5 2.5", part: "rays" },
  ],
  moon: [{ d: "M8.5 3h5L10 6.5v4l3.5 3.5h4l3.5-3.5v5L15.5 21h-7L3 15.5v-7z", solid: true }],
  screen: [
    { d: "M8 19h8v2H8z", solid: true },
    { d: "M5 4h14l2 2v9l-2 2H5l-2-2V6z" },
    { d: "M12 17v2" },
  ],
  // The two pages of a theme. Demo is a page's window with a pointer in it, for the page is
  // there to be tried; Docs is an open book.
  demo: [
    { d: "M11 20H5l-2-2V6l2-2h14l2 2v5M3 8.5h18" },
    { d: "M11.5 10.5l10 6-4.3 1 2.4 3.4-2 1.4-2.4-3.5-3 3z", solid: true },
  ],
  docs: [{ d: "M4 4h5l2 2h2l2-2h5l1 1v13l-1 1h-5l-2 2h-2l-2-2H4l-1-1V5zM12 6v15" }],
  back: [{ d: "M3.5 12l7-7v14z", solid: true }, { d: "M10 12h10.5" }],
  arrow: [{ d: "M6 9l5 5h2l5-5" }],
  reset: [{ d: "M3.5 5L9 1v8z", solid: true }, { d: "M8 5h8l4 4v6l-4 4H8l-4-4v-2" }],
  copy: [
    { d: "M4 8h9l3 3v10H4z", solid: true, part: "front" },
    { d: "M9 8V5l1-1h7l3 3v9l-1 1h-3", part: "back" },
  ],
  // The sheet, ticked: the tick is cut out of it.
  copied: [{ d: "M5 3h11l3 3v15H5zM8 12.5l1.5-1.5 2 2 4-4 1.5 1.5-5.5 5.5z", solid: true }],
  plus: [{ d: "M12 4v16M4 12h16" }],
  pencil: [{ d: "M3 21l1.5-5.5L15 5h1.5L19 7.5V9L8.5 19.5z", solid: true }],
} satisfies Record<string, Part[]>;

export type IconName = keyof typeof DRAWN;
export const ICONS: Record<IconName, readonly Part[]> = DRAWN;

/** What every icon's drawing wears. */
export const FRAME = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "2",
  "stroke-linecap": "butt",
  "stroke-linejoin": "miter",
  "aria-hidden": "true",
} as const;

/** The paths of an icon, each with what it wears. */
export const pathsOf = (name: IconName): Record<string, string>[] =>
  ICONS[name].map(({ d, solid, part }) => ({ d, ...(solid && { fill: "currentColor", stroke: "none", "fill-rule": "evenodd" }), ...(part && { "data-part": part }) }));

const worn = (wears: Record<string, string>) =>
  Object.entries(wears)
    .map(([name, value]) => `${name}="${value}"`)
    .join(" ");

/** An icon as a string, for what is not a component: the canvas's labels. */
export const svgOf = (name: IconName, size: number) =>
  `<svg width="${size}" height="${size}" ${worn(FRAME)} data-icon="${name}">${pathsOf(name)
    .map((path) => `<path ${worn(path)}/>`)
    .join("")}</svg>`;
