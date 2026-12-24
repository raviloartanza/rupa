/** A curve of `cubic-bezier()` on a square of 100, drawn from the lower left. */
export function curve(value: string): string {
  const [a, b, c, d] = (value.match(/-?\d*\.?\d+/g) ?? [0, 0, 1, 1]).map(Number);
  const at = (x: number, y: number) => `${+(x * 100).toFixed(1)} ${+(100 - y * 100).toFixed(1)}`;
  return `M${at(0, 0)}C${at(a, b)} ${at(c, d)} ${at(1, 1)}`;
}
