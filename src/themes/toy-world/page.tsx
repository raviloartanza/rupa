// Toy World's page: a small planet to learn by going around. Every word of it is here and in
// app.tsx, and nowhere else, so none of them reaches a prompt.
import { Activity, App, Visit } from "./app";

/** The places, in the order the keyboard reaches them. */
const PLACES = [
  ["harbour", "Harbour", "Load the boat evenly, or she lists."],
  ["observatory", "Observatory", "Join the stars in their order."],
  ["garden", "Garden", "Mix two paints and grow a flower."],
  ["workshop", "Workshop", "Set the gears so the last one turns."],
] as const;

const STORY = [
  ["harbour", "Down at the harbour", "Boats come in and crates go out. Get the weight even and the little one sits level."],
  ["hill", "Night comes to the hill", "Windows light up, and the dome opens when the light goes. Join the stars and name what you drew."],
  ["all", "Your world, your flags", "Every place you finish flies a flag you can see from across the planet. Grown-ups build them in a studio, with the same planet on the desk."],
] as const;

/** The four activities' own pieces. Here, not in the recipes: they are this application's. */
// The scene at rest, photographed: what stands before it is drawn, and where none can be. Take
// them again after a change of the world, the camera, or the default colours, and name each by
// the first 8 hex digits of its SHA-256.
const STILLS = {
  wide: "/previews/toy-world-still-wide.a04ffa57.avif",
  mid: "/previews/toy-world-still-mid.7cdb7839.avif",
  tall: "/previews/toy-world-still-tall.ed30810d.avif",
};

const PLAYED = `
.activity { display: flex; flex-direction: column; gap: var(--space-md); align-self: stretch; }
.choices { display: flex; flex-wrap: wrap; gap: var(--space-sm); }
.answer { min-height: 3em; }
.place:not([data-finished]) [data-plant] { display: none; }
.place[data-finished] .answer { font-weight: var(--weight-strong); }
.place[data-finished] [data-plant] { animation: cheer var(--duration-scene) var(--ease-spring) both; }
@keyframes cheer { from { scale: 0.7; rotate: -6deg; } 60% { rotate: 3deg; } }
/* The harbour: a boat in section, its two halves, and what is loaded in each. */
.scales { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-md); align-items: end; height: 5.5rem; padding: 0 var(--space-lg); rotate: calc(var(--lean) * 2deg); margin-bottom: var(--space-sm); transition: rotate var(--duration-move) var(--ease-spring); border-bottom: 14px solid var(--toy-world-roof); border-radius: 0 0 var(--radius-large) var(--radius-large); box-shadow: 0 var(--border-width) 0 var(--ink); }
.scales span { display: flex; flex-direction: column-reverse; align-items: center; }
.scales i { display: grid; place-items: center; width: calc(1.25rem + var(--weight) * 0.5rem); height: calc(0.75rem + var(--weight) * 0.4rem); border: var(--line); border-radius: 6px; background: var(--toy-world-gold); color: var(--toy-world-outline); font: var(--weight-strong) var(--text-small) / 1 var(--font-body); font-style: normal; animation: cheer var(--duration-move) var(--ease-spring) both; }
/* The observatory: a patch of evening sky. */
.starfield { position: relative; height: 11rem; border: var(--line); border-radius: var(--radius-control); background: var(--toy-world-night); box-shadow: var(--shadow-sunken); }
.starfield svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.starfield polyline { fill: none; stroke: var(--toy-world-lamp); stroke-width: 3; stroke-linejoin: round; }
.star { position: absolute; translate: -50% -50%; width: 44px; height: 44px; padding: 0; border: 0; background: var(--toy-world-snow); clip-path: polygon(50% 0, 63% 33%, 98% 36%, 71% 58%, 80% 93%, 50% 73%, 20% 93%, 29% 58%, 2% 36%, 37% 33%); color: var(--toy-world-outline); font: var(--weight-strong) var(--text-small) / 1 var(--font-body); cursor: pointer; transition: scale var(--spring), background-color var(--quick); animation: shy var(--duration-quick) var(--ease-out); }
.star:hover { scale: 1.15; }
.star[aria-pressed="true"] { background: var(--toy-world-lamp); scale: 1.1; animation: none; }
.star:focus-visible { clip-path: none; border-radius: 50%; }
@keyframes shy { 30% { rotate: -16deg; } 70% { rotate: 12deg; } }
/* The garden: paint pots. */
.pot { display: flex; flex: 1; flex-direction: column; align-items: center; gap: var(--space-xs); min-height: var(--control-height); padding: var(--space-sm); border: var(--line); border-radius: var(--radius-control); background: var(--color-surface); color: var(--color-ink); box-shadow: var(--shadow-control); font: var(--weight-strong) var(--text-small) var(--font-body); cursor: pointer; transition: translate var(--spring), box-shadow var(--spring); }
.pot span { width: 2rem; height: 2rem; border: var(--line); border-radius: 6px 6px 50% 50%; background: var(--toy-world-petal); }
.pot[data-paint="G"] span { background: var(--toy-world-gold); }
.pot[data-paint="S"] span { background: var(--toy-world-slate); }
.pot:hover:not(:disabled) { translate: 0 -2px; }
.pot:active:not(:disabled), .pot[aria-pressed="true"] { translate: 0 3px; box-shadow: var(--shadow-pressed); }
.pot:disabled { cursor: default; }
/* The workshop: three pegs. */
.pegs { justify-content: space-between; flex-wrap: nowrap; }
.peg { width: 4.5rem; height: 4.5rem; padding: 0; border: var(--line); border-radius: 50%; background: var(--color-sunken); box-shadow: var(--shadow-control); cursor: pointer; transition: translate var(--spring), box-shadow var(--spring); }
.peg:active { translate: 0 3px; box-shadow: var(--shadow-pressed); }
.peg svg { width: 100%; height: 100%; fill: var(--toy-world-gold); stroke: var(--toy-world-outline); stroke-width: 1.6; transition: scale var(--spring), rotate var(--spring), opacity var(--quick); }
.peg[data-gear="0"] svg { opacity: 0; scale: 0.3; }
.peg[data-gear="s"] svg { scale: 0.62; rotate: 40deg; }
.peg[data-gear="b"] svg { rotate: 80deg; }
.peg[data-gear="0"] { background: radial-gradient(circle, var(--toy-world-outline) 6px, var(--color-sunken) 7px); }
/* The stills are of the day; a world that lives at night shows them dimmed. */
@container style(--scheme: dark) { .still img { filter: brightness(0.55) saturate(0.75); } }
/* A phone on its side: the planet stands further right, clear of the words. */
@media (max-height: 30rem) and (min-aspect-ratio: 3/2) { .still img { translate: 15% 0; } }
`;

export function Page() {
  return (
    <div className="page">
      <header className="bar" data-part="navigation">
        <a className="brand" href="#top">
          <svg className="spinner" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M3 13c0-4 6-6 13-6s13 2 13 6c0 3-9 10-13 16C12 23 3 16 3 13Z" />
            <path d="M16 2v6M5 14c3 3 19 3 22 0" />
          </svg>
          <span data-brand="">Whirligig</span>
        </a>
        <div className="bar-end">
          <div className="track" data-part="progress" role="progressbar" aria-label="Flags planted" aria-valuemin={0} aria-valuemax={4} aria-valuenow={0}>
            <span className="train" aria-hidden="true">
              <svg viewBox="0 0 48 28">
                <path d="M3 8h14v12H3zM19 4h9v16h-9zM28 11h12a5 5 0 0 1 5 5v4H28z" />
                <path d="M34 11V5h5v6" />
                <circle cx="9" cy="22" r="4" />
                <circle cx="23" cy="22" r="4" />
                <circle cx="37" cy="22" r="4" />
              </svg>
            </span>
            <output data-count="">0/4</output>
          </div>
          <label className="night">
            <span className="sr">Night</span>
            <input className="switch" data-part="switch" type="checkbox" role="switch" data-night="" />
          </label>
        </div>
      </header>

      <main id="top">
        <div className="story" data-story="">
          <div className="view">
            <div className="stage" data-scene="" data-world="" data-turn="0" data-hour="0">
              <picture className="still" data-still="">
                <source media="(max-aspect-ratio: 4/5) and (min-aspect-ratio: 3/5)" srcSet={STILLS.mid} />
                <source media="(max-aspect-ratio: 4/5)" srcSet={STILLS.tall} />
                <img src={STILLS.wide} alt="" fetchPriority="high" decoding="async" />
              </picture>
            </div>
          </div>

          <section className="step step-first" aria-labelledby="headline">
            <div className="say" data-clear="">
              <h1 id="headline">A small world to learn in.</h1>
              <p className="lead">Give it a spin, pick a place, and do one small thing there. Finish it and your flag stays.</p>
              <div className="actions">
                <button type="button" className="button button-main" data-part="button" data-next="">
                  Go to the harbour
                </button>
                <div className="turns" role="group" aria-label="Turn the planet">
                  <button type="button" className="button button-round" data-part="button" data-turn-by="-0.7" data-clear="" aria-label="Turn it to the left">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M14 6 8 12l6 6" />
                    </svg>
                  </button>
                  <button type="button" className="button button-round" data-part="button" data-turn-by="0.7" data-clear="" aria-label="Turn it to the right">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m10 6 6 6-6 6" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <nav className="signs" aria-label="Places on the planet">
              {PLACES.map(([id, name]) => (
                <button type="button" className="sign" data-part="button" data-pin={id} data-open-place={id} key={id}>
                  <svg className="pennant" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 15V1h11l-3 4 3 4H5" />
                  </svg>
                  {name}
                </button>
              ))}
            </nav>

            {PLACES.map(([id, name, task]) => (
              <div className="card place" data-part="card" role="dialog" aria-labelledby={`place-${id}`} data-place={id} hidden key={id}>
                <button type="button" className="button button-round place-close" data-part="button" data-close="" aria-label="Back to the planet">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 6 12 12M18 6 6 18" />
                  </svg>
                </button>
                <h2 id={`place-${id}`} tabIndex={-1}>
                  {name}
                </h2>
                <p>{task}</p>
                <div className="activity" data-activity={id}>
                  <Activity place={id} />
                </div>
                <button type="button" className="button button-main" data-part="button" data-plant={id}>
                  Plant your flag
                </button>
              </div>
            ))}
          </section>

          {STORY.map(([id, title, text]) => (
            <section className="step" aria-labelledby={`story-${id}`} key={id}>
              <div className="say" data-clear="">
                <h2 id={`story-${id}`}>{title}</h2>
                <p className="lead">{text}</p>
                {id === "all" && (
                  <div className="actions">
                    <a className="button button-main" data-part="button" data-to-page="dashboard" href="/themes/toy-world/dashboard" target="_top">
                      Step into the studio
                    </a>
                  </div>
                )}
              </div>
            </section>
          ))}
        </div>

      </main>

      <style>{PLAYED}</style>
      <footer className="foot">
        <p>Whirligig. A planet that fits in your pocket.</p>
      </footer>
      <App />
      <Visit />
    </div>
  );
}
