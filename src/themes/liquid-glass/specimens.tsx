// Liquid Glass's guide: the parts of Rill, each a piece of glass standing in an opening through
// which the same one liquid is seen. Nothing here reaches a prompt but the markup of each example.
import type { CSSProperties, InputHTMLAttributes, ReactNode } from "react";
import type { Specimens } from "../../frame/guide/types";
import { Sea } from "./page";

const at = (value: number) => ({ "--value": value }) as CSSProperties;

// The theme's own marks: round ends, soft joins, as of something poured.
const PLAY = <path d="M7.5 6c0-1.6 1.7-2.6 3.1-1.8l8.6 5.4a2.8 2.8 0 0 1 0 4.8l-8.6 5.4c-1.4.8-3.1-.2-3.1-1.8z" />;
const PAUSE = <path d="M6 6.5a2.2 2.2 0 0 1 4.4 0v11a2.2 2.2 0 0 1-4.4 0zM13.6 6.5a2.2 2.2 0 0 1 4.4 0v11a2.2 2.2 0 0 1-4.4 0z" />;
const FIND = <path d="M10.500 3a7.500 7.500 0 0 1 5.900 12.100l4 4a1.600 1.600 0 0 1-2.300 2.300l-4-4A7.500 7.500 0 1 1 10.500 3zm0 3.200a4.300 4.300 0 1 0 0 8.600 4.300 4.300 0 0 0 0-8.600z" />;
const CLOSE = <path d="M5.100 5.100a1.700 1.700 0 0 1 2.400 0L12 9.600l4.500-4.500a1.700 1.700 0 0 1 2.400 2.400L14.400 12l4.500 4.500a1.700 1.700 0 0 1-2.400 2.400L12 14.400l-4.5 4.5a1.700 1.700 0 0 1-2.400-2.400L9.600 12 5.100 7.500a1.700 1.700 0 0 1 0-2.400z" />;
const HEART = <path d="M12 20.4c-.4 0-.7-.1-1-.3C6.400 17 3 13.600 3 9.600 3 7 5 5 7.500 5c1.900 0 3.400 1 4.500 2.600C13.100 6 14.600 5 16.500 5 19 5 21 7 21 9.600c0 4-3.400 7.400-8 10.500-.3.200-.6.300-1 .3z" />;

const Icon = ({ path }: { path: ReactNode }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {path}
  </svg>
);

/** The opening the large example stands in. */
function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="basin" data-basin="">
      {children}
    </div>
  );
}

/** A small opening for one state of a part. */
function Basin({ children }: { children: ReactNode }) {
  return (
    <div className="basin" data-basin="small">
      {children}
    </div>
  );
}

function Switch({ words, ...input }: { words: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="switch" data-part="switch">
      <span>{words}</span>
      <input type="checkbox" role="switch" {...input} />
      <span className="switch-track" aria-hidden="true">
        <span className="switch-drop" />
      </span>
    </label>
  );
}

function Check({ words, ...input }: { words: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="check" data-part="checkbox">
      <span className="checkbox-box">
        <input type="checkbox" className="checkbox" {...input} />
        <i aria-hidden="true" />
      </span>
      <span>{words}</span>
    </label>
  );
}

export const specimens: Specimens = {
  title: "Every part of Rill",
  lead: "What floats and is pressed is glass, with the same liquid behind it. What is only read stands on the calm dark.",
  ground: <Sea />,
  sample: "Low Water",
  icons: {
    Play: PLAY,
    Pause: PAUSE,
    Next: <path d="M4.5 7c0-1.3 1.4-2 2.4-1.3l7.4 5c.9.6.9 2 0 2.6l-7.4 5c-1 .7-2.4 0-2.4-1.3zM16.5 6.5a1.7 1.7 0 0 1 3.4 0v11a1.7 1.7 0 0 1-3.4 0z" />,
    Before: <path d="M19.5 7c0-1.3-1.4-2-2.4-1.3l-7.4 5c-.9.6-.9 2 0 2.6l7.4 5c1 .7 2.4 0 2.4-1.3zM7.5 6.5a1.7 1.7 0 0 0-3.4 0v11a1.7 1.7 0 0 0 3.4 0z" />,
    Queue: <path d="M4.5 4.5h11a1.6 1.6 0 0 1 0 3.2h-11a1.6 1.6 0 0 1 0-3.2zm0 6h7a1.6 1.6 0 0 1 0 3.2h-7a1.6 1.6 0 0 1 0-3.2zm0 6h6a1.6 1.6 0 0 1 0 3.2h-6a1.6 1.6 0 0 1 0-3.2zM17.800 10.500c2 2.700 3.200 4.600 3.200 6.200a3.200 3.200 0 0 1-6.400 0c0-1.600 1.200-3.500 3.200-6.200z" />,
    Keep: HEART,
    Find: FIND,
    Loud: <path d="M3 10.400c0-.8.6-1.4 1.400-1.4H7l4.200-3.600c.8-.7 2-.1 2 .9v11.400c0 1-1.2 1.600-2 .9L7 15H4.400c-.8 0-1.4-.6-1.4-1.4zM16.200 8.200a1.400 1.400 0 0 1 2-.1 5.400 5.400 0 0 1 0 7.800 1.400 1.400 0 0 1-2-2 2.600 2.600 0 0 0 0-3.800 1.400 1.4 0 0 1 0-1.900z" />,
    Add: <path d="M10.300 4.700a1.700 1.700 0 0 1 3.4 0v5.600h5.600a1.700 1.700 0 0 1 0 3.400h-5.600v5.600a1.700 1.700 0 0 1-3.4 0v-5.600H4.7a1.7 1.7 0 0 1 0-3.4h5.6z" />,
    Done: <path d="M3.700 10.900a1.9 1.9 0 0 1 2.700 0l3.1 3.1 8.1-8.1a1.9 1.9 0 0 1 2.7 2.7l-9.4 9.4a1.9 1.9 0 0 1-2.7 0l-4.5-4.400a1.9 1.9 0 0 1 0-2.700z" />,
    Close: CLOSE,
    Drop: <path d="M12 2.500c4.300 5 6.800 8.700 6.800 12a6.800 6.800 0 0 1-13.6 0c0-3.300 2.500-7 6.800-12z" />,
  },
  parts: {
    button: {
      about: "A pill of glass that lights from where it is touched and gives like gel under a press.",
      example: (
        <div className="basin" data-basin="">
          <div className="actions" data-part="button">
            <button type="button" className="button" data-kind="primary" data-glass="">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {PLAY}
              </svg>
              <span data-veil="words">Play all</span>
            </button>
            <button type="button" className="button" data-glass="">
              <span data-veil="words">Add to queue</span>
            </button>
            <button type="button" className="button button-round" data-glass="" aria-label="Keep Salt Hours">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {HEART}
              </svg>
            </button>
            <button type="button" className="button" data-status="danger" data-glass="">
              <span data-veil="words">Clear queue</span>
            </button>
            <button type="button" className="button" disabled>
              <span>Saved</span>
            </button>
          </div>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "disabled", "busy"],
      show: (pose, state) => (
        <Basin>
          <button type="button" className="button" aria-busy={state === "busy" || undefined} {...pose}>
            <span>{state === "busy" ? "Saving" : "Save"}</span>
          </button>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".button:first-child", state: "hover" },
        { at: 800, on: ".button:first-child", state: "hover active" },
        { at: 1200, on: ".button:first-child", state: "" },
        { at: 1500, on: ".button:nth-child(2)", attr: ["aria-busy", "true"] },
        { at: 4200, on: ".button:nth-child(2)", attr: ["aria-busy", null] },
      ],
    },
    switch: {
      about: "A channel of glass with a drop in it, which draws itself out as it flows across.",
      example: (
        <div className="basin" data-basin="">
          <div className="panel" data-glass="">
            <Switch words="Let songs overlap" defaultChecked />
            <Switch words="Even out the loudness" />
            <Switch words="Play on in the car" disabled />
          </div>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => (
        <Basin>
          <label className="switch">
            <input type="checkbox" role="switch" aria-label="Overlap" defaultChecked={state === "checked"} {...pose} />
            <span className="switch-track" aria-hidden="true">
              <span className="switch-drop" />
            </span>
          </label>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".switch:nth-child(2) input", press: true },
        { at: 1200, on: ".switch:nth-child(1) input", press: true },
        { at: 2400, on: ".switch:nth-child(2) input", press: true },
        { at: 3300, on: ".switch:nth-child(1) input", press: true },
      ],
    },
    slider: {
      about: "A vein of the liquid with a drop on it, which swells under the hand and draws out as it runs.",
      example: (
        <div className="basin" data-basin="">
          <div className="panel" data-glass="">
            <label className="dial" data-part="slider">
              <span>Loudness</span>
              <output data-unit=" %">
                64 %
              </output>
              <input type="range" min="0" max="100" defaultValue="64" style={at(0.64)} />
            </label>
            <label className="dial">
              <span>Overlap</span>
              <output data-unit=" s">
                4 s
              </output>
              <input type="range" min="0" max="12" defaultValue="4" style={at(4 / 12)} />
            </label>
          </div>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "disabled"],
      show: (pose) => (
        <Basin>
          <input type="range" aria-label="Loudness" min="0" max="100" defaultValue="56" style={at(0.56)} {...pose} />
        </Basin>
      ),
      replay: [
        { at: 0, on: ".dial:first-child input", state: "hover active" },
        { at: 100, on: ".dial:first-child input", value: "22" },
        { at: 800, on: ".dial:first-child input", value: "88" },
        { at: 1500, on: ".dial:first-child input", value: "64" },
        { at: 1900, on: ".dial:first-child input", state: "" },
      ],
    },
    checkbox: {
      about: "A bead of glass that the liquid rises into when it is chosen.",
      example: (
        <div className="basin" data-basin="">
          <div className="panel" data-glass="">
            <Check words="Keep for the road" defaultChecked />
            <Check words="Only over Wi-Fi" />
            <Check words="Words on screen" disabled />
          </div>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => (
        <Basin>
          <span className="checkbox-box">
            <input type="checkbox" className="checkbox" aria-label="Keep" defaultChecked={state === "checked"} {...pose} />
            <i aria-hidden="true" />
          </span>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".check:nth-child(2) input", press: true },
        { at: 1200, on: ".check:nth-child(1) input", press: true },
        { at: 2200, on: ".check:nth-child(2) input", press: true },
        { at: 3000, on: ".check:nth-child(1) input", press: true },
      ],
    },
    input: {
      about: "A field of glass for a few words, which says what is wrong under the line it is wrong on.",
      example: (
        <div className="basin" data-basin="">
          <div className="fields">
            <label className="field" data-glass="">
              <span>Name of the list</span>
              <input className="input" type="text" defaultValue="Slow evenings" autoComplete="off" />
            </label>
            <label className="field" data-part="input" data-glass="">
              <span>Send it to</span>
              <input className="input" type="email" defaultValue="noor@" aria-invalid="true" aria-describedby="g-input-error" autoComplete="off" />
              <span className="error" id="g-input-error">
                Write a whole address, such as noor@rill.example.
              </span>
            </label>
          </div>
        </div>
      ),
      states: ["rest", "hover", "focus", "invalid", "disabled"],
      show: (pose, state) => (
        <Basin>
          <input className="input" type="text" aria-label="Name" defaultValue={state === "invalid" ? "??" : "Evenings"} aria-invalid={state === "invalid" || undefined} {...pose} />
        </Basin>
      ),
      replay: [
        { at: 0, on: ".field:first-child .input", state: "hover" },
        { at: 600, on: ".field:first-child .input", state: "focus" },
        { at: 1100, on: ".field:first-child .input", value: "Slow mornings" },
        { at: 2400, on: ".field:first-child .input", value: "Slow evenings" },
        { at: 2900, on: ".field:first-child .input", state: "" },
      ],
    },
    segmented: {
      about: "One rail of glass, where a drop flows to the choice you make.",
      example: (
        <div className="basin" data-basin="">
          <div className="segments" data-part="segmented" data-glass="" data-marks="" role="group" aria-label="Sound">
            <i className="mark" aria-hidden="true" />
            {["Soft", "Warm", "Clear", "Deep", "Loud"].map((words, i) => (
              <button type="button" className="segment" aria-pressed={i === 1} key={words}>
                {words}
              </button>
            ))}
          </div>
        </div>
      ),
      states: ["rest", "hover", "focus", "active", "selected", "disabled"],
      show: (pose, state) => (
        <Basin>
          <div className="segments" role="group" aria-label="Sound">
            <button type="button" className="segment" aria-pressed={state === "selected"} {...pose}>
              Soft
            </button>
            <button type="button" className="segment" aria-pressed={state !== "selected"} disabled={state === "disabled"}>
              Loud
            </button>
          </div>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".segment:nth-child(5)", press: true },
        { at: 1200, on: ".segment:nth-child(2)", press: true },
        { at: 2400, on: ".segment:nth-child(3)", press: true },
      ],
    },
    link: {
      about: "Words with a line under them, which fills with the liquid where you already are.",
      size: "low",
      example: (
        <Stage>
          <p data-part="link">
            The words are in the <a className="link" href="#guide-link">sleeve notes</a>, and the rest under{" "}
            <a className="link" href="#guide-link" aria-current="page">
              this record
            </a>
            .
          </p>
        </Stage>
      ),
      states: ["rest", "hover", "focus", "active", "current"],
      show: (pose, state) => (
        <Basin>
          <a className="link" href="#guide-link" aria-current={state === "current" ? "page" : undefined} {...pose}>
            Notes
          </a>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".link:first-of-type", state: "hover" },
        { at: 900, on: ".link:first-of-type", state: "hover active" },
        { at: 1300, on: ".link:first-of-type", state: "" },
      ],
    },
    menu: {
      about: "A tray of glass that flows out of its button and back into it.",
      size: "tall",
      example: (
        <Stage>
          <details className="menu" data-part="menu" open>
            <summary className="button" data-glass="">
              <span data-veil="words">Glasshouse Rain</span>
            </summary>
            <div className="menu-list">
              <button type="button" className="menu-item">
                Play it next
              </button>
              <button type="button" className="menu-item">
                Put on a list
              </button>
              <button type="button" className="menu-item" disabled>
                Send to someone
              </button>
              <button type="button" className="menu-item" data-status="danger" data-open="remove">
                Take off this list
              </button>
            </div>
          </details>
          <dialog className="dialog" data-name="remove" aria-label="Taking a song off the list">
            <p>Take it off this list? It stays in your library.</p>
            <div className="actions">
              <button type="button" className="button" data-close="">
                Keep it there
              </button>
              <button type="button" className="button" data-status="danger" data-close="">
                Take it off
              </button>
            </div>
          </dialog>
        </Stage>
      ),
      states: ["rest", "hover", "focus", "active", "open", "disabled"],
      show: (pose, state) => (
        <Basin>
          <details className="menu" open={state === "open"}>
            <summary className="button" aria-disabled={state === "disabled" || undefined} data-state={pose["data-state"]}>
              <span>More</span>
            </summary>
            <div className="menu-list">
              <button type="button" className="menu-item">
                Next
              </button>
            </div>
          </details>
        </Basin>
      ),
      replay: [
        { at: 0, on: "details", attr: ["open", null] },
        { at: 500, on: "details", attr: ["open", ""] },
        { at: 1100, on: ".menu-item:nth-child(2)", state: "hover" },
        { at: 2000, on: ".menu-item:nth-child(2)", state: "" },
      ],
    },
    textarea: {
      about: "Room for longer words, a channel on the calm sheet that grows when pulled.",
      example: (
        <label className="field sheet" data-part="textarea">
          <span>A note for this list</span>
          <textarea className="input" rows={3} defaultValue="For the drive home, after the rain. Nothing with a fast start." />
        </label>
      ),
      states: ["rest", "hover", "focus", "invalid", "disabled"],
      show: (pose, state) => <textarea className="input" rows={2} aria-label="Note" defaultValue={state === "invalid" ? "" : "Slow ones."} aria-invalid={state === "invalid" || undefined} {...pose} />,
      replay: [
        { at: 0, on: ".input", state: "hover" },
        { at: 700, on: ".input", state: "focus" },
        { at: 1300, on: ".input", value: "For the drive home." },
        { at: 2600, on: ".input", value: "For the drive home, after the rain. Nothing with a fast start." },
        { at: 3000, on: ".input", state: "" },
      ],
    },
    search: {
      about: "A pill of glass with a sign, where a drop of light runs while it looks.",
      example: (
        <Stage>
          <label className="search" data-part="search" data-glass="">
            <Icon path={FIND} />
            <input className="input" type="search" aria-label="Find a song" placeholder="Find a song" defaultValue="Paper" autoComplete="off" />
            <button type="button" className="step" data-clear="" aria-label="Empty the search">
              <Icon path={CLOSE} />
            </button>
          </label>
        </Stage>
      ),
      states: ["rest", "hover", "focus", "empty", "busy", "disabled"],
      show: (pose, state) => (
        <Basin>
          <label className="search" aria-busy={state === "busy" || undefined} data-state={state === "hover" ? "hover" : undefined}>
            <Icon path={FIND} />
            <input className="input" type="search" aria-label="Find" placeholder="Find" defaultValue={state === "empty" ? "" : "Rain"} disabled={pose.disabled} data-state={state === "focus" ? "focus" : undefined} />
          </label>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".input", state: "focus" },
        { at: 400, on: ".input", value: "Paper Lan" },
        { at: 900, on: ".search", attr: ["aria-busy", "true"] },
        { at: 2600, on: ".search", attr: ["aria-busy", null] },
        { at: 2900, on: ".input", state: "" },
      ],
    },
    select: {
      about: "A pill that names the choice, whose list flows out of it as glass where a browser lets it.",
      example: (
        <Stage>
          <label className="field" data-part="select" data-glass="">
            <span>Where it plays</span>
            <select className="select" defaultValue="Kitchen speaker">
              <option>This telephone</option>
              <option>Kitchen speaker</option>
              <option>The car</option>
              <option disabled>Upstairs, asleep</option>
            </select>
          </label>
        </Stage>
      ),
      states: ["rest", "hover", "focus", "open", "disabled"],
      show: (pose, state) => (
        <Basin>
          <select className="select" aria-label="Plays on" defaultValue="car" {...pose} data-state={state === "open" ? "open" : pose["data-state"]}>
            <option value="car">Car</option>
            <option value="home">Home</option>
          </select>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".select", state: "hover" },
        { at: 900, on: ".select", state: "focus" },
        { at: 1800, on: ".select", state: "" },
      ],
    },
    radio: {
      about: "Round beads in a row of choices, with a drop behind the chosen one that flows to the next.",
      example: (
        <Stage>
          <div className="panel radios" data-part="radio" data-glass="" data-marks="" role="radiogroup" aria-label="How it sounds">
            <i className="mark" aria-hidden="true" />
            {["Light on data", "Full", "As it was recorded"].map((words, i) => (
              <label className="check" key={words}>
                <input type="radio" className="radio" name="g-sound" defaultChecked={i === 1} />
                <span>{words}</span>
              </label>
            ))}
          </div>
        </Stage>
      ),
      states: ["rest", "hover", "focus", "active", "checked", "disabled"],
      show: (pose, state) => (
        <Basin>
          <input type="radio" className="radio" aria-label="Full" defaultChecked={state === "checked"} {...pose} />
        </Basin>
      ),
      replay: [
        { at: 0, on: ".check:nth-of-type(3) input", press: true },
        { at: 1200, on: ".check:nth-of-type(1) input", press: true },
        { at: 2400, on: ".check:nth-of-type(2) input", press: true },
      ],
    },
    navigation: {
      about: "A rail of places with a drop of glass on the one you are in.",
      size: "low",
      example: (
        <Stage>
          <nav className="places" data-part="navigation" data-glass="" data-marks="" aria-label="Rooms of the player">
            <i className="mark" aria-hidden="true" />
            {["Listening", "Waiting", "Shelves"].map((words, i) => (
              <a className="place" href="#guide-navigation" aria-current={i === 0 ? "page" : undefined} key={words}>
                <span data-veil="words">{words}</span>
              </a>
            ))}
          </nav>
        </Stage>
      ),
      states: ["rest", "hover", "focus", "active", "current"],
      show: (pose, state) => (
        <Basin>
          <nav className="places" aria-label="Sample">
            <a className="place" href="#guide-navigation" aria-current={state === "current" ? "page" : undefined} {...pose}>
              Shelves
            </a>
          </nav>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".place:nth-of-type(3)", press: true },
        { at: 1200, on: ".place:nth-of-type(2)", press: true },
        { at: 2400, on: ".place:nth-of-type(1)", press: true },
      ],
    },
    tabs: {
      about: "A drop runs along the rail to the tab you press, and its panel rises in place of the last.",
      size: "tall",
      example: (
        <Stage>
          <div className="tabs" data-part="tabs">
            <div role="tablist" data-glass="" data-marks="" aria-label="On this record">
              <i className="mark" aria-hidden="true" />
              {["Songs", "People", "Making of"].map((words, i) => (
                <button type="button" role="tab" id={`g-tab-${i}`} aria-controls={`g-panel-${i}`} aria-selected={i === 0} tabIndex={i === 0 ? undefined : -1} key={words}>
                  <span data-veil="words">{words}</span>
                </button>
              ))}
            </div>
            <div role="tabpanel" id="g-panel-0" aria-labelledby="g-tab-0" className="sheet field">
              <p>Nine songs, forty one minutes, none of them in a hurry.</p>
            </div>
            <div role="tabpanel" id="g-panel-1" aria-labelledby="g-tab-1" className="sheet field" hidden>
              <p>Vela Marin sings and plays the slow organ. Two friends hold the rest.</p>
            </div>
            <div role="tabpanel" id="g-panel-2" aria-labelledby="g-tab-2" className="sheet field" hidden>
              <p>Recorded in one winter, in a room over a boat shed.</p>
            </div>
          </div>
        </Stage>
      ),
      states: ["rest", "hover", "focus", "active", "selected", "disabled"],
      show: (pose, state) => (
        <Basin>
          <div role="tablist" aria-label="Sample">
            <button type="button" role="tab" aria-selected={state === "selected"} {...pose}>
              Songs
            </button>
          </div>
        </Basin>
      ),
      replay: [
        { at: 0, on: "[role=tab]:nth-of-type(2)", press: true },
        { at: 1200, on: "[role=tab]:nth-of-type(3)", press: true },
        { at: 2400, on: "[role=tab]:nth-of-type(1)", press: true },
      ],
    },
    accordion: {
      about: "Questions on a calm sheet, each with a bead that runs down as its answer opens.",
      size: "tall",
      example: (
        <div className="accordion sheet" data-part="accordion">
          <details name="g-ask" open>
            <summary>Does it play without a connection?</summary>
            <p>Yes, once a record is kept for the road. It keeps up to twelve of them.</p>
          </details>
          <details name="g-ask">
            <summary>Can two people share a queue?</summary>
            <p>Anyone in the room may add to it. Only you may empty it.</p>
          </details>
          <details name="g-ask">
            <summary>Where do the covers come from?</summary>
            <p>Each record brings its own, drawn by the people who made it.</p>
          </details>
        </div>
      ),
      states: ["rest", "hover", "focus", "open", "disabled"],
      show: (pose, state) => (
        <div className="accordion sheet">
          <details open={state === "open"}>
            <summary aria-disabled={state === "disabled" || undefined} data-state={pose["data-state"]}>
              Sharing
            </summary>
            <p>One room.</p>
          </details>
        </div>
      ),
      replay: [
        { at: 0, on: "details:nth-of-type(2) summary", press: true },
        { at: 1400, on: "details:nth-of-type(3) summary", press: true },
        { at: 2800, on: "details:nth-of-type(1) summary", press: true },
      ],
    },
    card: {
      about: "A sheet with its picture, which rises toward the hand and takes a lit rim when chosen.",
      size: "wide",
      example: (
        <div className="actions">
          <article className="card sheet" data-part="card" data-choose="" aria-current="true">
            <span className="card-art" aria-hidden="true" />
            <h4>Low Water</h4>
            <p>Vela Marin. Nine songs for the hour before the tide turns.</p>
            <a className="link" href="#guide-card">
              Open the record
            </a>
          </article>
          <article className="card sheet" data-choose="">
            <span className="card-art" aria-hidden="true" />
            <h4>Summer Annex</h4>
            <p>The Slow Arcade. Organ, brushes and a room with the windows up.</p>
            <a className="link" href="#guide-card">
              Open the record
            </a>
          </article>
        </div>
      ),
      states: ["rest", "hover", "focus", "selected"],
      show: (pose, state) => (
        <article className="card sheet" aria-current={state === "selected" ? "true" : undefined} data-state={state === "focus" ? "focus-within" : pose["data-state"]}>
          <h4>Annex</h4>
          <a className="link" href="#guide-card" data-state={state === "focus" ? "focus" : undefined}>
            Open
          </a>
        </article>
      ),
      replay: [
        { at: 0, on: ".card:nth-of-type(2)", state: "hover" },
        { at: 900, on: ".card:nth-of-type(2)", press: true },
        { at: 2400, on: ".card:nth-of-type(1)", press: true },
        { at: 2400, on: ".card:nth-of-type(2)", state: "" },
      ],
    },
    list: {
      about: "Rows on a calm sheet, lit under the hand and marked where one is playing.",
      example: (
        <ul className="list sheet" data-part="list">
          {[
            ["Night Ferry", "Vela Marin", "3:41"],
            ["Paper Lanterns", "The Slow Arcade", "4:05"],
            ["Copper Morning", "Ines Maro", "2:58"],
          ].map(([title, by, length], i) => (
            <li key={title}>
              <button type="button" className="row" data-choose="" aria-current={i === 0 ? "true" : undefined}>
                <span className="row-words">
                  <b>{title}</b>
                  <small>{by}</small>
                </span>
                <span className="time">{length}</span>
              </button>
            </li>
          ))}
        </ul>
      ),
      states: ["rest", "hover", "focus", "selected"],
      show: (pose, state) => (
        <ul className="list sheet">
          <li>
            <button type="button" className="row" aria-current={state === "selected" ? "true" : undefined} {...pose}>
              <span className="row-words">
                <b>Night Ferry</b>
              </span>
            </button>
          </li>
        </ul>
      ),
      replay: [
        { at: 0, on: "li:nth-of-type(2) .row", state: "hover" },
        { at: 700, on: "li:nth-of-type(2) .row", press: true },
        { at: 2200, on: "li:nth-of-type(1) .row", press: true },
        { at: 2200, on: "li:nth-of-type(2) .row", state: "" },
      ],
    },
    table: {
      about: "Figures on a calm sheet, sorted by their heading, the rows sliding into their new order.",
      size: "wide",
      example: (
        <div className="table-wrap sheet" role="region" aria-label="Played this month" tabIndex={0} data-part="table">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">
                  <button type="button" className="sort">
                    Song
                  </button>
                </th>
                <th scope="col">Sung by</th>
                <th scope="col" aria-sort="descending">
                  <button type="button" className="sort">
                    Played
                  </button>
                </th>
                <th scope="col">Length</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Night Ferry", "Vela Marin", "41", "3:41"],
                ["Glasshouse Rain", "Ines Maro", "27", "5:12"],
                ["Copper Morning", "Ines Maro", "19", "2:58"],
                ["Paper Lanterns", "The Slow Arcade", "8", "4:05"],
              ].map(([title, by, played, length]) => (
                <tr data-choose="" key={title}>
                  <td>
                    <a className="link" href="#guide-table">
                      {title}
                    </a>
                  </td>
                  <td>{by}</td>
                  <td>{played}</td>
                  <td>{length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
      states: ["rest", "hover", "focus", "selected", "empty"],
      show: (pose, state) => (
        <div className="table-wrap sheet">
          <table className="table">
            <tbody>
              <tr aria-current={state === "selected" ? "true" : undefined} data-state={pose["data-state"]}>
                <td>{state === "empty" ? "No songs yet" : "Night Ferry"}</td>
                <td>{state === "empty" ? "" : "41"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      ),
      replay: [
        { at: 0, on: "th:nth-of-type(1) .sort", press: true },
        { at: 1600, on: "th:nth-of-type(3) .sort", press: true },
      ],
    },
    badge: {
      about: "A word on a small sheet, with a bead of its kind.",
      size: "low",
      example: (
        <p className="actions" data-part="badge">
          <span className="badge sheet">New record</span>
          <span className="badge sheet" data-status="positive">
            Kept for the road
          </span>
          <span className="badge sheet" data-status="caution">
            Data saver on
          </span>
          <span className="badge sheet" data-status="danger">
            Not sent
          </span>
        </p>
      ),
      states: ["rest"],
      show: () => (
        <span className="badge sheet" data-status="positive">
          Kept
        </span>
      ),
      replay: [],
    },
    avatar: {
      about: "A round sheet with the liquid settled in its foot, and an empty bead for nobody.",
      size: "low",
      example: (
        <div className="avatars" data-part="avatar">
          <span className="avatar sheet" role="img" aria-label="Noor Vance">
            NV
          </span>
          <span className="avatar sheet" role="img" aria-label="Ines Maro">
            IM
          </span>
          <span className="avatar sheet" role="img" aria-label="A guest" data-empty="" />
        </div>
      ),
      states: ["rest", "empty"],
      show: (pose, state) => (
        <span className="avatar sheet" role="img" aria-label="Listener" data-empty={state === "empty" ? "" : undefined}>
          {state === "empty" ? "" : "NV"}
        </span>
      ),
      replay: [],
    },
    tooltip: {
      about: "A small bead of glass that forms over what it names.",
      size: "tall",
      example: (
        <Stage>
          <span className="tip" data-part="tooltip" data-state="hover">
            <button type="button" className="button button-round" data-glass="" aria-label="What overlap means" aria-describedby="g-tip">
              ?
            </button>
            <span role="tooltip" id="g-tip">
              The end of a song and the start of the next are heard together.
            </span>
          </span>
        </Stage>
      ),
      states: ["rest", "hover", "focus"],
      show: (pose, state) => (
        <Basin>
          <span className="tip" data-state={state === "hover" ? "hover" : undefined}>
            <button type="button" className="button button-round" aria-label="Help" data-state={state === "focus" ? "focus" : undefined}>
              ?
            </button>
            <span role="tooltip">Overlap</span>
          </span>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".tip", state: "" },
        { at: 800, on: ".tip", state: "hover" },
      ],
    },
    dialog: {
      about: "A large pane that forms over the dimmed page to ask before something is lost.",
      size: "tall",
      example: (
        <Stage>
          <dialog className="dialog" data-part="dialog" data-glass="" open aria-label="Emptying the queue">
            <p data-veil="words">Empty the queue? The nine songs stay in your library.</p>
            <div className="actions">
              <button type="button" className="button">
                <span data-veil="words">Leave them</span>
              </button>
              <button type="button" className="button" data-status="danger">
                <span data-veil="words">Empty it</span>
              </button>
            </div>
          </dialog>
        </Stage>
      ),
      states: ["open", "busy"],
      show: (pose, state) => (
        <Basin>
          <dialog className="dialog" open aria-label="Sample" aria-busy={state === "busy" || undefined}>
            <p>Empty it?</p>
            <button type="button" className="button" data-status="danger" aria-busy={state === "busy" || undefined}>
              <span>{state === "busy" ? "Emptying" : "Empty"}</span>
            </button>
          </dialog>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".button[data-status]", state: "hover" },
        { at: 700, on: ".button[data-status]", attr: ["aria-busy", "true"] },
        { at: 2800, on: ".button[data-status]", attr: ["aria-busy", null] },
        { at: 2800, on: ".button[data-status]", state: "" },
      ],
    },
    message: {
      about: "A capsule of glass with a bead of its kind, which leaves the way it came.",
      example: (
        <Stage>
          <div className="message" data-part="message" data-glass="" data-status="positive" role="status">
            <i aria-hidden="true" />
            <p data-veil="words">Low Water is kept for the road.</p>
            <button type="button" className="step" data-dismiss="" aria-label="Dismiss">
              <Icon path={CLOSE} />
            </button>
          </div>
          <div className="message" data-glass="" data-status="caution" role="status">
            <i aria-hidden="true" />
            <p data-veil="words">No connection. Kept songs still play.</p>
          </div>
        </Stage>
      ),
      states: ["rest", "busy"],
      show: (pose, state) => (
        <Basin>
          <div className="message" role="status" aria-busy={state === "busy" || undefined} data-status="positive">
            <i aria-hidden="true" />
            <p>{state === "busy" ? "Keeping" : "Kept"}</p>
          </div>
        </Basin>
      ),
      replay: [
        { at: 0, on: ".message", attr: ["aria-busy", "true"] },
        { at: 2200, on: ".message", attr: ["aria-busy", null] },
      ],
    },
    progress: {
      about: "A vein of the liquid that fills, and a swell that runs along it while the amount is unknown.",
      size: "low",
      example: (
        <label className="gauge sheet" data-part="progress">
          <span>Keeping Summer Annex for the road</span>
          <progress className="progress" max="100" value="40">
            40 %
          </progress>
        </label>
      ),
      states: ["rest", "busy", "empty"],
      show: (pose, state) => <progress className="progress" max="100" value={state === "busy" ? undefined : state === "empty" ? 0 : 40} aria-label="Kept" aria-busy={state === "busy" || undefined} />,
      replay: [
        { at: 0, on: ".progress", attr: ["value", "10"] },
        { at: 600, on: ".progress", attr: ["value", "55"] },
        { at: 1300, on: ".progress", attr: ["value", null] },
        { at: 3200, on: ".progress", attr: ["value", "40"] },
      ],
    },
    empty: {
      about: "The whole drop at rest, one sentence and one way out.",
      size: "tall",
      example: (
        <div className="empty sheet" data-part="empty">
          <i aria-hidden="true" />
          <p>Nothing kept yet; what you keep waits here, ready for the road.</p>
          <button type="button" className="button">
            <span>Find something</span>
          </button>
        </div>
      ),
      states: ["empty"],
      show: () => (
        <div className="empty sheet">
          <i aria-hidden="true" />
          <p>No songs yet.</p>
        </div>
      ),
      replay: [],
    },
  },
};
