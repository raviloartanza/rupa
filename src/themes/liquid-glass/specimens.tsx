// Liquid Glass's guide: the parts of Rill, each a piece of glass standing in an opening through
// which the same one liquid is seen. Nothing here reaches a prompt but the markup of each example.
import type { CSSProperties, InputHTMLAttributes, ReactNode } from "react";
import type { Specimens } from "../../frame/guide/types";

const at = (value: number) => ({ "--value": value }) as CSSProperties;

// The theme's own marks: round ends, soft joins, as of something poured.
const PLAY = <path d="M7.5 6c0-1.6 1.7-2.6 3.1-1.8l8.6 5.4a2.8 2.8 0 0 1 0 4.8l-8.6 5.4c-1.4.8-3.1-.2-3.1-1.8z" />;
const PAUSE = <path d="M6 6.5a2.2 2.2 0 0 1 4.4 0v11a2.2 2.2 0 0 1-4.4 0zM13.6 6.5a2.2 2.2 0 0 1 4.4 0v11a2.2 2.2 0 0 1-4.4 0z" />;
const HEART = <path d="M12 20.4c-.4 0-.7-.1-1-.3C6.400 17 3 13.600 3 9.600 3 7 5 5 7.500 5c1.900 0 3.400 1 4.500 2.600C13.100 6 14.600 5 16.500 5 19 5 21 7 21 9.600c0 4-3.400 7.400-8 10.500-.3.200-.6.300-1 .3z" />;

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
  sample: "Low Water",
  icons: {
    Play: PLAY,
    Pause: PAUSE,
    Next: <path d="M4.5 7c0-1.3 1.4-2 2.4-1.3l7.4 5c.9.6.9 2 0 2.6l-7.4 5c-1 .7-2.4 0-2.4-1.3zM16.5 6.5a1.7 1.7 0 0 1 3.4 0v11a1.7 1.7 0 0 1-3.4 0z" />,
    Before: <path d="M19.5 7c0-1.3-1.4-2-2.4-1.3l-7.4 5c-.9.6-.9 2 0 2.6l7.4 5c1 .7 2.4 0 2.4-1.3zM7.5 6.5a1.7 1.7 0 0 0-3.4 0v11a1.7 1.7 0 0 0 3.4 0z" />,
    Queue: <path d="M4.5 4.5h11a1.6 1.6 0 0 1 0 3.2h-11a1.6 1.6 0 0 1 0-3.2zm0 6h7a1.6 1.6 0 0 1 0 3.2h-7a1.6 1.6 0 0 1 0-3.2zm0 6h6a1.6 1.6 0 0 1 0 3.2h-6a1.6 1.6 0 0 1 0-3.2zM17.800 10.500c2 2.700 3.200 4.600 3.200 6.200a3.200 3.200 0 0 1-6.400 0c0-1.600 1.200-3.500 3.200-6.200z" />,
    Keep: HEART,
    Find: <path d="M10.500 3a7.500 7.500 0 0 1 5.900 12.100l4 4a1.600 1.600 0 0 1-2.300 2.300l-4-4A7.500 7.500 0 1 1 10.500 3zm0 3.200a4.300 4.300 0 1 0 0 8.600 4.300 4.300 0 0 0 0-8.600z" />,
    Loud: <path d="M3 10.400c0-.8.6-1.4 1.400-1.4H7l4.200-3.600c.8-.7 2-.1 2 .9v11.400c0 1-1.2 1.600-2 .9L7 15H4.400c-.8 0-1.4-.6-1.4-1.4zM16.200 8.200a1.400 1.400 0 0 1 2-.1 5.400 5.400 0 0 1 0 7.800 1.400 1.400 0 0 1-2-2 2.600 2.600 0 0 0 0-3.800 1.400 1.4 0 0 1 0-1.900z" />,
    Add: <path d="M10.300 4.700a1.700 1.700 0 0 1 3.4 0v5.600h5.600a1.700 1.700 0 0 1 0 3.400h-5.600v5.600a1.700 1.700 0 0 1-3.4 0v-5.600H4.7a1.7 1.7 0 0 1 0-3.4h5.6z" />,
    Done: <path d="M3.700 10.900a1.9 1.9 0 0 1 2.700 0l3.1 3.1 8.1-8.1a1.9 1.9 0 0 1 2.7 2.7l-9.4 9.4a1.9 1.9 0 0 1-2.7 0l-4.5-4.400a1.9 1.9 0 0 1 0-2.700z" />,
    Close: <path d="M5.100 5.100a1.700 1.700 0 0 1 2.400 0L12 9.600l4.500-4.500a1.700 1.7 0 0 1 2.4 2.4L14.4 12l4.5 4.5a1.700 1.7 0 0 1-2.4 2.4L12 14.4l-4.5 4.5a1.7 1.7 0 0 1-2.4-2.4L9.6 12 5.1 7.5a1.7 1.7 0 0 1 0-2.4z" />,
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
            <label className="field" data-part="input" data-glass="">
              <span>Name of the list</span>
              <input className="input" type="text" defaultValue="Slow evenings" autoComplete="off" />
            </label>
            <label className="field" data-glass="">
              <span>Send it to</span>
              <input className="input" type="email" defaultValue="noor@" aria-invalid="true" aria-describedby="guide-input-error" autoComplete="off" />
              <span className="error" id="guide-input-error">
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
          <div className="segments" data-part="segmented" data-glass="" role="group" aria-label="Sound">
            <i className="segments-mark" aria-hidden="true" />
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
  },
};
