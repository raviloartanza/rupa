// Object Stage's guide: each core component as a part of the lamp, in the words of the
// workshop. Nothing here reaches a prompt but the markup of each example.
import type { Specimens } from "../../frame/guide/types";
import { Bulb, Lever, Loupe, Tick } from "./drawings";

const ICONS = {
  bench: <path d="M3 10h18M5 10v10M19 10v10M8 10V7h8v3M12 7V3" />,
  ticket: <path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4zM14 6v12" />,
  part: <path d="M12 8a4 4 0 1 0 .01 0M12 2v3M12 19v3M2 12h3M19 12h3" />,
  bag: <path d="M5 8h14l-1 12.500H6zM9 10V7a3 3 0 0 1 6 0v3" />,
};
const PLACES = [["bench", "Bench"], ["ticket", "Tickets"], ["part", "Parts"], ["bag", "Bag"]] as const;

const Place = ({ name, words, current, ...pose }: { name: keyof typeof ICONS; words: string; current?: boolean; "data-state"?: string }) => (
  <a className="place" href="#guide-navigation" aria-current={current ? "page" : undefined} {...pose}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[name]}
    </svg>
    <span>{words}</span>
  </a>
);

/** One row of the ledger: its ticket, shade, finish, and the week it leaves. */
const LEDGER = [["212", "Dome", "Polished", "2"], ["213", "Globe", "Brushed", "4"], ["214", "Cone", "Blackened", "3"]] as const;

export const specimens: Specimens = {
  title: "Every part of it",
  lead: "The lamp is made at one bench, and so is everything around it. Its colours, letters, and measures first, then each piece, under the same light.",
  sample: "Vesper",
  icons: {
    Lamp: <path d="M5 21h9M9.5 21v-3M9.500 18C7 12 7 6 11.500 4.500c2.8-.8 5 .6 5 3M12.500 12a4 3.800 0 0 1 8 0z" />,
    Dial: <path d="M12 4a8 8 0 1 0 .01 0M12 7.500a4.500 4.500 0 1 0 .01 0M12 7.500V11" />,
    Bulb: <path d="M9 15.500C7.200 14.200 6 12.200 6 10a6 6 0 0 1 12 0c0 2.200-1.200 4.200-3 5.500V18H9zM9.500 21h5M10 9l2 3 2-3" />,
    Shade: <path d="M3.500 15c.5-4.800 4-8 8.500-8s8 3.200 8.500 8zM12 7V3.500M8.500 18l-1.200 2.200M12 18.500V21M15.500 18l1.200 2.200" />,
    Light: <path d="M12 8a4 4 0 1 0 .01 0M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M5.300 18.700 7 17M17 7l1.700-1.700" />,
    Turn: <path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M19.500 3.500v4h-4" />,
    Washer: <path d="M12 3.500a8.500 8.500 0 1 0 .01 0M12 8.500a3.500 3.500 0 1 0 .01 0" />,
    Key: <path d="M5.500 3.500H9V15a3 3 0 0 0 3 3h8.500v3H12a6.500 6.500 0 0 1-6.500-6.500z" />,
    Tag: <path d="M3.500 11V3.500H11l9.500 9.500-7.500 7.500zM8 6.500a1.500 1.500 0 1 0 .01 0" />,
    Bag: <path d="M5 8h14l-1 12.500H6zM9 10V7a3 3 0 0 1 6 0v3" />,
    Cord: <path d="M3 17c4 0 3-6 7-6s3 6 7 6c2.500 0 3-2.500 3-5V9M17.500 4v3M22.500 4v3M16.500 7h7v2h-7z" transform="translate(-2)" />,
    Loupe: <path d="M10.500 4a6.500 6.500 0 1 0 .01 0M15.500 15.500 21 21" />,
  },
  parts: {
    button: {
      about: "A turned brass rim round a dark face. The filament along its lower edge warms to the hand.",
      example: (
        <div className="actions" data-part="button">
          <button type="button" className="button button-main">
            Put it in the bag
          </button>
          <button type="button" className="button">
            Keep looking
          </button>
          <button type="button" className="round" aria-label="Add another">
            +
          </button>
          <button type="button" className="button" disabled>
            Sold out
          </button>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "disabled", "busy"],
      show: (pose, state) => (
        <div className="stack">
          <button type="button" className="button button-main" aria-busy={state === "busy" || undefined} {...pose}>
            Order
          </button>
          <button type="button" className="button" aria-busy={state === "busy" || undefined} {...pose}>
            Later
          </button>
        </div>
      ),
      style: { colour: ["color-accent", "color-on-accent", "color-ink", "object-stage-metal"], type: ["font-body", "weight-strong", "text-small"], corners: ["radius-control"], spacing: ["space-lg", "control-height"], shadow: ["shadow-pressed"] },
      motion: [
        { when: "Pointed at", what: "The filament along the lower edge warms, and the rim turns bright", duration: "duration-quick", ease: "ease-out" },
        { when: "Pressed", what: "It sinks a pixel and lights from below", duration: "duration-press" },
        { when: "Waiting", what: "The filament travels along the lower edge until the answer comes" },
      ],
      replay: [
        { at: 0, on: ".button, .round", state: "hover" },
        { at: 700, on: ".button, .round", state: "hover active" },
        { at: 1200, on: ".button, .round", state: "" },
      ],
    },
    switch: {
      about: "The lamp's own: a lever in a brass nut, with a pilot lamp that says it is on.",
      size: "low",
      example: (
        <div className="choices">
          <label className="check" data-part="switch">
            <span className="toggle">
              <input type="checkbox" role="switch" className="switch" defaultChecked />
              <Lever />
            </span>
            <span>Tell me when it is on the bench</span>
          </label>
          <label className="check">
            <span className="toggle">
              <input type="checkbox" role="switch" className="switch" />
              <Lever />
            </span>
            <span>Wrap it as a gift</span>
          </label>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => (
        <span className="toggle">
          <input type="checkbox" role="switch" className="switch" aria-label="News" defaultChecked={state === "checked"} {...pose} />
          <Lever />
        </span>
      ),
      style: { colour: ["object-stage-metal", "color-sunken", "color-accent"], corners: ["radius-card"], shadow: ["shadow-sunken"] },
      motion: [
        { when: "Held", what: "The lever gives a little before it goes", duration: "duration-quick", ease: "ease-spring" },
        { when: "Thrown", what: "The lever swings across and the pilot lamp comes on", duration: "duration-quick", ease: "ease-spring" },
      ],
      replay: [
        { at: 0, on: "input", press: true },
        { at: 900, on: "input", press: true },
      ],
    },
    slider: {
      about: "The dimmer. This one is the page's own: turn it, and the light leaves everything around you.",
      size: "low",
      example: (
        <label className="dimmer" data-part="slider">
          <span>Light</span>
          <input type="range" className="dim" data-dimmer="" min="0" max="100" step="1" defaultValue="70" />
          <output data-shown="">70%</output>
        </label>
      ),
      states: ["rest", "hover", "focus", "active", "disabled"],
      show: (pose) => <input type="range" className="dim" aria-label="Warmth" min="0" max="100" defaultValue="60" style={{ "--value": 0.6 } as React.CSSProperties} {...pose} />,
      style: { colour: ["color-accent", "color-edge", "color-sunken", "object-stage-metal"], corners: ["radius-pill"], shadow: ["shadow-sunken"] },
      motion: [
        { when: "Pointed at", what: "A ring opens round the thumb" },
        { when: "Dragged", what: "The filament follows the thumb at once, and every lit thing on the page with it" },
      ],
      replay: [
        { at: 0, on: "input", value: "15" },
        { at: 800, on: "input", value: "100" },
        { at: 1600, on: "input", value: "70" },
      ],
    },
    checkbox: {
      about: "A seat milled for a rivet. A tick sets the rivet, and punches its head.",
      size: "low",
      example: (
        <div className="choices">
          <label className="check" data-part="checkbox">
            <span className="rivet">
              <input type="checkbox" className="checkbox" defaultChecked />
              <Tick />
            </span>
            <span>Send a small piece of the finish first</span>
          </label>
          <label className="check">
            <span className="rivet">
              <input type="checkbox" className="checkbox" />
              <Tick />
            </span>
            <span>Add a spare filament</span>
          </label>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => (
        <span className="rivet">
          <input type="checkbox" className="checkbox" aria-label="Spare" defaultChecked={state === "checked"} {...pose} />
          <Tick />
        </span>
      ),
      style: { colour: ["object-stage-metal", "color-sunken", "color-ground"], corners: ["radius-card"], shadow: ["shadow-sunken"] },
      motion: [
        { when: "Pointed at", what: "The seat warms from inside", duration: "duration-quick", ease: "ease-out" },
        { when: "Ticked", what: "The rivet is set and the tick is punched into it", duration: "duration-quick", ease: "ease-out" },
      ],
      replay: [
        { at: 0, on: "input", press: true },
        { at: 900, on: "input", press: true },
      ],
    },
    input: {
      about: "A field milled into the dark, with a slit of light along its floor.",
      example: (
        <div className="fields">
          <label className="field" data-part="input">
            <span>Name under the foot</span>
            <input className="input" type="text" defaultValue="For Noor" autoComplete="off" />
          </label>
          <label className="field">
            <span>Email for news from the bench</span>
            <input className="input" type="email" defaultValue="noor" aria-invalid="true" autoComplete="off" />
            <span className="error">Write an address such as name@example.com.</span>
          </label>
        </div>
      ),
      states: ["rest", "hover", "focus", "invalid", "disabled"],
      show: (pose, state) => (
        <input className="input" type="text" aria-label="Ticket" defaultValue={state === "invalid" ? "21" : "215"} aria-invalid={state === "invalid" || undefined} {...pose} />
      ),
      style: { colour: ["color-sunken", "color-edge", "color-accent", "color-danger"], type: ["font-body", "text-body"], corners: ["radius-card"], spacing: ["space-md", "control-height"], shadow: ["shadow-sunken"] },
      motion: [
        { when: "Pointed at", what: "A slit of light opens from the middle of its floor", duration: "duration-move", ease: "ease-out" },
        { when: "In use", what: "The slit runs the whole width and lights what is below", duration: "duration-move", ease: "ease-out" },
      ],
      replay: [
        { at: 0, on: ".input", state: "hover" },
        { at: 700, on: ".input", state: "focus" },
        { at: 1800, on: ".input", state: "" },
      ],
    },
    link: {
      about: "Quiet words over a slit that lets the light out, from its middle outward.",
      size: "low",
      example: (
        <nav className="row" data-part="link" aria-label="Care of the lamp">
          <a className="link" href="#guide-link">
            Care of brass
          </a>
          <a className="link" href="#guide-link" aria-current="page">
            Measures
          </a>
          <a className="link" href="#guide-link">
            Sending
          </a>
        </nav>
      ),
      states: ["rest", "hover", "focus", "active", "current"],
      show: (pose, state) => (
        <a className="link" href="#guide-link" aria-current={state === "current" ? "page" : undefined} {...pose}>
          Measures
        </a>
      ),
      style: { colour: ["color-ink-soft", "color-ink", "color-accent", "color-accent-text"], type: ["font-body", "text-small"], spacing: ["control-height"] },
      motion: [
        { when: "Pointed at", what: "The slit opens from the middle, and the words brighten", duration: "duration-quick", ease: "ease-out" },
        { when: "The page you are on", what: "Its slit stays open" },
      ],
      replay: [
        { at: 0, on: ".link:first-child", state: "hover" },
        { at: 900, on: ".link:first-child", state: "" },
      ],
    },
    segmented: {
      about: "A slot milled for a few choices. The chosen one is a brass cap set into it, its filament lit.",
      size: "low",
      example: (
        <div className="group segments" data-part="segmented" role="group" aria-label="Shade of the lamp">
          {["Dome", "Cone", "Globe"].map((words) => (
            <button type="button" className="segment" aria-pressed={words === "Dome"} key={words}>
              {words}
            </button>
          ))}
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "selected", "disabled"],
      show: (pose, state) => (
        <div className="group segments" role="group" aria-label="Glow">
          <button type="button" className="segment" aria-pressed={state === "selected"} {...pose}>
            Low
          </button>
          <button type="button" className="segment" aria-pressed={state !== "selected"} disabled={state === "disabled"}>
            Full
          </button>
        </div>
      ),
      style: { colour: ["color-sunken", "color-surface", "color-ink-soft", "color-accent"], corners: ["radius-large", "radius-control"], spacing: ["space-xs"], shadow: ["shadow-sunken"] },
      motion: [
        { when: "Pointed at", what: "The words and the rim brighten", duration: "duration-quick", ease: "ease-out" },
        { when: "Chosen", what: "The cap rises into its new place and its filament comes on", duration: "duration-quick", ease: "ease-out" },
      ],
      replay: [
        { at: 0, on: ".segment:nth-child(2)", press: true },
        { at: 800, on: ".segment:nth-child(3)", press: true },
        { at: 1600, on: ".segment:nth-child(1)", press: true },
      ],
    },
    menu: {
      about: "A button that lets down a tray. Each row has a pilot that lights under the hand.",
      size: "tall",
      example: (
        <details className="menu" data-part="menu" open>
          <summary className="button">Ticket 212</summary>
          <div className="menu-list tray">
            <button type="button" className="menu-item">
              Print the ticket
            </button>
            <button type="button" className="menu-item">
              Send a note
            </button>
            <button type="button" className="menu-item" disabled>
              Change the finish
            </button>
            <button type="button" className="menu-item" data-tone="danger">
              Cancel the order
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
          <div className="menu-list tray">
            <button type="button" className="menu-item">
              Print
            </button>
            <button type="button" className="menu-item">
              Send
            </button>
          </div>
        </details>
      ),
      style: { colour: ["color-surface", "color-sunken", "color-accent", "color-danger"], corners: ["radius-card"], spacing: ["space-xs", "control-height"], shadow: ["shadow-floating"] },
      motion: [
        { when: "Opened", what: "The tray drops into place and the arrow turns over", duration: "duration-quick", ease: "ease-out" },
        { when: "Pointed at", what: "The row sinks and its pilot lights", duration: "duration-quick", ease: "ease-out" },
      ],
      replay: [
        { at: 0, on: "details", attr: ["open", null] },
        { at: 500, on: "details", attr: ["open", ""] },
        { at: 1100, on: ".menu-item:nth-child(2)", state: "hover" },
        { at: 1900, on: ".menu-item:nth-child(2)", state: "" },
      ],
    },
    textarea: {
      about: "The same milled field, with a knurled corner to draw it taller.",
      example: (
        <label className="field" data-part="textarea">
          <span>A note for the bench</span>
          <textarea className="input" rows={4} defaultValue="The cord should leave from the back of the foot, and the shade be turned a little toward the wall." />
        </label>
      ),
      states: ["rest", "hover", "focus", "invalid", "disabled"],
      show: (pose, state) => <textarea className="input" rows={2} aria-label="Note" defaultValue={state === "invalid" ? "" : "Ring twice."} aria-invalid={state === "invalid" || undefined} {...pose} />,
      style: { colour: ["color-sunken", "color-edge", "color-accent", "color-danger"], type: ["font-body", "leading-body"], corners: ["radius-card"], spacing: ["space-md"], shadow: ["shadow-sunken"] },
      motion: [
        { when: "Pointed at", what: "The slit along its floor opens from the middle", duration: "duration-move", ease: "ease-out" },
        { when: "In use", what: "The slit runs the whole width", duration: "duration-move", ease: "ease-out" },
      ],
      replay: [
        { at: 0, on: ".input", state: "hover" },
        { at: 700, on: ".input", state: "focus" },
        { at: 1800, on: ".input", state: "" },
      ],
    },
    search: {
      about: "A milled channel with a brass loupe, and a rivet that clears it.",
      size: "wide",
      example: (
        <div className="search" data-part="search">
          <Loupe />
          <input type="search" className="input" aria-label="Find a ticket" placeholder="Find a ticket" defaultValue="Globe" autoComplete="off" />
          <button type="button" className="round clear" data-clear="" aria-label="Clear the search" />
        </div>
      ),
      states: ["rest", "hover", "focus", "empty", "busy", "disabled"],
      show: (pose, state) => (
        <div className="search" aria-busy={state === "busy" || undefined}>
          <Loupe />
          <input type="search" className="input" aria-label="Find" placeholder="Find" defaultValue={state === "empty" || state === "disabled" ? "" : "Cone"} autoComplete="off" {...pose} />
          <button type="button" className="round clear" aria-label="Clear" />
        </div>
      ),
      style: { colour: ["color-sunken", "object-stage-metal", "color-ink-soft", "color-accent"], corners: ["radius-pill"], spacing: ["space-2xl", "control-height"], shadow: ["shadow-sunken"] },
      motion: [
        { when: "In use", what: "The slit runs the whole width", duration: "duration-move", ease: "ease-out" },
        { when: "Looking", what: "A filament travels along the floor until the answer comes" },
      ],
      replay: [
        { at: 0, on: ".input", state: "focus" },
        { at: 500, on: ".search", attr: ["aria-busy", "true"] },
        { at: 2100, on: ".search", attr: ["aria-busy", null] },
        { at: 2100, on: ".input", state: "" },
      ],
    },
    select: {
      about: "A field with a dimmer's dial beside the choice. The dial turns as the list comes down.",
      example: (
        <label className="field" data-part="select">
          <span>Cord length</span>
          <select className="select" defaultValue="2">
            <option value="1">1.2 m, for a bedside</option>
            <option value="2">2 m, for a desk</option>
            <option value="3">3.5 m, for a shelf</option>
          </select>
        </label>
      ),
      states: ["rest", "hover", "focus", "open", "disabled"],
      show: (pose, state) => (
        <div className="picked">
          <select className="select" aria-label="Cord" defaultValue="2" {...pose} data-state={state === "open" ? "open" : pose["data-state"]}>
            <option value="1">1.2 m</option>
            <option value="2">2 m</option>
          </select>
          {state === "open" && (
            <div className="tray">
              <span className="menu-item">1.2 m</span>
              <span className="menu-item">2 m</span>
            </div>
          )}
        </div>
      ),
      style: { colour: ["color-sunken", "color-surface", "object-stage-metal", "color-accent"], type: ["font-body", "text-body"], corners: ["radius-card"], shadow: ["shadow-floating"] },
      motion: [
        { when: "Opened", what: "The dial turns half round as the list comes down", duration: "duration-move", ease: "ease-spring" },
        { when: "Pointed at", what: "The slit opens along its floor", duration: "duration-move", ease: "ease-out" },
      ],
      replay: [
        { at: 0, on: ".select", state: "hover" },
        { at: 900, on: ".select", state: "focus" },
        { at: 1800, on: ".select", state: "" },
      ],
    },
    radio: {
      about: "Small bulbs on their screw bases. One of them burns.",
      size: "low",
      example: (
        <div className="choices" data-part="radio" role="radiogroup" aria-label="Glass of the shade">
          {["Opal", "Smoked", "Ribbed"].map((words) => (
            <label className="check" key={words}>
              <input type="radio" className="radio" name="g-glass" defaultChecked={words === "Opal"} />
              <span>{words}</span>
            </label>
          ))}
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => <input type="radio" className="radio" aria-label="Clear glass" name={`g-state-${state}`} defaultChecked={state === "checked"} {...pose} />,
      style: { colour: ["object-stage-metal", "color-sunken", "color-accent"], corners: ["radius-card"] },
      motion: [
        { when: "Pointed at", what: "The glass catches the light", duration: "duration-quick", ease: "ease-out" },
        { when: "Chosen", what: "This bulb comes on and the other goes out", duration: "duration-quick", ease: "ease-out" },
      ],
      replay: [
        { at: 0, on: "label:nth-child(2) input", press: true },
        { at: 800, on: "label:nth-child(3) input", press: true },
        { at: 1600, on: "label:nth-child(1) input", press: true },
      ],
    },
    navigation: {
      about: "A brass rod that the places of an application hang from. The one you are in has its lamp lit.",
      example: (
        <nav className="places" data-part="navigation" aria-label="Places of the workshop">
          {PLACES.map(([name, words]) => (
            <Place name={name} words={words} current={name === "bench"} key={name} />
          ))}
        </nav>
      ),
      states: ["rest", "hover", "focus", "active", "current"],
      show: (pose, state) => (
        <nav className="places" aria-label="Sample">
          <Place name="part" words="Parts" current={state === "current"} data-state={pose["data-state"]} />
        </nav>
      ),
      style: { colour: ["object-stage-metal", "color-ink-soft", "color-ink", "color-accent"], type: ["font-body", "text-small"], spacing: ["space-lg", "control-height"] },
      motion: [
        { when: "Pointed at", what: "The shade above it warms and throws a little light", duration: "duration-quick", ease: "ease-out" },
        { when: "Arrived", what: "Its lamp comes on and the cone falls over it", duration: "duration-move", ease: "ease-out" },
      ],
      replay: [
        { at: 0, on: ".place:nth-child(2)", state: "hover" },
        { at: 800, on: ".place", attr: ["aria-current", null] },
        { at: 800, on: ".place:nth-child(2)", attr: ["aria-current", "page"] },
        { at: 2000, on: ".place", attr: ["aria-current", null] },
        { at: 2000, on: ".place:nth-child(1)", attr: ["aria-current", "page"] },
        { at: 2000, on: ".place:nth-child(2)", state: "" },
      ],
    },
    tabs: {
      about: "Under the chosen tab, a slit of light that shines down into its panel.",
      example: (
        <div className="tabs" data-part="tabs">
          <div role="tablist" aria-label="About the lamp">
            {["Measures", "Care", "Sending"].map((words, at) => (
              <button type="button" role="tab" id={`g-tab-${at}`} aria-selected={at === 0} aria-controls={`g-panel-${at}`} tabIndex={at === 0 ? undefined : -1} key={words}>
                {words}
              </button>
            ))}
          </div>
          <div role="tabpanel" id="g-panel-0" aria-labelledby="g-tab-0">
            <dl className="measures">
              <div>
                <dt>Height</dt>
                <dd>46 cm</dd>
              </div>
              <div>
                <dt>Weight</dt>
                <dd>3.8 kg</dd>
              </div>
            </dl>
          </div>
          <div role="tabpanel" id="g-panel-1" aria-labelledby="g-tab-1" hidden>
            <p>Wipe the brass with a dry cloth. It darkens where you touch it, and that is meant to happen.</p>
          </div>
          <div role="tabpanel" id="g-panel-2" aria-labelledby="g-tab-2" hidden>
            <p>Packed in wool felt and card. Sent within Europe at no charge.</p>
          </div>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "selected", "disabled"],
      show: (pose, state) => (
        <div role="tablist" aria-label="Sample">
          <button type="button" role="tab" aria-selected={state === "selected"} {...pose}>
            Care
          </button>
        </div>
      ),
      style: { colour: ["color-line", "color-ink-soft", "color-ink", "color-accent"], type: ["font-body", "weight-strong"], spacing: ["space-lg", "control-height"] },
      motion: [
        { when: "Pointed at", what: "A short slit opens under the word", duration: "duration-quick", ease: "ease-out" },
        { when: "Chosen", what: "The slit runs the word's width and its light falls into the panel", duration: "duration-move", ease: "ease-out" },
      ],
      replay: [
        { at: 0, on: "[role=tab]:nth-child(2)", press: true },
        { at: 900, on: "[role=tab]:nth-child(3)", press: true },
        { at: 1800, on: "[role=tab]:nth-child(1)", press: true },
      ],
    },
    accordion: {
      about: "Beside each question a screw head. A quarter turn opens it.",
      size: "tall",
      example: (
        <div className="accordion" data-part="accordion">
          <details name="g-care" open>
            <summary>How do I clean the brass?</summary>
            <p>A dry cloth, now and then. It darkens where you touch it, and that is meant to happen.</p>
          </details>
          <details name="g-care">
            <summary>Can the shade be changed?</summary>
            <p>Any evening. The three share one holder.</p>
          </details>
          <details name="g-care">
            <summary>How long does an order take?</summary>
            <p>Three weeks from your order to your table.</p>
          </details>
        </div>
      ),
      states: ["rest", "hover", "focus", "open", "disabled"],
      show: (pose, state) => (
        <div className="accordion">
          <details open={state === "open"}>
            <summary aria-disabled={state === "disabled" || undefined} data-state={pose["data-state"]}>
              Cord
            </summary>
            <p>Two metres.</p>
          </details>
        </div>
      ),
      style: { colour: ["color-line", "object-stage-metal", "color-ink-soft", "color-accent"], type: ["font-display", "text-heading"], spacing: ["space-lg"] },
      motion: [
        { when: "Pointed at", what: "The screw gives a little", duration: "duration-quick", ease: "ease-spring" },
        { when: "Opened", what: "The screw turns a quarter and the answer unfolds", duration: "duration-move", ease: "ease-out" },
      ],
      replay: [
        { at: 0, on: "details:nth-child(2) summary", press: true },
        { at: 1200, on: "details:nth-child(3) summary", press: true },
        { at: 2400, on: "details:nth-child(1) summary", press: true },
      ],
    },
    card: {
      about: "A surface under a picture light, which widens toward the hand.",
      size: "wide",
      example: (
        <div className="cards">
          <article className="card" data-part="card">
            <h4 className="card-title">Dome</h4>
            <p>Spun from one disc of brass. Throws the light down, onto the page you are reading.</p>
            <a className="link" href="#guide-card">
              Light the dome
            </a>
          </article>
          <article className="card" aria-current="true">
            <h4 className="card-title">Globe</h4>
            <p>Mouth-blown opal. The whole room gets an even, soft share.</p>
            <a className="link" href="#guide-card">
              Light the globe
            </a>
          </article>
        </div>
      ),
      states: ["rest", "hover", "focus", "selected"],
      show: (pose, state) => (
        <article className="card" aria-current={state === "selected" || undefined} data-state={state === "focus" ? "focus-within" : pose["data-state"]}>
          <p className="card-title">Cone</p>
          <p>Deep and narrow.</p>
          <a className="link" href="#guide-card" data-state={state === "focus" ? "focus" : undefined}>
            See the cone
          </a>
        </article>
      ),
      style: { colour: ["color-surface", "color-line", "object-stage-metal", "color-accent"], type: ["font-display", "text-heading"], corners: ["radius-card"], spacing: ["space-xl", "space-lg"], shadow: ["shadow-raised"] },
      motion: [
        { when: "Pointed at", what: "The card lifts, and its picture light and cone widen", duration: "duration-move", ease: "ease-out" },
        { when: "Chosen", what: "The light runs its whole width" },
      ],
      replay: [
        { at: 0, on: ".card:first-child", state: "hover" },
        { at: 1400, on: ".card:first-child", state: "" },
      ],
    },
    list: {
      about: "Hairline rows, each with its number struck on a brass plate and a lamp for how it goes.",
      example: (
        <ul className="list" data-part="list">
          {(
            [
              ["212", "Spun and polished", "positive", "Done"],
              ["213", "Enamel in the kiln", "caution", "Firing"],
              ["214", "Cord not yet here", "danger", "Held"],
            ] as const
          ).map(([number, words, status, said]) => (
            <li data-status={status} key={number}>
              <a className="entry" href="#guide-list" aria-current={number === "212" || undefined}>
                <span className="number">{number}</span>
                <span>{words}</span>
                <span className="status">{said}</span>
              </a>
            </li>
          ))}
        </ul>
      ),
      states: ["rest", "hover", "focus", "selected"],
      size: "wide",
      show: (pose, state) => (
        <ul className="list">
          <li data-status="positive">
            <a className="entry" href="#guide-list" aria-current={state === "selected" || undefined} {...pose}>
              <span className="number">212</span>
              <span>Dome</span>
              <span className="status">Done</span>
            </a>
          </li>
        </ul>
      ),
      style: { colour: ["color-line", "object-stage-metal", "color-positive", "color-danger"], type: ["font-display", "text-lead"], spacing: ["space-md", "control-height"] },
      motion: [{ when: "Pointed at", what: "The row catches the light from its left edge", duration: "duration-quick", ease: "ease-out" }],
      replay: [
        { at: 0, on: "li:nth-child(1) .entry", state: "hover" },
        { at: 600, on: "li:nth-child(1) .entry", state: "" },
        { at: 600, on: "li:nth-child(2) .entry", state: "hover" },
        { at: 1200, on: "li:nth-child(2) .entry", state: "" },
        { at: 1200, on: "li:nth-child(3) .entry", state: "hover" },
        { at: 1800, on: "li:nth-child(3) .entry", state: "" },
      ],
    },
    table: {
      about: "A ledger ruled with two fine lines. Press a heading to sort by it.",
      example: (
        <table className="table" data-part="table">
          <caption className="sr">Lamps on the bench</caption>
          <thead>
            <tr>
              {["Ticket", "Shade", "Finish", "Week"].map((words, at) => (
                <th scope="col" className={at === 3 ? "num" : undefined} aria-sort={at === 0 ? "ascending" : undefined} key={words}>
                  <button type="button" className="sort">
                    {words}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {LEDGER.map(([ticket, shade, finish, week]) => (
              <tr aria-current={ticket === "212" || undefined} key={ticket}>
                <td>{ticket}</td>
                <td>{shade}</td>
                <td>{finish}</td>
                <td className="num">{week}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ),
      states: ["rest", "hover", "focus", "selected", "empty"],
      size: "wide",
      show: (pose, state) => (
        <table className="table">
          <thead>
            <tr>
              <th scope="col" aria-sort="ascending">
                <button type="button" className="sort" data-state={state === "focus" ? "focus" : undefined}>
                  Shade
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {state === "empty" ? (
              <tr className="none">
                <td>Nothing yet</td>
              </tr>
            ) : (
              <tr aria-current={state === "selected" || undefined} data-state={state === "hover" ? pose["data-state"] : undefined}>
                <td>Dome</td>
              </tr>
            )}
          </tbody>
        </table>
      ),
      style: { colour: ["color-line", "color-ink-soft", "color-surface", "color-accent"], type: ["font-body", "text-small"], spacing: ["space-sm", "control-height"] },
      motion: [
        { when: "Pointed at", what: "The row warms, most at its left edge", duration: "duration-quick", ease: "ease-out" },
        { when: "Sorted", what: "The filament moves under the column and the rows take their order" },
      ],
      replay: [
        { at: 0, on: "th:nth-child(2) .sort", press: true },
        { at: 1000, on: "th:nth-child(4) .sort", press: true },
        { at: 2000, on: "th:nth-child(1) .sort", press: true },
      ],
    },
    badge: {
      about: "A small plate riveted on. Its colour says how it goes, and so does its word.",
      size: "low",
      example: (
        <div className="row" data-part="badge">
          <span className="badge">No. 212</span>
          <span className="badge" data-status="positive">
            Done
          </span>
          <span className="badge" data-status="caution">
            Firing
          </span>
          <span className="badge" data-status="danger">
            Held
          </span>
        </div>
      ),
      states: ["rest"],
      show: () => <span className="badge">No. 214</span>,
      style: { colour: ["object-stage-metal", "color-positive", "color-caution", "color-danger"], type: ["text-small", "weight-strong"], corners: ["radius-card"], spacing: ["space-sm"] },
      motion: [{ when: "At rest", what: "It does not move: it is riveted" }],
      replay: [],
    },
    avatar: {
      about: "Initials, or a face, set in a brass washer. The pilot says who is at the bench.",
      size: "low",
      example: (
        <div className="avatars" data-part="avatar">
          <span className="avatar" role="img" aria-label="Noor Aziz, at the bench" data-status="positive">
            NA
            <i />
          </span>
          <span className="avatar" role="img" aria-label="Tomas Berg, at the kiln" data-status="caution">
            TB
            <i />
          </span>
          <span className="avatar" role="img" aria-label="Ines Haas, away" data-status="danger">
            IH
            <i />
          </span>
          <span className="avatar vacant" role="img" aria-label="A free place" />
        </div>
      ),
      states: ["rest", "empty"],
      show: (pose, state) =>
        state === "empty" ? (
          <span className="avatar vacant" role="img" aria-label="Nobody" />
        ) : (
          <span className="avatar" role="img" aria-label="Noor Aziz" data-status="positive">
            NA
            <i />
          </span>
        ),
      style: { colour: ["object-stage-metal", "color-surface", "color-positive", "color-caution"], type: ["font-display", "text-lead"], spacing: ["control-height"] },
      motion: [{ when: "At rest", what: "It does not move; the pilot's colour changes with the person's place" }],
      replay: [],
    },
    tooltip: {
      about: "An engraved tag with a brass eye, hung on its cord. Escape puts it away.",
      size: "tall",
      example: (
        <span className="tip" data-part="tooltip">
          <button type="button" className="round" aria-label="About the brushed finish" aria-describedby="g-tip">
            ?
          </button>
          <span role="tooltip" id="g-tip" className="tip-tag">
            Brushed brass darkens where it is touched.
          </span>
        </span>
      ),
      states: ["rest", "hover", "focus"],
      show: (pose) => (
        <span className="tip" data-state={pose["data-state"] === "hover" ? "hover" : undefined}>
          <button type="button" className="round" aria-label="About the cord" data-state={pose["data-state"] === "focus" ? "focus" : undefined}>
            ?
          </button>
          <span role="tooltip" className="tip-tag">
            2 m of cord
          </span>
        </span>
      ),
      style: { colour: ["color-surface", "object-stage-metal", "color-ink"], type: ["text-small"], corners: ["radius-card"], spacing: ["space-md", "space-lg"], shadow: ["shadow-floating"] },
      motion: [{ when: "Pointed at or focused", what: "The tag swings in on its cord and settles", duration: "duration-move", ease: "ease-out" }],
      replay: [
        { at: 0, on: ".tip", state: "hover" },
        { at: 1600, on: ".tip", state: "" },
      ],
    },
    dialog: {
      about: "Lit from above by a brass rail, over a scrim. Its own actions close it.",
      size: "wide",
      example: (
        <div className="stack">
          <dialog className="dialog" data-part="dialog" data-name="ticket" aria-labelledby="g-dialog-name" open>
            <h4 id="g-dialog-name" className="card-title">
              Pin the ticket?
            </h4>
            <p>It goes on the nail above the bench and stays with your lamp until it leaves.</p>
            <form method="dialog" className="actions">
              <button className="button">Not yet</button>
              <button className="button button-main">Pin it</button>
            </form>
          </dialog>
          <button type="button" className="button" data-open="ticket">
            Open it over the page
          </button>
        </div>
      ),
      states: ["open", "busy"],
      show: (pose, state) => (
        <dialog className="dialog" aria-label="Sample" open>
          <p className="card-title">Pin it?</p>
          <form method="dialog" className="actions">
            <button className="button">Not yet</button>
            <button className="button button-main" aria-busy={state === "busy" || undefined}>
              Pin
            </button>
          </form>
        </dialog>
      ),
      style: { colour: ["color-surface", "color-line", "color-scrim", "color-accent"], corners: ["radius-large"], spacing: ["space-xl", "space-lg"], shadow: ["shadow-floating"] },
      motion: [{ when: "Opened", what: "It rises into the light as the scrim falls over the page", duration: "duration-move", ease: "ease-out" }],
      replay: [
        { at: 0, on: ".dialog", attr: ["open", null] },
        { at: 400, on: ".dialog", attr: ["open", ""] },
      ],
    },
    message: {
      about: "A pilot lamp in the colour of its status, and one sentence.",
      example: (
        <div className="stack">
          {(
            [
              ["positive", "Sent.", "Your sample of brushed brass left on Tuesday."],
              ["caution", "A week more.", "The glassworks is closed, so globe shades wait."],
              ["danger", "Not paid.", "The card for ticket 209 was declined."],
            ] as const
          ).map(([status, lead, words], at) => (
            <div className="message" data-part={at === 0 ? "message" : undefined} data-status={status} role="status" key={status}>
              <i className="lamp" />
              <p>
                <strong>{lead}</strong>
                {words}
              </p>
              <button type="button" className="round clear" data-dismiss="" aria-label="Dismiss" />
            </div>
          ))}
        </div>
      ),
      states: ["rest", "busy"],
      show: (pose, state) => (
        <div className="message" data-status={state === "busy" ? "caution" : "positive"} aria-busy={state === "busy" || undefined}>
          <i className="lamp" />
          <p>{state === "busy" ? "Sending" : "Sent"}</p>
        </div>
      ),
      style: { colour: ["color-surface", "color-positive-soft", "color-caution-soft", "color-danger-soft"], corners: ["radius-card"], spacing: ["space-md"] },
      motion: [
        { when: "Waiting", what: "The pilot breathes" },
        { when: "Dismissed", what: "It goes at once" },
      ],
      replay: [
        { at: 0, on: ".message:nth-child(2)", attr: ["aria-busy", "true"] },
        { at: 2400, on: ".message:nth-child(2)", attr: ["aria-busy", null] },
        { at: 0, on: ".message", attr: ["hidden", null] },
      ],
    },
    progress: {
      about: "A coiled filament in a glass tube, hot as far as the work has got. With no figure, a knurled dial turns.",
      example: (
        <div className="stack" data-part="progress">
          <label className="gauge">
            <span>
              The kiln <output>780 of 800</output>
            </span>
            <progress className="progress" value="0.82" max="1" />
          </label>
          <span className="turning" role="status">
            <i className="knob" />
            <span>Looking up your ticket</span>
          </span>
        </div>
      ),
      states: ["rest", "busy", "empty"],
      show: (pose, state) =>
        state === "busy" ? (
          <span role="status">
            <i className="knob" />
            <span className="sr">Working</span>
          </span>
        ) : (
          <progress className="progress" aria-label="Sample" value={state === "empty" ? "0" : "0.6"} max="1" />
        ),
      style: { colour: ["color-sunken", "color-edge", "color-accent"], corners: ["radius-pill"], spacing: ["space-sm"], shadow: ["shadow-sunken"] },
      motion: [
        { when: "Work goes on", what: "The filament heats along the tube", duration: "duration-scene", ease: "ease-out" },
        { when: "No figure", what: "The dial turns until there is one" },
      ],
      replay: [
        { at: 0, on: "progress", attr: ["value", "0.05"] },
        { at: 100, on: "progress", attr: ["value", "0.35"] },
        { at: 1300, on: "progress", attr: ["value", "0.82"] },
      ],
    },
    empty: {
      about: "The drawing of what is not lit yet, on a sheet ruled like a working drawing.",
      size: "tall",
      example: (
        <div className="empty" data-part="empty">
          <Bulb />
          <h4 className="card-title">No lamps saved yet</h4>
          <p>Save one you like and it waits here, with its finish and its shade.</p>
          <a className="button" href="#guide-empty">
            Make one up
          </a>
        </div>
      ),
      states: ["empty"],
      show: () => (
        <div className="empty">
          <Bulb />
          <p>No tickets</p>
        </div>
      ),
      style: { colour: ["color-line", "object-stage-metal", "color-ink-soft"], corners: ["radius-card"], spacing: ["space-2xl", "space-sm"] },
      motion: [{ when: "At rest", what: "It does not move: nothing is on yet" }],
      replay: [],
    },
  },
};
