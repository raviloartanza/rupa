// Rill's songs and their covers, invented. Each song has its own tempo, its own way of flowing
// (scale, warp, twist, seed), and its own order of the three colours of the liquid: which leads,
// which follows, which lights. The covers are drawn here, in the colours of the look in force.
import type { ReactNode } from "react";

export type Song = { title: string; by: string; record: string; seconds: number; tempo: number; form: string; tones: string };

export const SONGS: Song[] = [
  { title: "Salt Hours", by: "Vela Marin", record: "Low Water", seconds: 245, tempo: 90, form: "1.05 2.1 1.1 0", tones: "0 1 2" },
  { title: "Night Ferry", by: "Orrin Vale", record: "Crossings", seconds: 218, tempo: 72, form: "0.82 2.25 -1.4 3", tones: "2 0 1" },
  { title: "Paper Lanterns", by: "The Slow Arcade", record: "Summer Annex", seconds: 176, tempo: 112, form: "1.15 1.5 1.7 7", tones: "1 2 0" },
  { title: "Glasshouse Rain", by: "Ines Harbor", record: "Field Notes", seconds: 312, tempo: 66, form: "0.9 1.9 0.8 11", tones: "2 1 0" },
  { title: "Copper Morning", by: "Juno Reyes", record: "Kettle", seconds: 201, tempo: 98, form: "1.1 2.3 -0.9 5", tones: "0 2 1" },
];

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

const FLAME = "var(--liquid-glass-flame)";
const BLOOM = "var(--liquid-glass-bloom)";
const COLD = "var(--liquid-glass-cold)";
const DEEP = "var(--liquid-glass-deep)";

/** A wave across the square, `lift` high, at `y`, filled down to the foot. */
const wave = (y: number, lift: number, fill: string) => <path d={`M0 ${y}C20 ${y - lift} 34 ${y + lift} 56 ${y}S86 ${y - lift} 100 ${y - lift / 3}V100H0Z`} style={{ fill }} />;

/** One drawing for each song, on a square of 100. */
const ART: ReactNode[] = [
  <>
    <rect width="100" height="100" style={{ fill: DEEP }} />
    <circle cx="62" cy="36" r="22" style={{ fill: COLD }} />
    {wave(46, 16, FLAME)}
    {wave(66, 13, BLOOM)}
    {wave(84, 10, DEEP)}
  </>,
  <>
    <rect width="100" height="100" style={{ fill: DEEP }} />
    {[46, 36, 26, 16].map((r, i) => (
      <circle cx="50" cy="66" r={r} style={{ fill: i % 2 ? DEEP : COLD }} key={r} />
    ))}
    {wave(68, 7, FLAME)}
    {wave(82, 6, DEEP)}
  </>,
  <>
    <rect width="100" height="100" style={{ fill: BLOOM }} />
    <circle cx="33" cy="37" r="20" style={{ fill: FLAME }} />
    <circle cx="66" cy="55" r="25" style={{ fill: DEEP }} />
    <circle cx="66" cy="55" r="11" style={{ fill: COLD }} />
    <circle cx="30" cy="76" r="10" style={{ fill: COLD }} />
  </>,
  <>
    <rect width="100" height="100" style={{ fill: DEEP }} />
    {[8, 24, 40, 56, 72, 88].map((x, i) => (
      <rect x={x} y={(i * 17) % 44} width="7" height={40 + ((i * 29) % 30)} rx="3.5" style={{ fill: i % 3 === 0 ? BLOOM : COLD }} key={x} />
    ))}
    {wave(82, 9, FLAME)}
  </>,
  <>
    <rect width="100" height="100" style={{ fill: FLAME }} />
    <circle cx="50" cy="56" r="30" style={{ fill: BLOOM }} />
    <circle cx="50" cy="56" r="17" style={{ fill: COLD }} />
    {wave(62, 8, DEEP)}
  </>,
];

// Marked as a picture of the invented album: a prompt's outline names the drawing without its shapes.
export function Cover({ song }: { song: number }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" data-still="">
      {ART[song % ART.length]}
    </svg>
  );
}
