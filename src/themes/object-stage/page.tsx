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
.drawn { position: absolute; inset: 8% 6% 4% auto; width: 52%; height: 88%; }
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
      <header className="bar" data-part="navigation">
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
                    <input className="dim" data-part="input" data-dimmer="" type="range" min="0" max="100" step="1" defaultValue="70" />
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
                  <div className="group" role="group" aria-label="Finish">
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
                  <p className="price" aria-live="polite">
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
          <section className="step" aria-labelledby="t-apart">
            <div className="say">
              <h2 id="t-apart">Six parts, no glue.</h2>
              <p>Shade, lamp, holder, stem, dial, and foot come off with the key in the box, and can be had again.</p>
            </div>
          </section>
          <section className="step" aria-labelledby="t-whole">
            <div className="say">
              <h2 id="t-whole">Made one at a time.</h2>
              <p>Three weeks from your order to your table.</p>
              <a className="button button-main" data-part="button" href="#order">
                Order yours
              </a>
            </div>
          </section>
        </div>

        <section className="band" id="bench" aria-labelledby="t-shades">
          <header className="head" data-rise="">
            <h2 id="t-shades">Three shades, one foot</h2>
            <p>Change the shade any evening. They share the same holder.</p>
          </header>
          <div className="cards">
            <article className="card" data-part="card" data-rise="">
              <h3>Dome</h3>
              <p>Spun from one disc of brass. Throws the light down, onto the page you are reading.</p>
              <a className="link" data-part="link" href="#top" data-show="dome">
                Light the dome
              </a>
            </article>
            <article className="card" data-part="card" data-rise="">
              <h3>Globe</h3>
              <p>Mouth-blown opal. The whole room gets an even, soft share.</p>
              <a className="link" data-part="link" href="#top" data-show="globe">
                Light the globe
              </a>
            </article>
            <article className="card" data-part="card" data-rise="">
              <h3>Cone</h3>
              <p>Deep and narrow, in the same brass: a tight pool for the work in your hands.</p>
              <a className="link" data-part="link" href="#top" data-show="cone">
                Light the cone
              </a>
            </article>
          </div>

          <div className="pair">
            <div className="tabs" data-part="tabs" data-rise="">
              <div role="tablist" aria-label="About the lamp">
                <button type="button" role="tab" id="tab-make" aria-selected="true" aria-controls="panel-make">
                  Measures
                </button>
                <button type="button" role="tab" id="tab-care" aria-selected="false" aria-controls="panel-care" tabIndex={-1}>
                  Care
                </button>
                <button type="button" role="tab" id="tab-send" aria-selected="false" aria-controls="panel-send" tabIndex={-1}>
                  Sending
                </button>
              </div>
              <div role="tabpanel" id="panel-make" aria-labelledby="tab-make">
                <dl className="measures">
                  <div>
                    <dt>Height</dt>
                    <dd>46 cm</dd>
                  </div>
                  <div>
                    <dt>Foot</dt>
                    <dd>19 cm across</dd>
                  </div>
                  <div>
                    <dt>Weight</dt>
                    <dd>3.8 kg</dd>
                  </div>
                </dl>
              </div>
              <div role="tabpanel" id="panel-care" aria-labelledby="tab-care" hidden>
                <p>Wipe the brass with a dry cloth. It darkens where you touch it, and that is meant to happen.</p>
              </div>
              <div role="tabpanel" id="panel-send" aria-labelledby="tab-send" hidden>
                <p>Packed in wool felt and card. Sent within Europe at no charge.</p>
              </div>
            </div>

            <div className="work" data-rise="">
              <h3>On the bench this week</h3>
              <ul className="list" data-part="list">
                <li data-status="positive">
                  <span>No. 212, spun and polished</span>
                  <span className="status">Done</span>
                </li>
                <li data-status="caution">
                  <span>No. 213, enamel in the kiln</span>
                  <span className="status">Firing</span>
                </li>
                <li data-status="danger">
                  <span>No. 214, cord not yet here</span>
                  <span className="status">Held</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="band" id="order" aria-labelledby="t-order">
          <header className="head" data-rise="">
            <h2 id="t-order">Your order ticket</h2>
            <p>It goes on the nail above the bench and stays with your lamp until it leaves.</p>
          </header>
          <form className="ticket" data-rise="" noValidate>
            <label className="field">
              <span>Name under the foot</span>
              <input className="input" data-part="input" type="text" name="engraving" defaultValue="For Noor" autoComplete="off" />
            </label>
            <label className="field">
              <span>Email for the news from the bench</span>
              <input className="input" data-part="input" data-email="" type="email" name="email" defaultValue="noor" aria-invalid="true" aria-describedby="email-error" autoComplete="off" />
              <span className="error" id="email-error">
                Write an address such as name@example.com.
              </span>
            </label>
            <label className="field">
              <span>Ticket number</span>
              <input className="input" data-part="input" type="text" name="ticket" defaultValue="215" disabled />
            </label>
            <label className="field">
              <span>Cord length</span>
              <select className="select" data-part="select" name="cord" defaultValue="2">
                <option value="1">1.2 m</option>
                <option value="2">2 m</option>
                <option value="3">3.5 m</option>
              </select>
            </label>
            <label className="check">
              <input className="checkbox" data-part="checkbox" type="checkbox" name="sample" defaultChecked />
              <span>Send a small piece of the finish first</span>
            </label>
            <label className="check">
              <input className="switch" data-part="switch" type="checkbox" role="switch" name="news" defaultChecked />
              <span>Tell me when it is on the bench</span>
            </label>
            <div className="actions">
              <button type="button" className="button button-main" data-part="button" data-send="">
                Pin the ticket
              </button>
              <button type="button" className="button" data-part="button" disabled>
                Print it
              </button>
            </div>
          </form>

          <div className="messages" data-rise="">
            <p className="message" data-part="message" data-status="positive" role="status" data-said="Pinned. We write to you when it is on the bench.">
              Your sample of brushed brass left on Tuesday.
            </p>
            <p className="message" data-part="message" data-status="caution">
              Globe shades take one more week while the glassworks is closed.
            </p>
            <p className="message" data-part="message" data-status="danger">
              The card for ticket 209 was declined.
            </p>
          </div>

          <div className="empty" data-part="empty" data-rise="">
            <h3>No lamps saved yet</h3>
            <p>Save one you like and it waits here, with its finish and its shade.</p>
            <a className="button" data-part="button" href="#top">
              Make one up
            </a>
          </div>
        </section>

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
