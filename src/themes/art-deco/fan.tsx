// Fans about one pivot, the figure this theme is built on.

/** A point `radius` out from the pivot, `degrees` from upright. */
export const out = (degrees: number, radius: number) =>
  `${(radius * Math.sin((degrees * Math.PI) / 180)).toFixed(2)} ${(-radius * Math.cos((degrees * Math.PI) / 180)).toFixed(2)}`;

/** A blade from `from` to `to` degrees, out to `radius`. */
export const blade = (from: number, to: number, radius: number) => `M0 0 L${out(from, radius)} A${radius} ${radius} 0 0 1 ${out(to, radius)} Z`;

/** Half a sun. Its blades, rim, and hub are drawn by the style sheet, which also opens it. */
export function Sunburst({ className }: { className: string }) {
  return <span className={`sunburst ${className}`} aria-hidden="true" />;
}
