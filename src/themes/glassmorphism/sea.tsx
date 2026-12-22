// The animals of the tanks: each drawn once, as a symbol, and used wherever one swims.

export function Animals() {
  return (
    <svg className="animals" data-drawing="" width="0" height="0" aria-hidden="true">
      <symbol id="jelly" viewBox="0 0 100 130">
        <path className="bell" d="M10 54C10 24 28 6 50 6s40 18 40 48c-7-6-13 4-20 0s-13 4-20 0-13 4-20 0-13 4-20 0Z" />
        <path d="M30 34q20-20 40 0M40 43q10-7 20 0M24 56q-9 18 2 36t-4 30M40 58q9 22-2 40t5 28M58 58q-9 24 4 38t-6 30M76 56q11 20-2 34t7 30" />
      </symbol>
      <symbol id="comb" viewBox="0 0 100 130">
        <ellipse className="bell" cx="50" cy="56" rx="30" ry="46" />
        <path className="rows" d="M50 14v86M35 20q-14 36 0 72M65 20q14 36 0 72" />
        <path d="M42 101q-14 10-8 26M58 101q14 10 8 26" />
      </symbol>
      <symbol id="fish" viewBox="0 0 130 80">
        <path className="bell" d="M6 42C26 16 66 12 94 36l28-20v52L94 48C66 72 26 68 6 42Z" />
        <path d="M50 23q8-14 26-10M34 30a6 6 0 1 0 .1 0M50 36q6 8 0 16" />
        <path className="lamps" d="M26 54h.1M40 58h.1M54 59h.1M68 56h.1M81 50h.1" />
      </symbol>
      <symbol id="spark" viewBox="0 0 100 100">
        <path className="lamps" d="M50 46h.1M30 28h.1M68 22h.1M78 58h.1M44 74h.1M16 56h.1M60 88h.1M88 36h.1M32 48h.1M60 36h.1M22 80h.1M72 74h.1" />
      </symbol>
    </svg>
  );
}

/** One animal in open water; `at` says where it swims (recipes.css). */
export function Creature({ kind, glow, at }: { kind: "jelly" | "comb" | "fish"; glow: "a" | "b" | "c" | "d"; at: string }) {
  return (
    <span className={`creature ${at}`} data-creature="" data-kind={kind} data-glow={glow} aria-hidden="true">
      <svg>
        <use href={`#${kind}`} />
      </svg>
    </span>
  );
}
