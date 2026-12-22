// The things of the house, drawn: a bowl, a paper window, a cedar tub, a paper lantern, and the
// night stones. All stand in the one light of the window. <Light /> goes on a page once: its
// sun is bright on the left in the morning and on the right at night (--day), and its cast is
// the soft shadow a thing leaves where it touches.

import type { ReactNode } from "react";

export function Light() {
  return (
    <svg className="lights" data-drawing="" width="0" height="0" aria-hidden="true">
      <linearGradient id="sun" x2="1" y2="0.5">
        <stop className="d-east" />
        <stop offset="0.5" className="d-east" stopOpacity="0" />
        <stop offset="0.5" className="d-west" stopOpacity="0" />
        <stop offset="1" className="d-west" />
      </linearGradient>
      <radialGradient id="cast">
        <stop offset="0.4" className="d-cast" />
        <stop offset="1" className="d-cast" stopOpacity="0" />
      </radialGradient>
    </svg>
  );
}

function Drawing({ name, box, children }: { name: string; box: string; children: ReactNode }) {
  return (
    <svg className="thing" data-thing={name} data-drawing="" viewBox={box} aria-hidden="true">
      {children}
    </svg>
  );
}

/** A shape of one material, in the light. */
function Solid({ tone, d }: { tone: string; d: string }) {
  return (
    <>
      <path className={tone} d={d} />
      <path fill="url(#sun)" d={d} />
    </>
  );
}

const fall = (cx: number, cy: number, rx: number) => <ellipse className="d-fall" cx={cx} cy={cy} rx={rx} ry={rx / 8} fill="url(#cast)" />;

export function Bowl({ empty }: { empty?: boolean }) {
  return (
    <Drawing name="bowl" box="0 0 200 134">
      {fall(100, 110, 76)}
      <Solid tone="d-clay" d="M74 100h52l-4 11q-22 5-44 0z" />
      <Solid tone="d-clay" d="M24 46c2 40 32 63 76 63s74-23 76-63z" />
      <path className="d-shade" d="M42 82c11 17 32 27 58 27s47-10 58-27q-13 10-24 5t-22 2-26-1-22-8q-10 6-22 2z" />
      <path className="d-fleck" d="M46 62h.1M62 76h.1M80 64h.1M96 85h.1M117 70h.1M139 79h.1M154 60h.1M38 54h.1M129 57h.1" />
      <ellipse className="d-clay" cx="100" cy="46" rx="76" ry="15" />
      <ellipse className="d-gloss" cx="100" cy="46" rx="76" ry="15" />
      <ellipse className="d-stone" cx="100" cy="47" rx="69" ry="11" />
      {!empty && (
        <>
          <ellipse className="d-wood" cx="100" cy="50" rx="56" ry="7" />
          <path className="d-gloss" d="M62 49q17-5 42-4-22 2-33 7z" />
        </>
      )}
      <path className="d-line" d="M19 125l129-7M33 134l127-13" />
      <Solid tone="d-wood" d="M16 121l132-7v3l-132 8zM30 130l130-12v3l-129 14z" />
    </Drawing>
  );
}

export function Screen() {
  const lattice = "M53 18v146M79 18v146M28 47h76M28 76h76M28 105h76M28 134h76";
  return (
    <Drawing name="window" box="0 0 200 196">
      {fall(100, 187, 100)}
      <Solid tone="d-wood" d="M18 8h164v166H18z" />
      <path className="d-water" d="M28 18h144v146H28z" />
      <path className="d-shade" d="M28 98h144v16H28z" />
      <path className="d-paper" d="M28 112h144v52H28z" />
      <path className="d-line" d="M104 126q34-7 68 0m-68 11q34-7 68 0m-68 11q34-7 68 0m-68 11q34-7 68 0" />
      {fall(146, 134, 30)}
      <Solid tone="d-stone" d="M126 132c2-15 12-25 23-21s15 14 16 22q-20 6-39-1z" />
      <Solid tone="d-paper" d="M28 18h76v146H28z" />
      <path className="d-line" d={lattice} transform="translate(2 2)" />
      <path className="d-bar" d={lattice} />
      <path className="d-wood" d="M28 18h4v146h-4zM100 18h7v146h-7z" />
      <path className="d-shade" d="M107 18h4v146h-4zM28 18h144v5H28zM182 8l7 6v164l-7-4z" />
      <Solid tone="d-wood" d="M14 174h172l8 7H6zM6 181h188v8H6z" />
      <path className="d-shade" d="M6 181h188v8H6z" />
      <path className="d-line" d="M23 30v48M23 98v62M177 24v66M177 112v44M40 13h62M128 13h34M16 185h56M92 186h38M144 184h40" />
    </Drawing>
  );
}

export function Tub() {
  return (
    <Drawing name="bath" box="0 0 200 150">
      {fall(100, 134, 90)}
      <Solid tone="d-wood" d="M26 58q1 46 9 66c10 10 40 14 65 14s55-4 65-14q8-20 9-66z" />
      <path className="d-line" d="M46 72l3 61M72 78l1 59M100 80v58M128 78l-1 59M154 72l-3 61M36 90q4 14 3 28M61 98q-2 10 0 24M115 92q3 16 0 32M164 88q-3 14-3 28" />
      <path className="d-hoop" d="M29 82q71 22 142 0M34 116q66 21 132 0" />
      <ellipse className="d-wood" cx="100" cy="58" rx="74" ry="17" />
      <ellipse className="d-gloss" cx="100" cy="58" rx="74" ry="17" />
      <ellipse className="d-water" cx="100" cy="59" rx="65" ry="13" />
      <path className="d-shade" d="M35 59c0-7 29-13 65-13s65 6 65 13c-10-5-34-8-65-8s-55 3-65 8z" />
      <path className="d-gloss" d="M58 64q20-7 46-5-24 2-36 8z" />
      <ellipse className="d-line" cx="126" cy="65" rx="15" ry="4" />
      <Solid tone="d-flame" d="M126 52c6 0 10 4 10 8s-4 7-10 7-10-3-10-7 4-8 10-8z" />
      <path className="d-steam" d="M76 40c-9-10 9-15 0-27M101 35c-9-10 9-15 0-27" />
    </Drawing>
  );
}

export function Lantern() {
  return (
    <Drawing name="lamp" box="0 0 140 200">
      <radialGradient id="glow" cy="0.56" r="0.62">
        <stop offset="0.12" className="d-core" />
        <stop offset="0.65" className="d-skin" />
        <stop offset="1" className="d-edge" />
      </radialGradient>
      <radialGradient id="halo">
        <stop offset="0.3" className="d-core" stopOpacity="0.45" />
        <stop offset="1" className="d-core" stopOpacity="0" />
      </radialGradient>
      <ellipse cx="70" cy="102" rx="104" ry="112" fill="url(#halo)" />
      <ellipse cx="70" cy="192" rx="62" ry="8" fill="url(#halo)" />
      <path className="d-bar" d="M70 0v28" />
      <path fill="url(#glow)" d="M46 38C18 54 8 78 8 102s10 48 38 64h48c28-16 38-40 38-64S122 54 94 38z" />
      <path className="d-rib" d="M27 54q43 9 86 0M14 74q56 12 112 0M9 94q61 13 122 0M9 116q61 13 122 0M17 136q53 12 106 0M31 154q39 9 78 0" />
      <Solid tone="d-clay" d="M44 28h52v12q-26 7-52 0zM48 164h44v10q-22 8-44 0z" />
      <ellipse className="d-clay" cx="70" cy="28" rx="26" ry="5" />
      <ellipse className="d-gloss" cx="70" cy="28" rx="26" ry="5" />
    </Drawing>
  );
}

/** A stone of the pile of nights; they are turned about, so that no two neighbours are alike. */
export function Stone({ at }: { at: number }) {
  const shape = at % 2 ? "M8 38C16 16 58 6 110 6s84 14 84 34-34 26-88 26S2 58 8 38z" : "M6 42C8 20 46 4 104 4s90 18 90 38-40 24-94 24S6 62 6 42z";
  return (
    <svg data-drawing="" viewBox="0 0 200 74" preserveAspectRatio="none" aria-hidden="true">
      {fall(100, 66, 92)}
      <Solid tone={at === 2 ? "d-clay" : "d-stone"} d={shape} />
      <path className="d-shade" d="M10 46q26 16 94 16t86-20q-6 28-88 28T10 46z" />
      <path className="d-fleck" d="M44 30h.1M66 18h.1M88 41h.1M119 21h.1M143 37h.1M162 28h.1M71 50h.1M131 51h.1" />
    </svg>
  );
}
