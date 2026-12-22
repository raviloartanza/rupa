// The working drawing of one spur gear, computed from its teeth and module (in millimetres):
// pitch circle = module x teeth, outside = module x (teeth + 2), root = module x (teeth - 2.5).
// It is drawn at the largest of the usual drawing scales that fits, and its dimensions are read
// off the same numbers, so they are always true.

const SCALES = [
  { at: 5, name: "5:1" },
  { at: 2, name: "2:1" },
  { at: 1, name: "1:1" },
  { at: 0.5, name: "1:2" },
];

const [CX, CY, ROOM, UNIT] = [148, 136, 104, 1.5];

export const sizes = (teeth: number, pitch: number) => {
  const outside = pitch * (teeth + 2);
  const scale = SCALES.find(({ at }) => (outside / 2) * at * UNIT <= ROOM) ?? SCALES[SCALES.length - 1];
  return { pitchCircle: pitch * teeth, outside, root: pitch * (teeth - 2.5), scale };
};

const at = (radius: number, angle: number) => `${(CX + radius * Math.cos(angle)).toFixed(1)} ${(CY + radius * Math.sin(angle)).toFixed(1)}`;

function outline(teeth: number, tip: number, root: number) {
  const step = (Math.PI * 2) / teeth;
  return Array.from({ length: teeth }, (_, i) => {
    const middle = i * step - Math.PI / 2;
    return `${i ? "L" : "M"}${at(root, middle - step * 0.3)}L${at(tip, middle - step * 0.16)}L${at(tip, middle + step * 0.16)}L${at(root, middle + step * 0.3)}A${root.toFixed(1)} ${root.toFixed(1)} 0 0 1 ${at(root, middle + step * 0.7)}`;
  }).join("") + "Z";
}

/** An arrowhead with its point at x, y, pointing along dx, dy. */
const head = (x: number, y: number, dx: number, dy: number) => `M${x} ${y}l${-dx * 8 - dy * 2.5} ${-dy * 8 - dx * 2.5}l${dy * 5} ${dx * 5}z`;

export function Gear({ teeth, pitch }: { teeth: number; pitch: number }) {
  const real = sizes(teeth, pitch);
  const k = real.scale.at * UNIT;
  const [tip, root, mid] = [(real.outside * k) / 2, (real.root * k) / 2, (real.pitchCircle * k) / 2];
  const bore = Math.max(5, root * 0.26);
  const [below, beside] = [CY + tip + 20, CX + tip + 20];
  return (
    <svg className="gear" viewBox="0 0 312 288" role="img" aria-label={`Drawing of a gear with ${teeth} teeth, ${real.outside} millimetres outside`}>
      <path className="gear-axis" d={`M${CX} ${CY - tip - 12}V${CY + tip + 8}M${CX - tip - 12} ${CY}H${CX + tip + 8}`} />
      <path className="gear-face" d={outline(teeth, tip, root)} />
      <circle className="gear-axis" cx={CX} cy={CY} r={mid} />
      <circle className="gear-face" cx={CX} cy={CY} r={bore} />
      <path className="gear-face" d={`M${CX - bore / 4} ${CY - bore + 1}v${-bore / 4}h${bore / 2}v${bore / 4}`} />
      <path className="gear-dim" d={`M${CX - tip} ${CY}V${below + 5}M${CX + tip} ${CY}V${below + 5}M${CX - tip} ${below}H${CX + tip}`} />
      <path className="gear-dim" d={`M${CX} ${CY - mid}H${beside + 5}M${CX} ${CY + mid}H${beside + 5}M${beside} ${CY - mid}V${CY + mid}`} />
      <path className="gear-head" d={head(CX - tip, below, -1, 0) + head(CX + tip, below, 1, 0) + head(beside, CY - mid, 0, -1) + head(beside, CY + mid, 0, 1)} />
      <text className="gear-text" x={CX} y={below - 5} textAnchor="middle">
        Ø {real.outside.toFixed(1)}
      </text>
      <text className="gear-text" transform={`translate(${beside + 14} ${CY}) rotate(-90)`} textAnchor="middle">
        PCD {real.pitchCircle.toFixed(1)}
      </text>
    </svg>
  );
}
