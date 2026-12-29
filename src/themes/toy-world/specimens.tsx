// Toy World's guide: every component as a toy from the same box, at work in Whirligig. Nothing
// here reaches a prompt but the markup of each example.
import type { CSSProperties } from "react";
import type { Specimens } from "../../frame/guide/types";
import { Bearer, Engine, Isle, Loupe, Worried } from "./drawings";

const PLACES = [
  ["Harbour", <path d="M4 14h16l-3 5H7zM11 3v11M11 4l7 8h-7zM9 6l-5 8h5z" key="i" />],
  ["Observatory", <path d="M5 20v-8a7 7 0 0 1 14 0v8zM11 5h2v7h-2zM3 20h18" key="i" />],
  ["Garden", <path d="M12 4a3 3 0 0 1 3 3 3 3 0 0 1 0 6 3 3 0 0 1-6 0 3 3 0 0 1 0-6 3 3 0 0 1 3-3zM12 8.500a1.500 1.500 0 1 0 .01 0M12 16v6M12 20q4 0 5-3" key="i" />],
  ["Workshop", <path d="M10 3h4l.500 3 2.500-1 3 3-2 2.500 3 1v4l-3 .500 1 2.500-3 3-2.500-2-.500 3h-4l-.500-3-2.500 1-3-3 2-2.500-3-.500v-4l3-.500-1-2.500 3-3 2.500 2zM12 9.500a2.500 2.500 0 1 0 .01 0z" key="i" />],
] as const;

const BOATS = [
  ["Periwinkle", "At the quay", "positive"],
  ["Marmalade", "Due at noon", "caution"],
  ["Old Biscuit", "Aground", "danger"],
] as const;

const at = (done: number) => ({ "--done": done }) as CSSProperties;

export const specimens: Specimens = {
  title: "The toy box",
  lead: "Everything on the planet, and everything round it, is moulded from one material.",
  sample: "Whirligig",
  icons: {
    Boat: <path d="M3 14h18l-3 6H6zM11 3v11M11 4l8 8h-8zM9 6l-5 8h5" />,
    Flag: <path d="M6 22V3M6 4h13l-4 4.500 4 4.500H6" />,
    Planet: <path d="M12 4a8 8 0 1 0 .01 0zM4 12q8 4 16 0M9 5q-3 7 1 14" />,
    Sun: <path d="M12 8a4 4 0 1 0 .01 0zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500 19 19M5 19l1.500-1.500M17.500 6.500 19 5" />,
    Moon: <path d="M15 3a9 9 0 1 0 6 14 8 8 0 0 1-6-14z" />,
    Star: <path d="m12 3 2.600 5.600 6 .800-4.400 4.200 1.100 6-5.300-3-5.300 3 1.100-6L3.400 9.400l6-.800z" />,
    Flower: <path d="M12 4a3 3 0 0 1 3 3 3 3 0 0 1 0 6 3 3 0 0 1-6 0 3 3 0 0 1 0-6 3 3 0 0 1 3-3zM12 8.500a1.500 1.500 0 1 0 .01 0M12 16v6" />,
    Gear: <path d="M10 3h4l.500 3 2.500-1 3 3-2 2.500 3 1v4l-3 .500 1 2.500-3 3-2.500-2-.500 3h-4l-.500-3-2.500 1-3-3 2-2.500-3-.500v-4l3-.500-1-2.500 3-3 2.500 2zM12 9.500a2.500 2.500 0 1 0 .01 0z" />,
    Crate: <path d="M4 6h16v14H4zM4 10h16M4 16h16M7 10l10 6" />,
    Train: <path d="M4 8h7v9H4zM11 11h6a4 4 0 0 1 4 4v2H11M7 8V5h3M7 20a2 2 0 1 0 .01 0M16 20a2 2 0 1 0 .01 0" />,
    Tree: <path d="M12 3a6 6 0 0 1 4 10.500A5 5 0 0 1 12 16a5 5 0 0 1-4-2.500A6 6 0 0 1 12 3zM12 16v6M8 22h8" />,
    Anchor: <path d="M12 6a2 2 0 1 0-.01 0M12 8v13M7 11h10M4 14c0 4 4 7 8 7s8-3 8-7" />,
  },
  parts: {
    button: {
      about: "A moulded key that lifts to the hand and goes down onto its side.",
      example: (
        <div className="actions" data-part="button">
          <button type="button" className="button button-main">
            Set sail
          </button>
          <button type="button" className="button">
            Turn the planet
          </button>
          <button type="button" className="button button-round" aria-label="Add a crate">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <button type="button" className="button" disabled>
            Sails are out
          </button>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "disabled", "busy"],
      show: (pose, state) => (
        <div className="stack">
          <button type="button" className="button button-main" aria-busy={state === "busy" || undefined} {...pose}>
            Load
          </button>
          <button type="button" className="button" aria-busy={state === "busy" || undefined} {...pose}>
            Wait
          </button>
        </div>
      ),
      replay: [
        { at: 0, on: ".button", state: "hover" },
        { at: 700, on: ".button", state: "hover active" },
        { at: 1100, on: ".button", state: "" },
      ],
    },
    switch: {
      about: "A flap with the sun on it, which turns over to the moon.",
      size: "low",
      example: (
        <div className="choices">
          <label className="check" data-part="switch">
            <input type="checkbox" role="switch" className="switch" defaultChecked />
            <span>Lamps at dusk</span>
          </label>
          <label className="check">
            <input type="checkbox" role="switch" className="switch" />
            <span>Night on the planet</span>
          </label>
          <label className="check">
            <input type="checkbox" role="switch" className="switch plain" defaultChecked />
            <span>Trains running</span>
          </label>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => <input type="checkbox" role="switch" className="switch" aria-label="Lamps" defaultChecked={state === "checked"} {...pose} />,
      replay: [
        { at: 0, on: "input", press: true },
        { at: 1100, on: "input", press: true },
      ],
    },
    slider: {
      about: "A wooden rail with a wheel on it, filled as far as you have rolled it.",
      size: "low",
      example: (
        <label className="field" data-part="slider">
          <span>How fast the train runs</span>
          <input type="range" min="0" max="100" defaultValue="60" />
        </label>
      ),
      states: ["rest", "hover", "focus", "active", "disabled"],
      show: (pose) => <input type="range" aria-label="Wind" min="0" max="100" defaultValue="55" style={{ "--value": 0.55 } as CSSProperties} {...pose} />,
      replay: [
        { at: 0, on: "input", value: "15" },
        { at: 700, on: "input", value: "95" },
        { at: 1500, on: "input", value: "60" },
      ],
    },
    checkbox: {
      about: "A hole in the board that a gold peg drops into.",
      size: "low",
      example: (
        <div className="choices">
          <label className="check" data-part="checkbox">
            <input type="checkbox" className="checkbox" defaultChecked />
            <span>Load the blue crates</span>
          </label>
          <label className="check">
            <input type="checkbox" className="checkbox" />
            <span>Ring the bell at noon</span>
          </label>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => <input type="checkbox" className="checkbox" aria-label="Crates" defaultChecked={state === "checked"} {...pose} />,
      replay: [
        { at: 0, on: "label:nth-child(2) input", press: true },
        { at: 900, on: "label:nth-child(2) input", press: true },
      ],
    },
    input: {
      about: "A slot pressed into the material, which lifts when you write in it.",
      example: (
        <div className="fields">
          <label className="field">
            <span>Name your boat</span>
            <input className="input" type="text" defaultValue="Periwinkle" autoComplete="off" />
          </label>
          <label className="field" data-part="input">
            <span>Crates aboard</span>
            <input className="input" type="text" inputMode="numeric" defaultValue="lots" aria-invalid="true" autoComplete="off" />
            <span className="error">
              <Worried />
              Count them in figures, such as 6.
            </span>
          </label>
        </div>
      ),
      states: ["rest", "hover", "focus", "invalid", "disabled"],
      show: (pose, state) => <input className="input" type="text" aria-label="Boat" defaultValue={state === "invalid" ? "??" : "Plum"} aria-invalid={state === "invalid" || undefined} {...pose} />,
      replay: [
        { at: 0, on: ".input", state: "hover" },
        { at: 700, on: ".input", state: "focus" },
        { at: 1800, on: ".input", state: "" },
      ],
    },
    segmented: {
      about: "Keys in a tray, and a block that hops to the one you take.",
      size: "low",
      example: (
        <div className="segments" data-part="segmented" role="group" aria-label="Weather at sea">
          {["Calm", "Breezy", "Squall"].map((words) => (
            <button type="button" className="segment" aria-pressed={words === "Calm"} key={words}>
              {words}
            </button>
          ))}
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "selected", "disabled"],
      show: (pose, state) => (
        <div className="segments" role="group" aria-label="Tide">
          <button type="button" className="segment" aria-pressed={state === "selected"} {...pose}>
            Low
          </button>
          <button type="button" className="segment" aria-pressed={state !== "selected"} disabled={state === "disabled"}>
            High
          </button>
        </div>
      ),
      replay: [
        { at: 0, on: ".segment:nth-child(2)", press: true },
        { at: 900, on: ".segment:nth-child(3)", press: true },
        { at: 1800, on: ".segment:nth-child(1)", press: true },
      ],
    },
    link: {
      about: "Words on a strip of tape that rises to cover them.",
      size: "low",
      example: (
        <nav className="row" data-part="link" aria-label="Notes on the planet">
          <a className="link" href="#guide-link">
            Tide table
          </a>
          <a className="link" href="#guide-link" aria-current="page">
            Star chart
          </a>
          <a className="link" href="#guide-link">
            Seed list
          </a>
        </nav>
      ),
      states: ["rest", "hover", "focus", "active", "current"],
      show: (pose, state) => (
        <a className="link" href="#guide-link" aria-current={state === "current" ? "page" : undefined} {...pose}>
          Seed list
        </a>
      ),
      replay: [
        { at: 0, on: ".link:first-child", state: "hover" },
        { at: 900, on: ".link:first-child", state: "" },
      ],
    },
    menu: {
      about: "A key that drops a tray of little pieces, each with its own stud.",
      size: "tall",
      example: (
        <details className="menu" data-part="menu" open>
          <summary className="button">Crate 12</summary>
          <div className="menu-list">
            <button type="button" className="menu-item">
              Load it
            </button>
            <button type="button" className="menu-item">
              Label it
            </button>
            <button type="button" className="menu-item" disabled>
              Peek inside
            </button>
            <button type="button" className="menu-item" data-tone="danger">
              Drop it overboard
            </button>
          </div>
        </details>
      ),
      states: ["rest", "hover", "focus", "active", "open", "disabled"],
      show: (pose, state) => (
        <details className="menu" open={state === "open"}>
          <summary className="button" aria-disabled={state === "disabled" || undefined} data-state={pose["data-state"]}>
            More
          </summary>
          <div className="menu-list">
            <button type="button" className="menu-item">
              Load
            </button>
            <button type="button" className="menu-item">
              Label
            </button>
          </div>
        </details>
      ),
      replay: [
        { at: 0, on: "details", attr: ["open", null] },
        { at: 500, on: "details", attr: ["open", ""] },
        { at: 1200, on: ".menu-item:nth-child(2)", state: "hover" },
        { at: 2000, on: ".menu-item:nth-child(2)", state: "" },
      ],
    },
    textarea: {
      about: "The same slot, deeper, for a longer note.",
      example: (
        <label className="field" data-part="textarea">
          <span>A note for the harbour master</span>
          <textarea className="input" rows={3} defaultValue="The blue crates are fragile. Please stack them on the left, where the gulls cannot reach." />
        </label>
      ),
      states: ["rest", "hover", "focus", "invalid", "disabled"],
      show: (pose, state) => <textarea className="input" rows={2} aria-label="Note" defaultValue={state === "invalid" ? "" : "Mind the step."} aria-invalid={state === "invalid" || undefined} {...pose} />,
      replay: [
        { at: 0, on: ".input", state: "hover" },
        { at: 700, on: ".input", state: "focus" },
        { at: 1800, on: ".input", state: "" },
      ],
    },
    search: {
      about: "A round-ended slot with a loupe that tips, and a bead that runs while it looks.",
      size: "wide",
      example: (
        <div className="search" data-part="search">
          <Loupe />
          <input type="search" className="input" aria-label="Find a place" placeholder="Find a place" defaultValue="Dome" autoComplete="off" />
          <button type="button" className="clear" aria-label="Clear the search" />
        </div>
      ),
      states: ["rest", "hover", "focus", "empty", "busy", "disabled"],
      show: (pose, state) => (
        <div className="search" aria-busy={state === "busy" || undefined}>
          <Loupe />
          <input type="search" className="input" aria-label="Find" placeholder="Find" defaultValue={state === "empty" || state === "disabled" ? "" : "Mill"} autoComplete="off" {...pose} />
          <button type="button" className="clear" aria-label="Clear" />
        </div>
      ),
      replay: [
        { at: 0, on: ".input", state: "focus" },
        { at: 500, on: ".search", attr: ["aria-busy", "true"] },
        { at: 2600, on: ".search", attr: ["aria-busy", null] },
        { at: 2600, on: ".input", state: "" },
      ],
    },
    select: {
      about: "A slot with a tray of choices that drops beneath it.",
      example: (
        <label className="field" data-part="select">
          <span>Which quay</span>
          <select className="select" defaultValue="2">
            <option value="1">North quay, by the light</option>
            <option value="2">Old quay, by the market</option>
            <option value="3">Far quay, past the mill</option>
          </select>
        </label>
      ),
      states: ["rest", "hover", "focus", "open", "disabled"],
      show: (pose, state) => (
        <div className="picked">
          <select className="select" aria-label="Quay" defaultValue="2" {...pose} data-state={state === "open" ? "open" : pose["data-state"]}>
            <option value="1">North</option>
            <option value="2">Old</option>
          </select>
          {state === "open" && (
            <div className="menu-list">
              <span className="menu-item">North</span>
              <span className="menu-item">Old</span>
            </div>
          )}
        </div>
      ),
      replay: [
        { at: 0, on: ".select", state: "hover" },
        { at: 900, on: ".select", state: "focus" },
        { at: 1800, on: ".select", state: "" },
      ],
    },
    radio: {
      about: "Holes of which one holds a glass marble.",
      size: "low",
      example: (
        <div className="choices" data-part="radio" role="radiogroup" aria-label="Paint for the hull">
          {["Rose", "Sunflower", "Sky"].map((words) => (
            <label className="check" key={words}>
              <input type="radio" className="radio" name="g-hull" defaultChecked={words === "Rose"} />
              <span>{words}</span>
            </label>
          ))}
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => <input type="radio" className="radio" aria-label="Sky" name={`g-state-${state}`} defaultChecked={state === "checked"} {...pose} />,
      replay: [
        { at: 0, on: "label:nth-child(2) input", press: true },
        { at: 900, on: "label:nth-child(3) input", press: true },
        { at: 1800, on: "label:nth-child(1) input", press: true },
      ],
    },
    navigation: {
      about: "Signposts for the places, the one you stand in lifted and hopping.",
      size: "wide",
      example: (
        <nav className="places" data-part="navigation" aria-label="Places of the planet">
          {PLACES.map(([name, icon]) => (
            <a className="spot" href="#guide-navigation" aria-current={name === "Harbour" ? "page" : undefined} key={name}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {icon}
              </svg>
              <span>{name}</span>
            </a>
          ))}
        </nav>
      ),
      states: ["rest", "hover", "focus", "active", "current"],
      show: (pose, state) => (
        <nav className="places" aria-label="Sample">
          <a className="spot" href="#guide-navigation" aria-current={state === "current" ? "page" : undefined} {...pose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {PLACES[2][1]}
            </svg>
            <span>Garden</span>
          </a>
        </nav>
      ),
      replay: [
        { at: 0, on: ".spot:nth-child(2)", state: "hover" },
        { at: 800, on: ".spot:nth-child(2)", press: true },
        { at: 2000, on: ".spot:nth-child(1)", press: true },
        { at: 2000, on: ".spot:nth-child(2)", state: "" },
      ],
    },
    tabs: {
      about: "The same hopping block over the chapters of one thing, and its page pops up beneath.",
      example: (
        <div className="tabs" data-part="tabs">
          <div role="tablist" aria-label="About the harbour">
            {["Tides", "Cargo", "Gulls"].map((words, at) => (
              <button type="button" role="tab" id={`g-tab-${at}`} aria-selected={at === 0} aria-controls={`g-panel-${at}`} tabIndex={at === 0 ? undefined : -1} key={words}>
                {words}
              </button>
            ))}
          </div>
          <div role="tabpanel" id="g-panel-0" aria-labelledby="g-tab-0">
            <p>High water at noon and midnight. Boats come in on it.</p>
          </div>
          <div role="tabpanel" id="g-panel-1" aria-labelledby="g-tab-1" hidden>
            <p>Apples, rope, one piano. Heavy things go low and in the middle.</p>
          </div>
          <div role="tabpanel" id="g-panel-2" aria-labelledby="g-tab-2" hidden>
            <p>Three of them. They do not pay for their berth.</p>
          </div>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "selected", "disabled"],
      show: (pose, state) => (
        <div role="tablist" aria-label="Sample">
          <button type="button" role="tab" aria-selected={state === "selected"} {...pose}>
            Cargo
          </button>
        </div>
      ),
      replay: [
        { at: 0, on: "[role=tab]:nth-child(2)", press: true },
        { at: 1000, on: "[role=tab]:nth-child(3)", press: true },
        { at: 2000, on: "[role=tab]:nth-child(1)", press: true },
      ],
    },
    accordion: {
      about: "Drawers, each with a gold knob that turns as it opens.",
      size: "tall",
      example: (
        <div className="accordion" data-part="accordion">
          <details name="g-ask" open>
            <summary>Why does the boat lean?</summary>
            <p>One side is heavier. Carry a crate across and she sits level.</p>
          </details>
          <details name="g-ask">
            <summary>When do the stars come out?</summary>
            <p>When the light goes. Turn the flap and the windows light too.</p>
          </details>
          <details name="g-ask">
            <summary aria-disabled="true">What is under the mill?</summary>
            <p>Nobody has looked.</p>
          </details>
        </div>
      ),
      states: ["rest", "hover", "focus", "open", "disabled"],
      show: (pose, state) => (
        <div className="accordion">
          <details open={state === "open"}>
            <summary aria-disabled={state === "disabled" || undefined} data-state={pose["data-state"]}>
              Tides?
            </summary>
            <p>Twice a day.</p>
          </details>
        </div>
      ),
      replay: [
        { at: 0, on: "details:nth-child(2) summary", press: true },
        { at: 1400, on: "details:nth-child(1) summary", press: true },
      ],
    },
    card: {
      about: "A tray with a thick side, and a pennant on the one you chose.",
      size: "wide",
      example: (
        <div className="cards" data-part="card">
          <article className="card" aria-current="true">
            <h4 className="card-title">Harbour</h4>
            <p>Load the boat evenly, or she lists.</p>
          </article>
          <article className="card">
            <h4 className="card-title">Garden</h4>
            <p>Mix two paints and grow a flower.</p>
          </article>
          <article className="card">
            <h4 className="card-title">Workshop</h4>
            <p>Set the gears so the last one turns.</p>
          </article>
        </div>
      ),
      states: ["rest", "hover", "focus", "selected"],
      show: (pose, state) => (
        <article className="card" aria-current={state === "selected" ? "true" : undefined} {...pose}>
          <h4 className="card-title">Dome</h4>
          <p>Join the stars.</p>
        </article>
      ),
      replay: [
        { at: 0, on: ".card:nth-child(2)", state: "hover" },
        { at: 800, on: ".card:nth-child(2)", press: true },
        { at: 2000, on: ".card:nth-child(2)", state: "" },
        { at: 2200, on: ".card:nth-child(1)", press: true },
      ],
    },
    list: {
      about: "Rows with a coloured stud each, which slide toward the hand.",
      example: (
        <div className="list" data-part="list">
          {BOATS.map(([name, words, tone], at) => (
            <a className="entry" href="#guide-list" aria-current={at === 0 ? "true" : undefined} data-status={tone} key={name}>
              <strong>{name}</strong>
              <span className="status">{words}</span>
            </a>
          ))}
        </div>
      ),
      states: ["rest", "hover", "focus", "selected"],
      show: (pose, state) => (
        <div className="list">
          <a className="entry" href="#guide-list" aria-current={state === "selected" ? "true" : undefined} data-status="caution" {...pose}>
            <strong>Plum</strong>
            <span className="status">Due</span>
          </a>
        </div>
      ),
      replay: [
        { at: 0, on: ".entry:nth-child(2)", state: "hover" },
        { at: 800, on: ".entry:nth-child(2)", press: true },
        { at: 2000, on: ".entry:nth-child(2)", state: "" },
        { at: 2200, on: ".entry:nth-child(1)", press: true },
      ],
    },
    table: {
      about: "A score board whose headings are keys, and whose rows hop into their new order.",
      size: "wide",
      example: (
        <div className="table-wrap" role="region" aria-label="Scores on the planet" tabIndex={0} data-part="table">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">
                  <button type="button" className="sort">
                    Boat
                  </button>
                </th>
                <th scope="col">
                  <button type="button" className="sort">
                    Quay
                  </button>
                </th>
                <th scope="col" className="num">
                  <button type="button" className="sort">
                    Crates
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {[["Periwinkle", "North", "12"], ["Marmalade", "Old", "7"], ["Old Biscuit", "Far", "21"]].map(([name, quay, crates], at) => (
                <tr aria-current={at === 1 ? "true" : undefined} key={name}>
                  <td>{name}</td>
                  <td>{quay}</td>
                  <td className="num">{crates}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
      states: ["rest", "hover", "focus", "selected", "empty"],
      show: (pose, state) => (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">
                <button type="button" className="sort" data-state={state === "focus" ? "focus" : undefined}>
                  Boat
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {state === "empty" ? (
              <tr className="none">
                <td>None yet</td>
              </tr>
            ) : (
              <tr aria-current={state === "selected" ? "true" : undefined} data-state={state === "hover" ? "hover" : undefined}>
                <td>Plum</td>
              </tr>
            )}
          </tbody>
        </table>
      ),
      replay: [
        { at: 0, on: "th:nth-child(3) .sort", press: true },
        { at: 1200, on: "th:nth-child(3) .sort", press: true },
        { at: 2400, on: "th:nth-child(1) .sort", press: true },
      ],
    },
    badge: {
      about: "A stamped tag with a stud that says which kind it is.",
      size: "low",
      example: (
        <div className="row" data-part="badge">
          <span className="badge" data-status="positive">
            Level
          </span>
          <span className="badge" data-status="caution">
            Leaning
          </span>
          <span className="badge" data-status="danger">
            Aground
          </span>
          <span className="badge">New crate</span>
        </div>
      ),
      states: ["rest"],
      show: () => <span className="badge">Sailing</span>,
      replay: [],
    },
    avatar: {
      about: "A peg figure in a coat with the letters of a name.",
      size: "low",
      example: (
        <div className="row" data-part="avatar">
          <span className="avatar" role="img" aria-label="Ada, ashore">
            <b>AD</b>
            <i data-status="positive" />
          </span>
          <span className="avatar" role="img" aria-label="Bram, at sea">
            <b>BR</b>
            <i data-status="caution" />
          </span>
          <span className="avatar vacant" role="img" aria-label="Nobody yet">
            <b />
          </span>
        </div>
      ),
      states: ["rest", "empty"],
      show: (pose, state) => (
        <span className={state === "empty" ? "avatar vacant" : "avatar"} role="img" aria-label={state === "empty" ? "Nobody" : "Cleo"} {...pose}>
          <b>{state === "empty" ? "" : "CL"}</b>
        </span>
      ),
      replay: [],
    },
    tooltip: {
      about: "A speech bubble that pops up over what you point at.",
      size: "low",
      example: (
        <span className="tip" data-part="tooltip">
          <button type="button" className="button button-round" aria-label="About flags" aria-describedby="g-tip">
            ?
          </button>
          <span className="tip-tag" role="tooltip" id="g-tip">
            A flag marks a place you finished.
          </span>
        </span>
      ),
      states: ["rest", "hover", "focus"],
      show: (pose, state) => (
        <span className="tip" {...(state === "hover" || state === "focus" ? { "data-state": "hover" } : {})}>
          <button type="button" className="button button-round" aria-label="About" {...pose}>
            ?
          </button>
          <span className="tip-tag" role="tooltip">
            Place done
          </span>
        </span>
      ),
      replay: [
        { at: 0, on: ".tip", state: "hover" },
        { at: 1800, on: ".tip", state: "" },
      ],
    },
    dialog: {
      about: "A box that hops up over the dimmed world to ask one thing.",
      example: (
        <dialog className="card dialog" data-part="dialog" data-name="unload" aria-labelledby="g-ask-title" open>
          <h4 id="g-ask-title">Unload the whole boat?</h4>
          <p>The crates go back on the quay. Your flag stays where it is.</p>
          <div className="actions" data-end="">
            <button type="button" className="button" data-close="">
              Unload
            </button>
            <button type="button" className="button button-main" data-close="">
              Keep them
            </button>
          </div>
        </dialog>
      ),
      states: ["open", "busy"],
      show: (pose, state) => (
        <dialog className="card dialog" aria-label="Unload" open {...pose}>
          <p>Unload?</p>
          <button type="button" className="button" aria-busy={state === "busy" || undefined}>
            Unload
          </button>
        </dialog>
      ),
      replay: [
        { at: 0, on: "dialog", attr: ["open", null] },
        { at: 900, on: "dialog", attr: ["open", ""] },
      ],
    },
    message: {
      about: "A note that a small figure holds up, its coat the colour of the news.",
      size: "wide",
      example: (
        <div className="message" data-part="message" role="status" data-status="positive">
          <Bearer />
          <p>Your boat has sailed. She sat perfectly level.</p>
          <button type="button" className="button button-round" data-dismiss="" aria-label="Put the note away">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      ),
      states: ["rest", "busy"],
      show: (pose, state) => (
        <div className="message" role="status" data-status={state === "busy" ? "caution" : "positive"} aria-busy={state === "busy" || undefined} {...pose}>
          {state === "busy" ? <span className="loop" /> : <Bearer />}
          <p>{state === "busy" ? "Loading" : "Sailed"}</p>
        </div>
      ),
      replay: [
        { at: 0, on: ".message", attr: ["hidden", ""] },
        { at: 600, on: ".message", attr: ["hidden", null] },
      ],
    },
    progress: {
      about: "The little train on its track, as far along as the work has come.",
      size: "low",
      example: (
        <div className="track" data-part="progress" role="progressbar" aria-label="Flags planted" aria-valuemin={0} aria-valuemax={4} aria-valuenow={2} style={at(0.5)}>
          <Engine />
          <output>2/4</output>
        </div>
      ),
      states: ["rest", "busy", "empty"],
      show: (_, state) =>
        state === "busy" ? (
          <div className="loop" role="progressbar" aria-label="Loading" aria-busy="true" />
        ) : (
          <div className="track" role="progressbar" aria-label="Flags" aria-valuemin={0} aria-valuemax={4} aria-valuenow={state === "empty" ? 0 : 3} style={at(state === "empty" ? 0 : 0.75)}>
            <Engine />
            <output>{state === "empty" ? "0/4" : "3/4"}</output>
          </div>
        ),
      replay: [
        { at: 0, attr: ["style", "--done: 0"], on: ".track" },
        { at: 900, attr: ["style", "--done: 1"], on: ".track" },
        { at: 2600, attr: ["style", "--done: 0.5"], on: ".track" },
      ],
    },
    empty: {
      about: "A small island with a bare pole, waiting for its flag.",
      size: "tall",
      example: (
        <div className="empty" data-part="empty">
          <Isle />
          <h4>No flags on this island</h4>
          <p>Finish a place and its flag flies here.</p>
          <button type="button" className="button button-main">
            Find a place
          </button>
        </div>
      ),
      states: ["empty"],
      show: () => (
        <div className="empty">
          <Isle />
          <p>No flags yet.</p>
        </div>
      ),
      replay: [],
    },
  },
};
