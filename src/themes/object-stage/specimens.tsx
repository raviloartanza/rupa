// Object Stage's guide: each core component as a part of the lamp, in the words of the
// workshop. Nothing here reaches a prompt but the markup of each example.
import type { Specimens } from "../../frame/guide/types";
import { Lever, Tick } from "./drawings";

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
        <div className="choices" data-part="switch">
          <label className="check">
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
        <div className="choices" data-part="checkbox">
          <label className="check">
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
        <div className="fields" data-part="input">
          <label className="field">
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
  },
};
