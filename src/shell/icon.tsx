// The shell's icons as components (DESIGN.md, Icons). Each answers its button in its own
// geometry: the parts that move are moved by the styles in shell.css.
import type { CSSProperties } from "react";
import { FRAME, ICONS, pathsOf, type IconName } from "../icons";

type Drawing = { size?: number; className?: string; style?: CSSProperties };

const paths = (name: IconName) =>
  pathsOf(name).map((path, i) => (
    <path key={i} d={path.d} fill={path.fill} stroke={path.stroke} fillRule={path["fill-rule"] as "evenodd" | undefined} data-part={path["data-part"]} />
  ));

function Svg({ name, size = 20, className = "", children, ...rest }: Drawing & { name: string; children: React.ReactNode } & Record<`data-${string}`, string | undefined>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={FRAME.viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="butt"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={`icon ${className}`}
      data-icon={name}
      {...rest}
    >
      {children}
    </svg>
  );
}

export const Icon = ({ name, ...drawing }: Drawing & { name: IconName }) => (
  <Svg name={name} {...drawing}>
    {paths(name)}
  </Svg>
);

/** The arrow of a menu folds over, to point the way the menu opens or closes. */
export const Arrow = ({ up, ...drawing }: Drawing & { up?: boolean }) => (
  <Svg name="arrow" data-up={up ? "" : undefined} {...drawing}>
    {paths("arrow")}
  </Svg>
);

/** The two strokes of a pause close up into play, which is what a press would do. */
export function PlayPause({ paused, ...drawing }: Drawing & { paused: boolean }) {
  return (
    <Svg name="play-pause" data-state={paused ? "play" : "pause"} {...drawing}>
      <path d="M8.5 3v18" data-part="left" />
      <path d="M15.5 3v18" data-part="right" />
      <path d={ICONS.play[0].d} fill="currentColor" stroke="none" data-part="play" />
    </Svg>
  );
}

/** The sheet of the copy slides, and comes back ticked. */
export function CopySign({ copied, ...drawing }: Drawing & { copied: boolean }) {
  return (
    <Svg name="copy-sign" data-state={copied ? "copied" : "ready"} {...drawing}>
      <g data-part="sheets">{paths("copy")}</g>
      <g data-part="ticked">{paths("copied")}</g>
    </Svg>
  );
}

const MODE = { light: "sun", dark: "moon", system: "screen" } as const;

/** The mode in force. The sun's blocks draw in to the moon. */
export function ModeSign({ mode, ...drawing }: Drawing & { mode: keyof typeof MODE }) {
  return (
    <Svg name="mode" data-state={mode} {...drawing}>
      {(Object.keys(MODE) as (keyof typeof MODE)[]).map((one) => (
        <g key={one} data-of={one}>
          {paths(MODE[one])}
        </g>
      ))}
    </Svg>
  );
}
