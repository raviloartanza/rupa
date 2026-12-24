// The fixture's guide: one plain specimen of each core component. It proves the skeleton and
// the contract, and it is the shape a new theme's guide starts from. Its words are the almanac's.
import type { ReactNode } from "react";
import type { Part } from "../../../src/engine/types";
import { PARTS } from "../../../src/engine/types";
import { STATES, type Specimen, type Specimens, type State } from "../../../src/frame/guide/types";

/** What a state puts on the control, beside the pose the skeleton hands over. */
const SAID: Partial<Record<State, object>> = {
  checked: { defaultChecked: true },
  invalid: { "aria-invalid": true },
  selected: { "data-selected": "", "aria-current": true },
  current: { "aria-current": "page" },
  open: { "data-shown": "" },
  busy: { "aria-busy": true },
  empty: { "data-empty": "" },
};

/** Each component, with `on` put on the control its state belongs to. */
const DRAW: Record<Part, (on: object, state: State) => ReactNode> = {
  button: (on) => (
    <button type="button" className="button" {...on}>
      Cast off
    </button>
  ),
  link: (on) => (
    <a className="link" href="#guide-link" {...on}>
      Tide tables
    </a>
  ),
  segmented: (on, state) => (
    <div className="segments" role="group" aria-label="Which tide">
      <button type="button" className="button" aria-pressed={state === "selected"} {...on}>
        Ebb
      </button>
    </div>
  ),
  menu: (on, state) => (
    <details className="menu" open={state === "open"}>
      <summary className="button" {...on}>
        More
      </summary>
      <button type="button" className="button">
        Print the week
      </button>
    </details>
  ),
  input: (on) => <input className="input" type="text" aria-label="Vessel on the slip" defaultValue="Marigold" {...on} />,
  textarea: (on) => <textarea className="input" aria-label="Line for the log" defaultValue="Wind west, light." {...on} />,
  search: (on, state) => <input className="input" type="search" aria-label="Find a station" placeholder="Find a station" defaultValue={state === "empty" ? "" : "Skerrow"} {...on} />,
  select: (on) => (
    <select className="select" aria-label="Harbour to show" {...on}>
      <option>Amberly Quay</option>
    </select>
  ),
  checkbox: (on) => (
    <label className="check">
      <input className="checkbox" type="checkbox" {...on} />
      <span>Before dawn</span>
    </label>
  ),
  radio: (on) => (
    <label className="check">
      <input className="checkbox radio" type="radio" {...on} />
      <span>Low water</span>
    </label>
  ),
  switch: (on) => (
    <label className="check">
      <input className="switch" type="checkbox" role="switch" {...on} />
      <span>With swell</span>
    </label>
  ),
  slider: (on) => <input className="slider" type="range" min="0" max="3" step="0.1" aria-label="Draught of the boat" defaultValue="1.4" {...on} />,
  navigation: (on) => (
    <nav className="places" aria-label="Almanac, shown">
      <a className="link" href="#guide-navigation" {...on}>
        Forecast
      </a>
    </nav>
  ),
  tabs: (on, state) => (
    <div className="tabs">
      <div role="tablist" aria-label="Which range">
        <button type="button" role="tab" aria-selected={state === "selected"} {...on}>
          Today
        </button>
      </div>
    </div>
  ),
  accordion: (on, state) => (
    <details className="fold" open={state === "open"}>
      <summary {...on}>Why two tides a day?</summary>
      <p>The moon pulls, and the earth turns under it.</p>
    </details>
  ),
  card: (on) => (
    <article className="card" {...on}>
      <p>Dunmorrow, sheltered and shallow.</p>
    </article>
  ),
  list: (on) => (
    <ul className="list">
      <li data-status="caution">
        <a className="link" href="#guide-list" {...on}>
          Amberly lock
        </a>
        <span className="status">Slow</span>
      </li>
    </ul>
  ),
  table: (on, state) => (
    <table className="table">
      <thead>
        <tr>
          <th scope="col">High water</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            {state === "empty" ? (
              <span {...on}>No tides yet</span>
            ) : (
              <a className="link" href="#guide-table" {...on}>
                06:42
              </a>
            )}
          </td>
        </tr>
      </tbody>
    </table>
  ),
  badge: (on) => (
    <span className="badge" data-status="positive" {...on}>
      Open
    </span>
  ),
  avatar: (on, state) => (
    <span className="avatar" role="img" aria-label="Keeper of the slip" {...on}>
      {state === "empty" ? "" : "KS"}
    </span>
  ),
  tooltip: (on) => (
    <span className="tip">
      <button type="button" className="button" aria-label="What a height is" {...on}>
        ?
      </button>
      <span role="tooltip">Metres above the lowest tide.</span>
    </span>
  ),
  dialog: (on) => (
    <dialog className="dialog" open aria-label="Following a harbour" {...on}>
      <p>Follow this harbour?</p>
      <button type="button" className="button">
        Not now
      </button>
    </dialog>
  ),
  message: (on) => (
    <p className="message" data-status="positive" role="status" {...on}>
      The tables are up to date.
    </p>
  ),
  progress: (on, state) => <progress className="progress" max="100" value={state === "busy" ? undefined : state === "empty" ? 0 : 40} aria-label="Tables fetched" {...on} />,
  empty: (on) => (
    <div className="empty" {...on}>
      <p>No alerts set</p>
    </div>
  ),
};

const specimen = (part: Part): Specimen => ({
  about: "Drawn plainly, so that what it is made of is all there is to see.",
  example: DRAW[part]({ "data-part": part }, "rest"),
  states: [...STATES[part]],
  show: (pose, state) => DRAW[part]({ ...pose, ...SAID[state] }, state),
  style: { colour: ["color-accent", "color-surface"], corners: ["radius-control"] },
  motion: [{ when: "Pointed at", what: "It answers the pointer", duration: "duration-quick", ease: "ease-out" }],
  replay: [
    { at: 0, on: "[data-part]", state: "hover" },
    { at: 600, on: "[data-part]", state: "" },
  ],
});

export const specimens: Specimens = {
  title: "What it is made of",
  lead: "Every part of the look, one at a time.",
  sample: "Skerrow",
  icons: { Anchor: <path d="M12 4v16M5 13a7 7 0 0 0 14 0M9 7h6" /> },
  parts: Object.fromEntries(PARTS.map((part) => [part, specimen(part)])),
};
