// The three drawings: a hanger with its garment, a piece marked with chalk, and a cut
// pattern. Each is in two halves that come together as the thread goes down its middle.
// How far it is sewn is the custom property --joined (steps.css); without it, it is whole.
import { HANGER, toPath } from "../../rail/outline";

/** The stitches that cross the seam, each made as the needle passes it. */
function Stitches({ from, to }: { from: number; to: number }) {
  const count = Math.round((to - from) / 16);
  return (
    <g className="stitches">
      {Array.from({ length: count + 1 }, (_, i) => (
        <path key={i} d={`M112 ${from + (i * (to - from)) / count}l16 5`} style={{ "--at": ((i / (count + 1)) * 0.9).toFixed(2) } as React.CSSProperties} />
      ))}
    </g>
  );
}

const Drawing = ({ children }: { children: React.ReactNode }) => (
  <svg className="drawing" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

/** The same half, turned over for the other side. */
function Halves({ children }: { children: React.ReactNode }) {
  return (
    <>
      <g className="half half-left">{children}</g>
      <g transform="translate(240 0) scale(-1 1)">
        <g className="half half-left">{children}</g>
      </g>
    </>
  );
}

export function TryDrawing() {
  return (
    <Drawing>
      <g transform="translate(120 36) scale(2.3)" className="chalk">
        {Object.values(HANGER).map((segments, i) => (
          <path key={i} d={toPath(segments)} />
        ))}
      </g>
      <Halves>
        <path className="cloth-piece" d="M120 84 C108 84 102 76 100 68 L70 76 L34 108 L52 132 L72 118 L66 218 L120 218" />
        <path className="chalk-fine" d="M62 108 L76 94 M70 204 H120" />
      </Halves>
      <Stitches from={96} to={210} />
    </Drawing>
  );
}

export function AlterDrawing() {
  return (
    <Drawing>
      <Halves>
        <path className="cloth-piece" d="M120 40 C100 40 96 28 94 20 L56 34 C66 70 58 92 40 104 C58 140 62 178 54 214 L120 214" />
        <path className="chalk-fine" d="M58 196 H120 M84 120 V152 M84 120 l-5 9 M84 120 l5 9 M84 152 l-5 -9 M84 152 l5 -9" />
      </Halves>
      {/* The new line, in chalk, as the visitor's own marks are. */}
      <path className="chalk-mark" pathLength={1} d="M48 176 C78 162 96 188 120 176 S170 160 192 172" />
      <g className="cross" transform="translate(196 92)">
        <path pathLength={1} d="M0 0 14 13" />
        <path pathLength={1} d="M14 0 0 13" />
      </g>
      <Stitches from={56} to={206} />
    </Drawing>
  );
}

export function TakeDrawing() {
  return (
    <Drawing>
      <g className="piece">
        <Halves>
          <path className="paper-piece" d="M120 34 H62 V206 H120" />
          <path className="chalk-fine" d="M76 62 H108 M76 80 H112 M76 98 H96 M76 128 H112 M76 146 H104 M76 164 H110 M76 182 H92" />
        </Halves>
        <Stitches from={48} to={196} />
      </g>
      {/* The line it is cut along, and the shears that run it. */}
      <path className="cut-line" d="M48 20 H192 V220 H48 Z" />
      <path className="cut-done" pathLength={1} d="M48 20 H192 V220 H48 Z" />
      <g className="shears">
        <path d="M-13 -7 6 3 M-13 7 6 -3" />
        <circle cx="-16" cy="-9" r="4.5" />
        <circle cx="-16" cy="9" r="4.5" />
      </g>
    </Drawing>
  );
}
