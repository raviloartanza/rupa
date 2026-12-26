// Object Stage's page: a workshop that makes one lamp. Every word and price of it is here and
// in app.tsx, what it does, and nowhere else, so none of them reaches a prompt.
import type { ReactNode } from "react";
import { App } from "./app";

const LEVELS = [["15", "Low"], ["70", "Evening"], ["100", "Full"]] as const;
const FINISHES = [["brushed", "Brushed", 0], ["polished", "Polished", 40], ["blackened", "Blackened", 60]] as const;
const SHADES = [["dome", "Dome", 380], ["cone", "Cone", 400], ["globe", "Globe", 420]] as const;
/** A colour of the lamp, so much of it into the dark of the room. */
const tint = (colour: string, share: number | string) => `color-mix(in oklab, ${colour} ${share}${typeof share === "number" ? "%" : ""}, var(--color-ground))`;
const METAL = "var(--object-stage-metal)";
const STONE = "var(--object-stage-stone)";
const WARM = "var(--color-accent)";
/** What glows, by as much as the light is up. */
const LIT = { fill: tint("var(--object-stage-glass)", "calc(20% + var(--level) * 80%)") };
const GLOW = { opacity: "var(--level)", transition: "opacity var(--duration-move) var(--ease-out)" };
const ARM = "M212 598V250c0-112 66-172 122-172 48 0 66 34 66 82";

/** One gradient: its stops as [place, colour, how much of it]. */
function Fade({ id, stops, ...line }: { id: string; stops: [number, string, number][]; x1?: number; y1?: number; x2?: number; y2?: number }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="0" {...line}>
      {stops.map(([offset, colour, opacity]) => (
        <stop offset={offset} style={{ stopColor: colour, stopOpacity: opacity }} key={offset} />
      ))}
    </linearGradient>
  );
}

function Glow({ id, stops }: { id: string; stops: [number, string, number][] }) {
  return (
    <radialGradient id={id}>
      {stops.map(([offset, colour, opacity]) => (
        <stop offset={offset} style={{ stopColor: colour, stopOpacity: opacity }} key={offset} />
      ))}
    </radialGradient>
  );
}

/** The picture that stands before the scene is drawn, and where none can be, and the lamp's three finishes on their swatches. */
const DRAWN = `.swatch[data-finish="brushed"] { background-image: repeating-linear-gradient(100deg, ${METAL} 0 2px, var(--color-edge) 2px 3px); }
.swatch[data-finish="polished"] { background-image: radial-gradient(circle at 34% 28%, var(--color-ink), ${METAL} 30%, var(--color-sunken)); }
.swatch[data-finish="blackened"] { background-image: radial-gradient(circle at 34% 28%, ${METAL}, var(--color-sunken) 55%); }
.drawn { position: absolute; inset: 8% 6% 4% auto; width: 52%; height: 88%; overflow: visible; }
@media (max-aspect-ratio: 4/5) { .drawn { inset: 6% 0 auto; width: 100%; height: 44%; } }
[data-still-shade] { display: none; }
${["dome", "cone", "globe"].map((shade) => `[data-shade="${shade}"] [data-still-shade="${shade}"]`).join(", ")} { display: inline; }`;

function Still() {
  return (
    <svg className="drawn" viewBox="0 0 600 720" preserveAspectRatio="xMidYMax meet">
      {/* Where the drawing stands, the shade the visitor chose, and the finishes. Here, not in the recipes: they are this lamp's. */}
      <style>{DRAWN}</style>
      <defs>
        <Glow id="object-stage-glow" stops={[[0, WARM, 0.5], [0.45, WARM, 0.18], [1, WARM, 0]]} />
        <Glow id="object-stage-pool" stops={[[0, tint(WARM, 70), 0.75], [0.5, tint(WARM, 40), 0.35], [1, WARM, 0]]} />
        <Glow id="object-stage-shade-shadow" stops={[[0, "var(--color-ground)", 0.95], [0.6, "var(--color-ground)", 0.6], [1, "var(--color-ground)", 0]]} />
        <Fade id="object-stage-beam" x2={0} y2={1} stops={[[0, WARM, 0.22], [1, WARM, 0]]} />
        <Fade id="object-stage-metal" stops={[[0, tint(METAL, 10), 1], [0.3, tint(METAL, 42), 1], [0.47, tint(METAL, 90), 1], [0.6, tint(METAL, 45), 1], [1, tint(METAL, 14), 1]]} />
        <Fade id="object-stage-stone" stops={[[0, tint(STONE, 16), 1], [0.62, tint(STONE, 46), 1], [1, tint(STONE, 24), 1]]} />
        <Fade id="object-stage-top" x1={0} y1={1} x2={1} y2={0} stops={[[0, tint(STONE, 34), 1], [1, tint(STONE, 82), 1]]} />
      </defs>
      <ellipse style={GLOW} cx="380" cy="640" rx="380" ry="84" fill="url(#object-stage-pool)" />
      <circle style={GLOW} cx="400" cy="244" r="240" fill="url(#object-stage-glow)" />
      <ellipse cx="190" cy="646" rx="150" ry="30" fill="url(#object-stage-shade-shadow)" />
      <path style={{ fill: "none", stroke: tint(METAL, 38), strokeWidth: 10, strokeLinecap: "round" }} d={ARM} />
      <path style={{ fill: "none", stroke: tint(METAL, 92), strokeWidth: 2, opacity: 0.8 }} transform="translate(2.5 0)" d={ARM} />
      <path fill="url(#object-stage-stone)" d="M122 604v36c0 17 40 30 90 30s90-13 90-30v-36z" />
      <ellipse cx="212" cy="604" rx="90" ry="28" fill="url(#object-stage-top)" />
      <ellipse style={{ fill: tint(METAL, 30) }} cx="212" cy="600" rx="22" ry="7" />
      <rect fill="url(#object-stage-metal)" x="150" y="630" width="30" height="24" rx="6" />
      <ellipse style={{ fill: tint(METAL, 66) }} cx="165" cy="642" rx="9" ry="12" />
      <g data-still-shade="dome">
        <path style={GLOW} fill="url(#object-stage-beam)" d="M278 236h244l72 396H206z" />
        <path fill="url(#object-stage-metal)" d="M276 234c4-60 56-92 124-92s120 32 124 92z" />
        <rect fill="url(#object-stage-metal)" x="384" y="130" width="32" height="22" rx="5" />
        <ellipse style={LIT} cx="400" cy="234" rx="124" ry="17" />
        <ellipse style={{ fill: "none", stroke: tint(METAL, 80), strokeWidth: 2 }} cx="400" cy="234" rx="124" ry="17" />
        <circle style={LIT} cx="400" cy="248" r="22" />
      </g>
      <g data-still-shade="cone">
        <path style={GLOW} fill="url(#object-stage-beam)" d="M326 274h148l60 358H266z" />
        <path fill="url(#object-stage-metal)" d="M384 148h32l60 126H324z" />
        <ellipse style={LIT} cx="400" cy="274" rx="76" ry="11" />
        <circle style={LIT} cx="400" cy="284" r="17" />
      </g>
      <g data-still-shade="globe">
        <circle style={LIT} cx="400" cy="226" r="74" />
        <circle cx="400" cy="226" r="74" fill="url(#object-stage-glow)" />
        <rect fill="url(#object-stage-metal)" x="382" y="138" width="36" height="20" rx="5" />
      </g>
      <circle style={GLOW} cx="400" cy="246" r="96" fill="url(#object-stage-glow)" />
    </svg>
  );
}

export function Page({ guide }: { guide?: ReactNode }) {
  return (
    <div>
      <header className="bar">
        <a className="brand" href="#top" data-brand="">
          Holm &amp; Ash
        </a>
        <nav aria-label="Workshop">
          <a className="link" data-part="link" href="#top" aria-current="page">
            Vesper
          </a>
          <a className="link" data-part="link" href="#bench">
            Bench
          </a>
          <a className="link" data-part="link" href="#order">
            Order
          </a>
        </nav>
        <button type="button" className="button" data-part="button" data-open="bag">
          Bag <span data-count="">0</span>
        </button>
      </header>

      <main id="top">
        <div className="story" data-story="">
          <div className="view">
            <div className="stage" data-scene="" data-level="70" data-shade="dome" data-finish="brushed" data-turn="0">
              <div className="still" data-still="" aria-hidden="true">
                <Still />
              </div>
            </div>
          </div>

          <section className="step step-first" aria-labelledby="lamp-name">
            <h1 className="name" id="lamp-name" data-fit="">
              Vesper
            </h1>
            <div className="say">
              <p>A table lamp, made to your order in brass, travertine, and opal glass.</p>
              <form className="config" aria-label="Make it yours">
                <div className="row">
                  <label className="dimmer">
                    <span>Light</span>
                    <input className="dim" data-part="slider" data-dimmer="" type="range" min="0" max="100" step="1" defaultValue="70" />
                    <output data-shown="">70%</output>
                  </label>
                  <div className="group segments levels" role="group" aria-label="Light presets">
                    {LEVELS.map(([level, words]) => (
                      <button type="button" className="segment" data-part="button" data-level-set={level} aria-pressed={level === "70"} key={level}>
                        {words}
                      </button>
                    ))}
                  </div>
                  <div className="group turns" role="group" aria-label="Turn the lamp">
                    <button type="button" className="round" data-part="button" data-turn-by="-0.6" aria-label="Turn it to the left" />
                    <button type="button" className="round" data-part="button" data-turn-by="0.6" aria-label="Turn it to the right" />
                  </div>
                </div>
                <div className="row">
                  <div className="group swatches" role="group" aria-label="Finish">
                    {FINISHES.map(([finish, words, more]) => (
                      <button type="button" className="swatch" data-part="button" data-finish={finish} data-price={more} data-words={words} aria-pressed={finish === "brushed"} key={finish}>
                        <span className="sr">{words}</span>
                      </button>
                    ))}
                  </div>
                  <div className="group segments" role="group" aria-label="Shade">
                    {SHADES.map(([shade, words, price]) => (
                      <button type="button" className="segment" data-part="button" data-shade={shade} data-price={price} data-words={words} aria-pressed={shade === "dome"} key={shade}>
                        {words}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="row">
                  <p className="price" aria-live="polite" aria-atomic="true">
                    <span data-total="">€380</span>
                    <small data-chosen="">Brushed, dome shade</small>
                  </p>
                  <button type="button" className="button button-main" data-part="button" data-add="">
                    Put it in the bag
                  </button>
                </div>
              </form>
            </div>
            <p className="ember">Only the filament is left. Turn it up.</p>
          </section>

          <section className="step" aria-labelledby="t-dial">
            <div className="say">
              <h2 id="t-dial">One dial does the light.</h2>
              <p>Knurled brass under your thumb, a quarter turn from a glow to full. It stays where you left it.</p>
            </div>
          </section>
          <section className="step" aria-labelledby="t-under">
            <div className="say">
              <h2 id="t-under">Look up into it.</h2>
              <p>The inside is white, so the metal stays quiet and the table stays bright.</p>
            </div>
          </section>
          <section className="step" id="bench" aria-labelledby="t-apart">
            <div className="say">
              <h2 id="t-apart">Six parts, no glue.</h2>
              <p>Shade, lamp, holder, stem, dial, and foot come off with the key in the box, and can be had again.</p>
            </div>
          </section>
          <section className="step" id="order" aria-labelledby="t-whole">
            <div className="say">
              <h2 id="t-whole">Made one at a time.</h2>
              <p>Three weeks from your order to your table.</p>
              <a className="button button-main" data-part="button" href="#top">
                Order yours
              </a>
            </div>
          </section>
        </div>

        {guide}
      </main>

      <footer className="foot">
        <p>Holm &amp; Ash, two people and one kiln.</p>
        <p>Open the door on Fridays. Ring twice.</p>
      </footer>

      <dialog className="dialog" data-part="dialog" data-name="bag" aria-labelledby="bag-title">
        <h2 id="bag-title">Your bag</h2>
        <ul data-bag="" />
        <p data-none="">
          Nothing in it yet.
        </p>
        <div className="actions">
          <button type="button" className="button" data-part="button" data-close="">
            Keep looking
          </button>
          <button type="button" className="button button-main" data-part="button" data-close="">
            Go to payment
          </button>
        </div>
      </dialog>
      <App />
    </div>
  );
}
