// The chalk drawing of the rail and of a hanger, made from the outline.
import { CLIPS, HANGER, HANGER_BOX, toPath } from "./outline";

const [left, top, width, height] = HANGER_BOX.view;

/** Hook, shoulders, bar, and the two clips that grip the cloth. */
export function Hanger() {
  return (
    <svg className="hanger" viewBox={`${left} ${top} ${width} ${height}`} aria-hidden="true" focusable="false">
      {Object.entries(HANGER).map(([part, segments]) => (
        <g key={part}>
          <path className="chalk-grain" d={toPath(segments)} />
          <path className="chalk-line" pathLength={1} d={toPath(segments)} />
        </g>
      ))}
      {CLIPS.map((clip) => (
        <g key={clip.x} className="clip">
          <rect x={clip.x - clip.width / 2} y={clip.y} width={clip.width} height={clip.height} rx={0.8} />
          <path d={`M${clip.x - clip.width / 2 + 0.6} ${clip.y + 1.9}h${clip.width - 1.2}`} />
        </g>
      ))}
    </svg>
  );
}

/** The rail: the two edges of a tube, drawn from one side of the page to the other. */
export function RailLine() {
  return (
    <svg className="rail-line" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="chalk-grain" d="M0 0.6H100M0 9.4H100" />
      <path className="chalk-line" d="M0 0.6H100M0 9.4H100" />
      <path className="chalk-shine" d="M0 3.4H100" />
    </svg>
  );
}
