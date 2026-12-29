// Kinetic Type's guide: every component drawn with words and rules alone, at work in Makeready.
// Nothing here reaches a prompt but the markup of each example.
import type { CSSProperties } from "react";
import type { Specimens } from "../../frame/guide/types";

const at = (value: number) => ({ "--value": value }) as CSSProperties;

/** A figure that fills its column as far as its share says, stretched by the browser alone. */
function Fill({ figure, share }: { figure: string; share: number }) {
  return (
    <div className="progress-fill" style={at(share)}>
      <svg viewBox="0 0 1000 711" preserveAspectRatio="none" aria-hidden="true">
        <text x="0" y="711" fontSize="1000" textLength="1000" lengthAdjust="spacingAndGlyphs">
          {figure}
        </text>
      </svg>
    </div>
  );
}

const ROOMS = ["Programme", "Speakers", "Workshops", "Tickets"];

const HOURS = [
  ["10:00", "Broad nib, slow hand", "Composing room", "6"],
  ["11:30", "Nine weights of one letter", "Main hall", "84"],
  ["14:00", "Hinting is not dead", "Press floor", "31"],
] as const;

export const specimens: Specimens = {
  title: "The specimen book",
  lead: "Every part of the festival is set in type and ruled with lines. Nothing else was needed.",
  sample: "Makeready",
  icons: {
    Onward: <path d="M2 11h15l-6-6 2-2 9 9-9 9-2-2 6-6H2z" />,
    Down: <path d="M11 2h2v15l6-6 2 2-9 9-9-9 2-2 6 6z" />,
    Add: <path d="M10 2h4v8h8v4h-8v8h-4v-8H2v-4h8z" />,
    Less: <path d="M2 10h20v4H2z" />,
    Close: <path d="m5 2 7 7 7-7 3 3-7 7 7 7-3 3-7-7-7 7-3-3 7-7-7-7z" />,
    Done: <path d="m2 13 3-3 4 4L19 4l3 3L9 20z" />,
    Note: <path d="M10 2h4v6l5-3 2 4-5 3 5 3-2 4-5-3v6h-4v-6l-5 3-2-4 5-3-5-3 2-4 5 3z" />,
    Paragraph: <path d="M9 3h12v3h-2v15h-3V6h-2v15h-3v-8H9a5 5 0 0 1 0-10z" />,
  },
  parts: {
    button: {
      about: "A word on a rule, which widens to the pointer and is widest while pressed.",
      example: (
        <div className="actions" data-part="button">
          <button type="button" className="button button-main" data-label="Get a pass">
            Get a pass
          </button>
          <button type="button" className="button" data-label="Floor plan">
            Floor plan
          </button>
          <button type="button" className="button button-quiet" data-label="Not now">
            Not now
          </button>
          <button type="button" className="button button-glyph" aria-label="Add to my day">
            +
          </button>
          <button type="button" className="button" data-label="Sold out" disabled>
            Sold out
          </button>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "disabled", "busy"],
      show: (pose, state) => (
        <button type="button" className="button" data-label="Print" aria-busy={state === "busy" || undefined} {...pose}>
          Print
        </button>
      ),
      replay: [
        { at: 0, on: ".button", state: "hover" },
        { at: 900, on: ".button", state: "hover active" },
        { at: 1300, on: ".button", state: "" },
      ],
    },
    link: {
      about: "A word with a hair rule that thickens, printed in reverse where you stand.",
      size: "low",
      example: (
        <nav className="row" data-part="link" aria-label="Notes for visitors">
          <a className="link" href="#guide-link">
            House rules
          </a>
          <a className="link" href="#guide-link" aria-current="page">
            Floor plan
          </a>
          <a className="link" href="#guide-link">
            Press kit
          </a>
        </nav>
      ),
      states: ["rest", "hover", "focus", "active", "current"],
      show: (pose, state) => (
        <a className="link" href="#guide-link" aria-current={state === "current" ? "page" : undefined} {...pose}>
          Press kit
        </a>
      ),
      replay: [
        { at: 0, on: ".link:first-child", state: "hover" },
        { at: 900, on: ".link:first-child", state: "" },
      ],
    },
    segmented: {
      about: "Words in a row, the chosen one heavy and wide, with a bar that travels under it.",
      size: "low",
      example: (
        <div className="segments" data-part="segmented" role="group" aria-label="Sitting">
          {["Morning", "Noon", "Night"].map((words) => (
            <button type="button" className="segment" data-label={words} aria-pressed={words === "Morning"} key={words}>
              {words}
            </button>
          ))}
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "selected", "disabled"],
      show: (pose, state) => (
        <div className="segments" role="group" aria-label="Sitting">
          <button type="button" className="segment" data-label="Early" aria-pressed={state === "selected"} {...pose}>
            Early
          </button>
          <button type="button" className="segment" data-label="Late" aria-pressed={state !== "selected"} disabled={state === "disabled"}>
            Late
          </button>
        </div>
      ),
      replay: [
        { at: 0, on: ".segment:nth-child(2)", press: true },
        { at: 1000, on: ".segment:nth-child(3)", press: true },
        { at: 2000, on: ".segment:nth-child(1)", press: true },
      ],
    },
    menu: {
      about: "A word with a plus that turns, and a column of choices ruled off under it.",
      size: "tall",
      example: (
        <details className="menu" data-part="menu" open>
          <summary className="button" data-label="Sort talks">
            Sort talks
          </summary>
          <div className="menu-list">
            <button type="button" className="menu-item">
              By hour
            </button>
            <button type="button" className="menu-item">
              By room
            </button>
            <button type="button" className="menu-item" disabled>
              By rating
            </button>
            <button type="button" className="menu-item" data-status="danger">
              Clear my day
            </button>
          </div>
        </details>
      ),
      states: ["rest", "hover", "focus", "active", "open", "disabled"],
      show: (pose, state) => (
        <details className="menu" open={state === "open"}>
          <summary className="button" data-label="More" aria-disabled={state === "disabled" || undefined} data-state={pose["data-state"]}>
            More
          </summary>
          <div className="menu-list">
            <button type="button" className="menu-item">
              Share
            </button>
            <button type="button" className="menu-item">
              Print
            </button>
          </div>
        </details>
      ),
      replay: [
        { at: 0, on: "details", attr: ["open", null] },
        { at: 700, on: "details", attr: ["open", ""] },
        { at: 1500, on: ".menu-item:nth-child(2)", state: "hover" },
        { at: 2400, on: ".menu-item:nth-child(2)", state: "" },
      ],
    },
    input: {
      about: "A line to write on, large, which doubles its rule while you write.",
      example: (
        <div className="fields">
          <label className="field">
            <span>Name on your badge</span>
            <input className="input" type="text" defaultValue="Noor Halvard" autoComplete="off" />
          </label>
          <label className="field" data-part="input">
            <span>Places wanted</span>
            <input className="input" type="text" inputMode="numeric" defaultValue="many" aria-invalid="true" autoComplete="off" />
            <span className="error">Write a number, such as 2.</span>
          </label>
        </div>
      ),
      states: ["rest", "hover", "focus", "invalid", "disabled"],
      show: (pose, state) => <input className="input" type="text" aria-label="Badge name" defaultValue={state === "invalid" ? "??" : "Noor"} aria-invalid={state === "invalid" || undefined} {...pose} />,
      replay: [
        { at: 0, on: ".field:first-child .input", state: "hover" },
        { at: 700, on: ".field:first-child .input", state: "focus" },
        { at: 1900, on: ".field:first-child .input", state: "" },
      ],
    },
    textarea: {
      about: "Ruled lines like a galley, for a longer note.",
      example: (
        <label className="field" data-part="textarea">
          <span>A note for the composing room</span>
          <textarea className="input" rows={3} defaultValue="I am left-handed. A stick that reads from the other side would save us both an hour." />
        </label>
      ),
      states: ["rest", "hover", "focus", "invalid", "disabled"],
      show: (pose, state) => <textarea className="input" rows={2} aria-label="Note" defaultValue={state === "invalid" ? "" : "Bring an apron."} aria-invalid={state === "invalid" || undefined} {...pose} />,
      replay: [
        { at: 0, on: ".input", state: "hover" },
        { at: 700, on: ".input", state: "focus" },
        { at: 1900, on: ".input", state: "" },
      ],
    },
    search: {
      about: "The word Find leads the line, and breathes while it looks.",
      size: "wide",
      example: (
        <div className="search" data-part="search">
          <span aria-hidden="true">Find</span>
          <input type="search" className="input" aria-label="Find a talk" placeholder="a talk or a name" defaultValue="riso" autoComplete="off" />
          <button type="button" className="clear" aria-label="Clear the search">
            ×
          </button>
        </div>
      ),
      states: ["rest", "hover", "focus", "empty", "busy", "disabled"],
      show: (pose, state) => (
        <div className="search" aria-busy={state === "busy" || undefined}>
          <span aria-hidden="true">Find</span>
          <input type="search" className="input" aria-label="Find" placeholder="speaker" defaultValue={state === "empty" || state === "disabled" ? "" : "ink"} autoComplete="off" {...pose} />
          <button type="button" className="clear" aria-label="Clear">
            ×
          </button>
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
      about: "A line with the choice on it, and the others ruled in a column beneath.",
      example: (
        <label className="field" data-part="select">
          <span>Which room</span>
          <select className="select" defaultValue="2">
            <option value="1">Main hall</option>
            <option value="2">Press floor</option>
            <option value="3">Paper store</option>
          </select>
        </label>
      ),
      states: ["rest", "hover", "focus", "open", "disabled"],
      show: (pose, state) => (
        <div className="picked">
          <select className="select" aria-label="Room" defaultValue="2" {...pose} data-state={state === "open" ? "open" : pose["data-state"]}>
            <option value="1">Hall</option>
            <option value="2">Floor</option>
          </select>
          {state === "open" && (
            <div className="menu-list">
              <button type="button" className="menu-item" tabIndex={-1}>
                Hall
              </button>
              <button type="button" className="menu-item" tabIndex={-1}>
                Floor
              </button>
            </div>
          )}
        </div>
      ),
      replay: [
        { at: 0, on: ".select", state: "hover" },
        { at: 900, on: ".select", state: "focus" },
        { at: 1900, on: ".select", state: "" },
      ],
    },
    checkbox: {
      about: "A ruled square that is inked with a cross, and its words turn heavy.",
      size: "low",
      example: (
        <div className="choices">
          <label className="check" data-part="checkbox">
            <input type="checkbox" className="checkbox" defaultChecked />
            <span>Remind me ten minutes before</span>
          </label>
          <label className="check">
            <input type="checkbox" className="checkbox" />
            <span>Post me the printed programme</span>
          </label>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => <input type="checkbox" className="checkbox" aria-label="Remind" defaultChecked={state === "checked"} {...pose} />,
      replay: [
        { at: 0, on: "label:nth-child(2) input", press: true },
        { at: 1000, on: "label:nth-child(2) input", press: true },
      ],
    },
    radio: {
      about: "A ring of type, filled with a full point for the one you take.",
      size: "low",
      example: (
        <div className="choices" data-part="radio" role="radiogroup" aria-label="Pass">
          {["Three days", "One day", "Evenings only"].map((words) => (
            <label className="check" key={words}>
              <input type="radio" className="radio" name="g-pass" defaultChecked={words === "Three days"} />
              <span>{words}</span>
            </label>
          ))}
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => <input type="radio" className="radio" aria-label="One day" name={`g-state-${state}`} defaultChecked={state === "checked"} {...pose} />,
      replay: [
        { at: 0, on: "label:nth-child(2) input", press: true },
        { at: 900, on: "label:nth-child(3) input", press: true },
        { at: 1800, on: "label:nth-child(1) input", press: true },
      ],
    },
    switch: {
      about: "Two words, Off and On, of which the one in force is heavy and wide.",
      size: "low",
      example: (
        <div className="choices">
          <label className="check" data-part="switch">
            <span className="switch">
              <input type="checkbox" role="switch" defaultChecked />
              <span aria-hidden="true">
                <i>Off</i>
                <i>On</i>
              </span>
            </span>
            <span>Captions on the screens</span>
          </label>
          <label className="check">
            <span className="switch">
              <input type="checkbox" role="switch" />
              <span aria-hidden="true">
                <i>Off</i>
                <i>On</i>
              </span>
            </span>
            <span>Quiet hours in the hall</span>
          </label>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => (
        <span className="switch">
          <input type="checkbox" role="switch" aria-label="Captions" defaultChecked={state === "checked"} {...pose} />
          <span aria-hidden="true">
            <i>Off</i>
            <i>On</i>
          </span>
        </span>
      ),
      replay: [
        { at: 0, on: "input", press: true },
        { at: 1200, on: "input", press: true },
      ],
    },
    slider: {
      about: "A rule with a type slug on it, whose figure gains weight as it grows.",
      size: "low",
      example: (
        <label className="field slider-field" data-part="slider" style={at(0.45)}>
          <span>Type size on your badge</span>
          <input type="range" className="slider" min="8" max="96" defaultValue="48" />
          <output>48</output>
        </label>
      ),
      states: ["rest", "hover", "focus", "active", "disabled"],
      show: (pose) => <input type="range" className="slider" aria-label="Size" min="0" max="100" defaultValue="55" style={at(0.55)} {...pose} />,
      replay: [
        { at: 0, on: "input", value: "12" },
        { at: 800, on: "input", value: "90" },
        { at: 1600, on: "input", value: "48" },
      ],
    },
    navigation: {
      about: "The places of the festival in one line, the one you stand in widest.",
      size: "wide",
      example: (
        <nav className="places" data-part="navigation" aria-label="Sections of the festival">
          {ROOMS.map((name) => (
            <a className="place" data-label={name} href="#guide-navigation" aria-current={name === "Programme" ? "page" : undefined} key={name}>
              {name}
            </a>
          ))}
        </nav>
      ),
      states: ["rest", "hover", "focus", "active", "current"],
      show: (pose, state) => (
        <nav className="places" aria-label="Sample">
          <a className="place" data-label="Speakers" href="#guide-navigation" aria-current={state === "current" ? "page" : undefined} {...pose}>
            Speakers
          </a>
        </nav>
      ),
      replay: [
        { at: 0, on: ".place:nth-child(2)", state: "hover" },
        { at: 800, on: ".place:nth-child(2)", press: true },
        { at: 2000, on: ".place:nth-child(1)", press: true },
        { at: 2000, on: ".place:nth-child(2)", state: "" },
      ],
    },
    tabs: {
      about: "Chapters over one rule, and the chosen page sets itself beneath.",
      example: (
        <div className="tabs" data-part="tabs">
          <div role="tablist" aria-label="Where it happens">
            {["Hall", "Floor", "Quay"].map((words, index) => (
              <button type="button" role="tab" id={`g-tab-${index}`} data-label={words} aria-selected={index === 0} aria-controls={`g-panel-${index}`} tabIndex={index === 0 ? undefined : -1} key={words}>
                {words}
              </button>
            ))}
          </div>
          <div role="tabpanel" id="g-panel-0" aria-labelledby="g-tab-0">
            <p>Eight hundred chairs under the old crane rails. Talks run on the hour.</p>
          </div>
          <div role="tabpanel" id="g-panel-1" aria-labelledby="g-tab-1" hidden>
            <p>Four presses, inked all day. Closed shoes, please, and no loose sleeves.</p>
          </div>
          <div role="tabpanel" id="g-panel-2" aria-labelledby="g-tab-2" hidden>
            <p>The long wall by the water, where posters go up at dusk.</p>
          </div>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "selected", "disabled"],
      show: (pose, state) => (
        <div role="tablist" aria-label="Sample">
          <button type="button" role="tab" data-label="Floor" aria-selected={state === "selected"} {...pose}>
            Floor
          </button>
        </div>
      ),
      replay: [
        { at: 0, on: "[role=tab]:nth-child(2)", press: true },
        { at: 1100, on: "[role=tab]:nth-child(3)", press: true },
        { at: 2200, on: "[role=tab]:nth-child(1)", press: true },
      ],
    },
    accordion: {
      about: "Questions ruled one under another, with a plus that turns to a cross.",
      size: "tall",
      example: (
        <div className="accordion" data-part="accordion">
          <details name="g-ask" open>
            <summary>May I bring my own paper?</summary>
            <p>Yes, up to A3. The floor cuts it for you at the door.</p>
          </details>
          <details name="g-ask">
            <summary>Is the ink washable?</summary>
            <p>It is not. Wear what you can bear to see blue.</p>
          </details>
          <details name="g-ask">
            <summary aria-disabled="true">What is under the crane?</summary>
            <p>Nobody has measured it.</p>
          </details>
        </div>
      ),
      states: ["rest", "hover", "focus", "open", "disabled"],
      show: (pose, state) => (
        <div className="accordion">
          <details open={state === "open"}>
            <summary aria-disabled={state === "disabled" || undefined} data-state={pose["data-state"]}>
              Parking?
            </summary>
            <p>Behind the dock.</p>
          </details>
        </div>
      ),
      replay: [
        { at: 0, on: "details:nth-child(2) summary", press: true },
        { at: 1600, on: "details:nth-child(1) summary", press: true },
      ],
    },
    card: {
      about: "A number as tall as the card can bear, ruled off from its words.",
      size: "wide",
      example: (
        <div className="cards" data-part="card">
          <a className="card" href="#guide-card" aria-current="true">
            <b>01</b>
            <h4>Letterpress</h4>
            <p>Set a line by hand and pull twelve copies of it.</p>
          </a>
          <a className="card" href="#guide-card">
            <b>02</b>
            <h4>Riso</h4>
            <p>Two inks, one drum each, and happy mistakes.</p>
          </a>
          <a className="card" href="#guide-card">
            <b>03</b>
            <h4>Signwriting</h4>
            <p>A sable brush, a mahlstick, and patience.</p>
          </a>
        </div>
      ),
      states: ["rest", "hover", "focus", "selected"],
      show: (pose, state) => (
        <a className="card" href="#guide-card" aria-current={state === "selected" ? "true" : undefined} {...pose}>
          <b>04</b>
          <h4>Binding</h4>
        </a>
      ),
      replay: [
        { at: 0, on: ".card:nth-child(2)", state: "hover" },
        { at: 800, on: ".card:nth-child(2)", press: true },
        { at: 2000, on: ".card:nth-child(2)", state: "" },
        { at: 2400, on: ".card:nth-child(1)", press: true },
      ],
    },
    list: {
      about: "Rows of a programme, the hour large at the head of each.",
      example: (
        <div className="list" data-part="list">
          {HOURS.map(([hour, title, room], index) => (
            <a className="entry" href="#guide-list" aria-current={index === 0 ? "true" : undefined} key={hour}>
              <b>{hour}</b>
              <strong>{title}</strong>
              <span>{room}</span>
            </a>
          ))}
        </div>
      ),
      states: ["rest", "hover", "focus", "selected"],
      show: (pose, state) => (
        <div className="list">
          <a className="entry" href="#guide-list" aria-current={state === "selected" ? "true" : undefined} {...pose}>
            <b>17:00</b>
            <strong>Wood type</strong>
          </a>
        </div>
      ),
      replay: [
        { at: 0, on: ".entry:nth-child(2)", state: "hover" },
        { at: 800, on: ".entry:nth-child(2)", press: true },
        { at: 2000, on: ".entry:nth-child(2)", state: "" },
        { at: 2400, on: ".entry:nth-child(1)", press: true },
      ],
    },
    table: {
      about: "Ruled columns of figures that line up, under small capitals.",
      size: "wide",
      example: (
        <div className="table-wrap" role="region" aria-label="Talks of the day" tabIndex={0} data-part="table">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Hour</th>
                <th scope="col">Talk</th>
                <th scope="col">Room</th>
                <th scope="col">Left</th>
              </tr>
            </thead>
            <tbody>
              {HOURS.map(([hour, title, room, left], index) => (
                <tr aria-selected={index === 1} key={hour}>
                  <th scope="row">{hour}</th>
                  <td>{title}</td>
                  <td>{room}</td>
                  <td>{left}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
      states: ["rest", "hover", "focus", "selected", "empty"],
      show: (pose, state) => (
        <table className="table">
          <tbody>
            {state === "empty" ? (
              <tr className="table-empty">
                <td>No talks at this hour.</td>
              </tr>
            ) : (
              <tr aria-selected={state === "selected"} tabIndex={0} {...pose}>
                <th scope="row">15:00</th>
                <td>Grid</td>
              </tr>
            )}
          </tbody>
        </table>
      ),
      replay: [
        { at: 0, on: "tbody tr:nth-child(1)", state: "hover" },
        { at: 900, on: "tbody tr:nth-child(1)", state: "" },
      ],
    },
    badge: {
      about: "A word in a ruled or inked box, which says it without its colour.",
      size: "low",
      example: (
        <div className="row" data-part="badge">
          <span className="badge" data-status="positive">
            Open
          </span>
          <span className="badge" data-status="caution">
            Few left
          </span>
          <span className="badge" data-status="danger">
            Full
          </span>
          <span className="badge">Talk</span>
        </div>
      ),
      states: ["rest"],
      show: () => <span className="badge">Talk</span>,
      replay: [],
    },
    avatar: {
      about: "Initials set as large as their square will hold.",
      size: "low",
      example: (
        <div className="row" data-part="avatar">
          <span className="avatar" role="img" aria-label="Ines Marrow">
            IM
          </span>
          <span className="avatar" role="img" aria-label="Okoro Vale">
            OV
          </span>
          <span className="avatar" role="img" aria-label="Hanne Ruys">
            HR
          </span>
        </div>
      ),
      states: ["rest", "empty"],
      show: (pose, state) => (
        <span className="avatar" role="img" aria-label={state === "empty" ? "No name yet" : "Jun Baptiste"} data-empty={state === "empty" || undefined}>
          {state === "empty" ? "?" : "JB"}
        </span>
      ),
      replay: [],
    },
    tooltip: {
      about: "A small reversed note that sets itself over the word it explains.",
      example: (
        <p className="row" data-part="tooltip">
          <span>Lock up the</span>
          <span className="tip">
            <button type="button" className="tip-word" aria-describedby="g-tip">
              forme
            </button>
            <span className="tip-tag" role="tooltip" id="g-tip">
              Type and spacing held tight in a frame, ready for the press.
            </span>
          </span>
        </p>
      ),
      states: ["rest", "hover", "focus"],
      show: (pose, state) => (
        <span className="tip">
          <button type="button" className="tip-word" {...pose}>
            quoin
          </button>
          {state !== "rest" && (
            <span className="tip-tag" role="tooltip">
              A wedge.
            </span>
          )}
        </span>
      ),
      replay: [
        { at: 0, on: ".tip-word", state: "focus" },
        { at: 2000, on: ".tip-word", state: "" },
      ],
    },
    dialog: {
      about: "A sheet with one question in large letters, under a thick rule.",
      size: "tall",
      example: (
        <div className="row">
          <button type="button" className="button" data-label="Give up my seat" data-open="seat">
            Give up my seat
          </button>
          <dialog className="dialog" data-part="dialog" data-name="seat" aria-labelledby="g-dialog-name">
            <h4 id="g-dialog-name">Give up the seat?</h4>
            <p>Someone on the list takes it within the hour.</p>
            <div className="actions">
              <button type="button" className="button button-main" data-label="Keep it" data-close="">
                Keep it
              </button>
              <button type="button" className="button" data-label="Give it up" data-close="">
                Give it up
              </button>
            </div>
          </dialog>
        </div>
      ),
      states: ["open", "busy"],
      show: (pose, state) => (
        <dialog className="dialog dialog-still" open aria-label="Sample">
          <h4>Sure?</h4>
          <div className="actions">
            <button type="button" className="button button-main" data-label="Keep it" disabled={state === "busy"}>
              Keep it
            </button>
            <button type="button" className="button" data-label="Give up" aria-busy={state === "busy" || undefined}>
              Give up
            </button>
          </div>
        </dialog>
      ),
      replay: [
        { at: 0, on: "[data-open]", press: true },
        { at: 2600, on: "[data-close]", press: true },
      ],
    },
    message: {
      about: "A ruled band that says one thing, its first word heavy.",
      size: "wide",
      example: (
        <div className="messages">
          <div className="message" data-part="message" role="status">
            <p>
              <b>Saved.</b> Your day now holds two talks.
            </p>
            <button type="button" className="clear" aria-label="Dismiss" data-dismiss="">
              ×
            </button>
          </div>
        </div>
      ),
      states: ["rest", "busy"],
      show: (pose, state) => (
        <div className="message" role="status" aria-busy={state === "busy" || undefined}>
          <p>
            <b>{state === "busy" ? "Sending" : "Sent."}</b>
          </p>
        </div>
      ),
      replay: [
        { at: 0, on: ".message", attr: ["hidden", ""] },
        { at: 500, on: ".message", attr: ["hidden", null] },
      ],
    },
    progress: {
      about: "A number that fills its column as far as the thing is done.",
      size: "wide",
      example: (
        <div className="progress" data-part="progress" role="progressbar" aria-label="Seats taken on the press floor" aria-valuenow={62} aria-valuemin={0} aria-valuemax={100}>
          <Fill figure="62" share={0.62} />
          <p>
            <b>62</b> of 100 seats taken on the press floor
          </p>
        </div>
      ),
      states: ["rest", "busy", "empty"],
      show: (pose, state) => (
        <div className="progress" role="progressbar" aria-label="Sample" aria-valuenow={state === "busy" ? undefined : state === "empty" ? 0 : 40} aria-busy={state === "busy" || undefined}>
          <Fill figure={state === "busy" ? "…" : state === "empty" ? "0" : "40"} share={state === "empty" ? 0.12 : state === "busy" ? 0.6 : 0.4} />
        </div>
      ),
      replay: [
        { at: 0, on: ".progress", attr: ["aria-valuenow", "8"] },
        { at: 900, on: ".progress", attr: ["aria-valuenow", "100"] },
        { at: 2100, on: ".progress", attr: ["aria-valuenow", "62"] },
      ],
    },
    empty: {
      about: "A nought in the thinnest weight, and the way to fill it.",
      size: "tall",
      example: (
        <div className="empty" data-part="empty">
          <b aria-hidden="true">0</b>
          <p>Nothing on your list yet.</p>
          <button type="button" className="button button-main" data-label="See the programme">
            See the programme
          </button>
        </div>
      ),
      states: ["empty"],
      show: () => (
        <div className="empty">
          <b aria-hidden="true">0</b>
          <p>No notes yet.</p>
        </div>
      ),
      replay: [],
    },
  },
};
