// The three drawings of "How it works" (DESIGN.md, Interface Components): Rupa's own, of the
// logo's blocks with its corners cut at 45 degrees, in ink, the one block that acts in the
// light of the theme in front. Each is drawn as its step ends; `MOVES` says where each part
// comes from (motion/how.ts).
import type { ReactNode } from "react";
import type { Move } from "../../motion/how";

/** A block with its corners cut, as the logo's and the icons' are. */
const block = (x: number, y: number, width: number, height: number, cut = 3) =>
  `M${x + cut} ${y}H${x + width - cut}L${x + width} ${y + cut}V${y + height - cut}L${x + width - cut} ${y + height}H${x + cut}L${x} ${y + height - cut}V${y + cut}Z`;

/** In the light of the theme in front; in ink where none is. */
const Acting = ({ d, ...rest }: { d: string; "data-how"?: string; stroke?: string; strokeWidth?: number }) => (
  <g {...rest}>
    <path d={d} />
    <path d={d} style={{ fill: "var(--light)" }} />
  </g>
);

const Drawing = ({ children }: { children: ReactNode }) => (
  <svg data-drawing="" viewBox="0 0 88 60" width="88" height="60" fill="currentColor" stroke="none" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

/** The panels of the wall: rows stand a little aside of each other, as on the canvas. */
const WALL = [-1, 0, 1, 2].flatMap((row) => [-3, -2, -1, 0, 1, 2].map((column) => ({ x: 32 + column * 28 + row * 9, y: 22 + row * 20, acts: !row && !column })));

/** A wall of panels is dragged until one stands in the middle. */
export const Explore = () => (
  <Drawing>
    <g data-how="wall">
      {WALL.map(({ x, y, acts }) => (acts ? <Acting key={`${x} ${y}`} d={block(x, y, 24, 16)} /> : <path key={`${x} ${y}`} d={block(x, y, 24, 16)} opacity="0.28" />))}
    </g>
  </Drawing>
);

/** A panel changes its colours and its letter. */
export const MakeItYours = () => (
  <Drawing>
    <g data-how="before" opacity="0" fill="none" stroke="currentColor">
      <path d={block(15, 7, 58, 46, 6)} strokeWidth="2" />
      <path d="M34 43V24l6-7h8l6 7v19M34 33h20" strokeWidth="4" />
    </g>
    <g data-how="after">
      <path d={block(14, 6, 60, 48, 6)} />
      <g fill="none" style={{ stroke: "var(--color-raised)" }}>
        {/* The same letter in a serif face: a thin stroke, a thick one, and feet. */}
        <path d="M36 43l8.5-26M39.5 34h9M31 43h10M46 43h11" strokeWidth="2" />
        <path d="M43.5 17l8.5 26" strokeWidth="5" />
      </g>
    </g>
    {/* Edged, so that it is seen on the filled panel where no theme lends it a colour. */}
    <Acting data-how="choice" d={block(60, 39, 11, 11, 2)} stroke="var(--color-raised)" strokeWidth={2} />
  </Drawing>
);

/** Where each line of the prompt lies, and how long it is. */
const LINES = [
  [16, 32],
  [24, 26],
  [32, 30],
  [40, 18],
] as const;

/** The lines of a prompt close up into one block, which goes into an agent's window. */
export const HandIt = () => (
  <Drawing>
    {LINES.map(([y, width], i) => (
      <path key={y} data-how={`line-${i}`} d={`M4 ${y}h${width}v4h-${width}Z`} opacity="0" />
    ))}
    <path d={block(45, 7, 39, 46, 6)} fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M45 18h39M50 12.5h4M58 12.5h4" fill="none" stroke="currentColor" strokeWidth="2" />
    <Acting data-how="prompt" d={block(56, 27, 17, 17)} />
  </Drawing>
);

const seen = { opacity: 1 };
const unseen = { opacity: 0 };
const at = (x: number, y: number, more = "") => ({ transform: `translate(${x}px, ${y}px)${more}` });
const rest = { transform: "none" };

export const MOVES: readonly Move[] = [
  { part: "wall", step: 0, from: at(19, -20), to: rest, length: "fly" },
  { part: "choice", step: 1, from: at(-41, 0), to: rest },
  { part: "before", step: 1, from: seen, to: unseen, after: 0.7, length: "small" },
  { part: "after", step: 1, from: unseen, to: seen, after: 0.7, length: "small" },
  // Each line goes to the middle of the four, and is gone into the block there.
  ...LINES.flatMap(([y], i): Move[] => [
    { part: `line-${i}`, step: 2, from: { transform: "none", opacity: 1 }, to: { transform: `translate(0px, ${28 - y}px) scaleX(0.55)`, opacity: 0 }, length: "small", after: 0.1 },
  ]),
  { part: "prompt", step: 2, from: unseen, to: seen, after: 0.3, length: "press" },
  { part: "prompt", step: 2, from: at(-44, -5.5), to: rest, after: 0.7 },
];
