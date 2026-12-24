// The skeleton of every theme's guide (docs/PRD.md, The theme): its contents, their order, a
// component's room, the figures read from the tokens in force, and the button that plays a
// motion again. It knows no theme: a theme gives its specimens and its dress. It is drawn at
// build time with the default look; live.tsx keeps the figures to the look in force.
import type { CSSProperties } from "react";
import { CORE_TITLES, GROUPS, type Core, type Theme, type Tokens } from "../../engine/types";
import { defaultLook } from "../../engine/look";
import { resolve } from "../../engine/resolve";
import { curve } from "./curve";
import { shown } from "./figures";
import { Live } from "./live";
import type { Act, Figures, Specimen, Specimens, State } from "./types";

const FOUNDATIONS = ["Colours", "Typography", "Spacing", "Corners", "Shadows", "Motion", "Icons"] as const;

const STATE_NAMES: Record<State, string> = {
  rest: "At rest", hover: "Pointed at", focus: "Focused", active: "Pressed", disabled: "Disabled", selected: "Selected",
  checked: "Checked", invalid: "Invalid", open: "Open", empty: "Empty", busy: "Busy", current: "Current",
};

/** The colours by what they are for; `object-stage-metal` and its like follow under "Materials". */
const COLOUR_GROUPS: [string, string[]][] = [
  ["Room", ["ground", "surface", "sunken", "line", "edge"]],
  ["Words", ["ink", "ink-soft"]],
  ["Light", ["accent", "on-accent", "accent-text", "accent-soft"]],
  ["Status", ["positive", "positive-soft", "caution", "caution-soft", "danger", "danger-soft"]],
  ["Depth", ["shadow", "scrim"]],
];

/** Each level of type: its face, weight, and leading. */
const LEVELS: [name: string, face: "display" | "body", weight: string, leading: string][] = [
  ["display", "display", "weight-display", "leading-display"],
  ["title", "display", "weight-heading", "leading-display"],
  ["heading", "display", "weight-heading", "leading-display"],
  ["lead", "body", "weight-body", "leading-body"],
  ["body", "body", "weight-body", "leading-body"],
  ["small", "body", "weight-body", "leading-body"],
];

const SPACES = ["xs", "sm", "md", "lg", "xl", "2xl", "section"];
const RADII = ["control", "card", "large", "pill"];
const SHADOWS = ["control", "raised", "floating", "sunken", "pressed"];
const DURATIONS = ["press", "quick", "move", "scene"];
const EASES = ["ease-out", "ease-spring"];

const id = (name: string) => `guide-${name.toLowerCase()}`;

/** A figure: a token's value as the look in force has it. */
function Figure({ token, tokens }: { token: string; tokens: Tokens }) {
  return <span data-token={token}>{shown(token, tokens[token])}</span>;
}

/** A custom property the dress draws with, set to a token. */
const as = (name: string, token: string) => ({ [name]: `var(--${token})` }) as CSSProperties;

const colourName = (token: string) => token.replace(/^color-/, "").replace(/^.*?-(?=(metal|stone|wood|wall|glass)$)/, "");

function Swatch({ token, tokens }: { token: string; tokens: Tokens }) {
  return (
    <li className="swatch-row" style={as("--c", token)}>
      <i className="swatch-disc" aria-hidden="true" />
      <span className="swatch-name">{colourName(token)}</span>
      <Figure token={token} tokens={tokens} />
    </li>
  );
}

function Colours({ theme, tokens }: { theme: Theme; tokens: Tokens }) {
  const own = Object.keys(theme.palettes[0].own ?? {});
  const groups: [string, string[]][] = [
    ...COLOUR_GROUPS.slice(0, 3).map(([name, list]): [string, string[]] => [name, list.map((colour) => `color-${colour}`)]),
    ...(own.length ? [["Materials", own] as [string, string[]]] : []),
    ...COLOUR_GROUPS.slice(3).map(([name, list]): [string, string[]] => [name, list.map((colour) => `color-${colour}`)]),
  ];
  return (
    <div className="colour-groups">
      {groups.map(([name, list]) => (
        <div className="colour-group" data-group={name.toLowerCase()} key={name}>
          <h4>{name}</h4>
          <ul>
            {list.map((token) => (
              <Swatch token={token} tokens={tokens} key={token} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Typography({ tokens, sample }: { tokens: Tokens; sample: string }) {
  return (
    <>
      <div className="faces">
        {(["display", "body"] as const).map((face) => (
          <div className="face" data-face={face} key={face}>
            <span className="face-glyphs" aria-hidden="true">
              Aa
            </span>
            <p>
              <Figure token={`font-${face}`} tokens={tokens} />
              <span>{face === "display" ? "Headings" : "Text"}</span>
            </p>
          </div>
        ))}
      </div>
      <ul className="levels-of-type">
        {LEVELS.map(([name, face, weight, leading]) => (
          <li data-level={name} key={name}>
            <span
              className="level-sample"
              style={{ fontFamily: `var(--font-${face})`, fontSize: `var(--text-${name})`, fontWeight: `var(--${weight})`, lineHeight: `var(--${leading})` }}
            >
              {sample}
            </span>
            <span className="level-figures">
              <span>{name}</span>
              <Figure token={`text-${name}`} tokens={tokens} />
              <span>
                weight <Figure token={weight} tokens={tokens} />
              </span>
              <span>
                leading <Figure token={leading} tokens={tokens} />
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Spacing({ tokens }: { tokens: Tokens }) {
  return (
    <ul className="spaces">
      {SPACES.map((name) => (
        <li style={as("--s", `space-${name}`)} key={name}>
          <span className="space-name">{name}</span>
          <i className="space-bar" aria-hidden="true" />
          <Figure token={`space-${name}`} tokens={tokens} />
        </li>
      ))}
    </ul>
  );
}

function Corners({ tokens }: { tokens: Tokens }) {
  return (
    <ul className="corners">
      {RADII.map((name) => (
        <li style={as("--r", `radius-${name}`)} key={name}>
          <i className="corner-shape" data-corner={name} aria-hidden="true" />
          <span>{name}</span>
          <Figure token={`radius-${name}`} tokens={tokens} />
        </li>
      ))}
    </ul>
  );
}

function Shadows({ tokens }: { tokens: Tokens }) {
  return (
    <ul className="shadows">
      {SHADOWS.map((name) => (
        <li style={as("--sh", `shadow-${name}`)} key={name}>
          <span className="shadow-bench" aria-hidden="true">
            <i className="shadow-piece" data-shadow={name} />
          </span>
          <span>{name}</span>
          <Figure token={`shadow-${name}`} tokens={tokens} />
        </li>
      ))}
    </ul>
  );
}

/** The beads run along their rails and back, each in its own time, when asked. */
const RUN: Act[] = [
  { at: 0, state: "run" },
  { at: 2000, state: "" },
];

function Movement({ tokens }: { tokens: Tokens }) {
  return (
    <div className="movement" data-stage="">
      <ul className="rails">
        {DURATIONS.map((name) => (
          <li style={as("--d", `duration-${name}`)} key={name}>
            <span>{name}</span>
            <span className="rail" aria-hidden="true">
              <i className="bead" />
            </span>
            <Figure token={`duration-${name}`} tokens={tokens} />
          </li>
        ))}
      </ul>
      <ul className="curves">
        {EASES.map((name) => (
          <li key={name}>
            <svg viewBox="-4 -24 108 128" aria-hidden="true">
              <path className="curve-frame" d="M0 100V0M0 100H100" />
              <path className="curve" data-curve={name} d={curve(tokens[name])} />
            </svg>
            <span>{name.replace("ease-", "")}</span>
            <Figure token={name} tokens={tokens} />
          </li>
        ))}
      </ul>
      <button type="button" className="room-replay" data-replay={JSON.stringify(RUN)}>
        Play the motion
      </button>
    </div>
  );
}

function Icons({ icons }: { icons: Specimens["icons"] }) {
  return (
    <ul className="icons">
      {Object.entries(icons).map(([name, drawing]) => (
        <li key={name}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {drawing}
          </svg>
          <span>{name}</span>
        </li>
      ))}
    </ul>
  );
}

const FIGURE_NAMES: [keyof Figures, string][] = [
  ["colour", "Colour"],
  ["type", "Type"],
  ["corners", "Corners"],
  ["spacing", "Spacing"],
  ["shadow", "Shadow"],
];

function Room({ part, specimen, tokens }: { part: Core; specimen: Specimen; tokens: Tokens }) {
  const { about, example, states, show, style, motion, replay, size } = specimen;
  const name = `${id(part)}-name`;
  return (
    <article className="room" id={id(part)} data-room={part} data-size={size} aria-labelledby={name}>
      <header className="room-head">
        <h3 id={name}>{CORE_TITLES[part]}</h3>
        {about && <p>{about}</p>}
      </header>
      <div className="room-stage" data-stage="">
        {example}
      </div>
      <ul className="room-states" aria-label={`${CORE_TITLES[part]} in its states`}>
        {states.map((state) => (
          <li data-shown-state={state} key={state}>
            {/* A picture of the state: out of reach, and named beside it. */}
            <div className="room-pose" inert>
              {show(state === "disabled" ? { disabled: true } : ["hover", "focus", "active"].includes(state) ? { "data-state": state } : {}, state)}
            </div>
            <span className="room-state-name">{STATE_NAMES[state]}</span>
          </li>
        ))}
      </ul>
      <div className="room-notes">
        <dl className="room-style">
          {FIGURE_NAMES.filter(([key]) => style[key]?.length).map(([key, label]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>
                {style[key]!.map((token) => (
                  <span className="room-figure" key={token}>
                    {key === "colour" && <i className="room-dot" style={as("--c", token)} aria-hidden="true" />}
                    <span className="room-token">{colourName(token).replace(/^(?:text|radius|space|shadow|font|weight)-/, "")}</span>
                    <Figure token={token} tokens={tokens} />
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <div className="room-motion">
          <ul>
            {motion.map(({ when, what, duration, ease }) => (
              <li key={when}>
                <span className="room-when">{when}</span>
                <span className="room-what">{what}</span>
                {(duration || ease) && (
                  <span className="room-how">
                    {duration && <Figure token={duration} tokens={tokens} />}
                    {ease && <Figure token={ease} tokens={tokens} />}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <button type="button" className="room-replay" data-replay={JSON.stringify(replay)}>
            Play again
          </button>
        </div>
      </div>
    </article>
  );
}

export function Guide({ theme, specimens }: { theme: Theme; specimens: Specimens }) {
  const tokens = resolve(theme, defaultLook(theme));
  const groups = Object.entries(GROUPS)
    .map(([name, parts]): [string, Core[]] => [name, (parts as readonly Core[]).filter((part) => specimens.parts[part])])
    .filter(([, parts]) => parts.length);
  const contents: [string, [string, string][]][] = [
    ["Foundations", FOUNDATIONS.map((name) => [id(name), name])],
    ...groups.map(([name, parts]): [string, [string, string][]] => [name, parts.map((part) => [id(part), CORE_TITLES[part]])]),
  ];
  const found = {
    Colours: <Colours theme={theme} tokens={tokens} />,
    Typography: <Typography tokens={tokens} sample={specimens.sample} />,
    Spacing: <Spacing tokens={tokens} />,
    Corners: <Corners tokens={tokens} />,
    Shadows: <Shadows tokens={tokens} />,
    Motion: <Movement tokens={tokens} />,
    Icons: <Icons icons={specimens.icons} />,
  };
  return (
    <section className="guide" id="guide" aria-labelledby="guide-name">
      <header className="guide-head">
        <h2 id="guide-name">{specimens.title}</h2>
        <p>{specimens.lead}</p>
      </header>
      <nav className="guide-contents" aria-label="Contents of the guide">
        {contents.map(([group, links]) => (
          <div className="guide-contents-group" key={group}>
            <p>{group}</p>
            <ul>
              {links.map(([anchor, name]) => (
                <li key={anchor}>
                  <a href={`#${anchor}`}>{name}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="guide-body">
        <section className="guide-group foundations" aria-label="Foundations">
          {FOUNDATIONS.map((name) => (
            <article className="found" id={id(name)} data-found={name.toLowerCase()} aria-labelledby={`${id(name)}-name`} key={name}>
              <h3 id={`${id(name)}-name`}>{name}</h3>
              {found[name]}
            </article>
          ))}
        </section>
        {groups.map(([group, parts]) => (
          <section className="guide-group" aria-label={group} key={group}>
            <p className="guide-group-name">{group}</p>
            {parts.map((part) => (
              <Room part={part} specimen={specimens.parts[part]!} tokens={tokens} key={part} />
            ))}
          </section>
        ))}
      </div>
      <Live />
    </section>
  );
}
