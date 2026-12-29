// Liquid Glass's page: Rill, a player of music that is one drop of glass. Every word, song, and
// cover is here, in songs.tsx, and in app.tsx, what it does, and nowhere else, so none of them
// reaches a prompt.
import { App } from "./app";
import { clock, Cover, SONGS } from "./songs";
import { Story } from "./story";

// The liquid itself at rest, photographed with no glass over it: what stands where no shader can.
// Take them again after a change of the liquid or the default colours (npm run stills), and name
// each by the first 8 hex digits of its SHA-256.
export const STILLS = {
  wide: "/previews/liquid-glass-still-wide.be8e80db.avif",
  mid: "/previews/liquid-glass-still-mid.bf111058.avif",
  tall: "/previews/liquid-glass-still-tall.18a8ece5.avif",
};

const ICON = {
  prev: <path d="M7 5.5v13M19 6.2v11.6c0 .9-1 1.4-1.7.9l-7.9-5.8a1.1 1.1 0 0 1 0-1.8l7.9-5.8c.7-.5 1.7 0 1.7.9z" />,
  next: <path d="M17 5.5v13M5 6.2v11.6c0 .9 1 1.4 1.7.9l7.9-5.8a1.1 1.1 0 0 0 0-1.8L6.7 5.3C6 4.8 5 5.3 5 6.2z" />,
};

/** The liquid every pane of glass is seen over, with its still under it: behind the story here,
    and behind the guide on the docs page. */
export function Sea() {
  return (
    <div className="sea" data-scene="" data-playing="true" data-tempo={SONGS[0].tempo} data-form={SONGS[0].form} data-tones={SONGS[0].tones}>
      <picture className="still" data-still="">
        <source media="(max-aspect-ratio: 4/5) and (min-aspect-ratio: 3/5)" srcSet={STILLS.mid} />
        <source media="(max-aspect-ratio: 4/5)" srcSet={STILLS.tall} />
        <img src={STILLS.wide} alt="" fetchPriority="high" decoding="async" />
      </picture>
    </div>
  );
}

export function Page() {
  const now = SONGS[0];
  return (
    <div className="page">
      <header className="bar">
        <a className="brand" href="#top" data-brand="" data-glass="">
          Rill
        </a>
        <nav className="places" data-glass="" data-marks="" aria-label="Places">
          <i className="mark" aria-hidden="true" />
          <a className="place" href="#top" aria-current="page">
            Listening
          </a>
          <a className="place" href="#queue">
            Queue
          </a>
          <a className="place" href="#library">
            Library
          </a>
        </nav>
      </header>

      {/* The story's screens are the sections of the scene's holder's parent: the measuring page stands at each. */}
      <main id="top" data-story="">
        <Sea />

        <section className="hero" data-basin="soft" aria-labelledby="now-title">
          <div className="drop" data-drop="" data-open="0" data-state="closed" data-gathering="" data-glass-focus="">
            <div className="drop-tail" data-tail="" data-glass="drop" aria-hidden="true" />
            <div className="drop-side drop-play" data-glass="drop" data-morph="box" data-later="">
              <button type="button" className="orb" data-play="" data-first="" aria-pressed="true" aria-label="Pause">
                <i className="orb-mark" data-veil="" aria-hidden="true" />
              </button>
            </div>
            <div className="drop-body" data-glass="drop" data-glass-beat="" data-morph="box">
              <div className="cover" data-morph="box" data-beside="">
                <Cover song={0} />
              </div>
              <div className="titles" data-morph="place" data-beside="">
                <h1 className="drop-title" id="now-title" data-morph="type" data-veil="words">
                  {now.title}
                </h1>
                <p className="drop-subtitle" data-morph="type" data-veil="words">
                  {now.by} <span aria-hidden="true">·</span> {now.record}
                </p>
              </div>
              <div className="vein" data-rest="" data-veil="" aria-hidden="true">
                <i />
              </div>
              <p className="hint" data-rest="" data-veil="words">Touch the drop to open it. <span>Pull it and let go.</span></p>
              <div className="transport" data-later="" data-veil="">
                <button type="button" className="step" data-step="-1" aria-label="The song before">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {ICON.prev}
                  </svg>
                </button>
                <span className="time" data-at="">
                  1:12
                </span>
                <input type="range" min="0" max={now.seconds} step="1" defaultValue="72" aria-label="Place in the song" data-seek="" />
                <span className="time" data-length="">
                  {clock(now.seconds)}
                </span>
                <button type="button" className="step" data-step="1" aria-label="The next song">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {ICON.next}
                  </svg>
                </button>
              </div>
              <button type="button" className="drop-open" data-rest="" data-drop-open="" aria-expanded="false" aria-label="Open the player. Arrow keys push the drop." />
            </div>
            <div className="drop-side drop-queue" data-glass="drop" data-morph="box" data-later="">
              <div className="queue">
                <h2 data-veil="words">Up next</h2>
                <ol data-queue="" data-veil="">
                  {SONGS.slice(1, 4).map((song, i) => (
                    <li key={song.title}>
                      <button type="button" className="row" data-take={i + 1}>
                        <span className="row-art">
                          <Cover song={i + 1} />
                        </span>
                        <span className="row-words">
                          <b>{song.title}</b>
                          <small>{song.by}</small>
                        </span>
                        <span className="time">{clock(song.seconds)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        <Story />

      </main>
      {/* The invented songs' pictures, for the script to show a song with: not a part of the outline. */}
      <div hidden data-covers="" data-still="">
        {SONGS.map((song, i) => (
          <Cover song={i} key={song.title} />
        ))}
      </div>
      <App />
    </div>
  );
}
