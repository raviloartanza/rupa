// Rill's story below the drop, which no prompt carries: the songs to come as drops on a string, the
// song from inside with one line of its words after another, and the library. story-moves.ts moves it.
import { clock, Cover, SONGS } from "./songs";

/** The words of the song that plays first, Rill's own. */
const LINES = [
  "The tide went out and left the light behind",
  "Salt on the window, your coat on the chair",
  "We counted boats until we lost the count",
  "Nothing was hurried, the kettle was slow",
  "I kept the morning folded in my hand",
  "Come back at low water, I will be there",
];

const SHELF = [
  { name: "Low Water", by: "Vela Marin", art: 0 },
  { name: "Summer Annex", by: "The Slow Arcade", art: 2 },
  { name: "Harbour Lamps", by: "Orrin Vale", art: 1 },
  { name: "Fair Weather", by: "Ines Harbor", art: 3 },
  { name: "Early Shift", by: "Tamsin Reed", art: 4 },
  { name: "Far Shore", by: "The Slow Arcade", art: 2 },
];

export function Story() {
  const now = SONGS[0];
  return (
    <>
      <section className="screen" id="queue" aria-labelledby="queue-title" data-basin="soft">
        <header className="head">
          <h2 id="queue-title">Tonight, in this order</h2>
          <p className="lead">Press a drop to play it. Take it by its cover to move it along, or throw it aside.</p>
        </header>
        <ul className="string" data-string="">
          {SONGS.map((song, i) => (
            // The song that plays is not among those to come.
            <li className="bead-song" data-glass="string" data-song={i} hidden={i === 0} key={song.title}>
              <button type="button" className="handle" data-take={i} aria-label={`Play ${song.title}. Arrows move it, Delete throws it.`}>
                <Cover song={i} />
              </button>
              <span className="track-words" data-veil="words">
                <b>{song.title}</b>
                <small>{song.by}</small>
              </span>
            </li>
          ))}
        </ul>
        <p className="actions">
          <button type="button" className="button" data-mend="" data-glass="" hidden>
            <span data-veil="words">Bring it back</span>
          </button>
        </p>
        <p className="sr" role="status" data-said="" />
      </section>

      <section className="inside" aria-label="The words of the song" data-basin="soft">
        <div className="inside-stage">
          <ol className="verse">
            {LINES.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
        </div>
      </section>

      <section className="screen library" id="library" aria-labelledby="library-title">
        <h2 id="library-title">Your library</h2>
        <label className="search floating">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4 4a1.6 1.6 0 0 1-2.3 2.3l-4-4A7.5 7.5 0 1 1 10.5 3zm0 3.2a4.3 4.3 0 1 0 0 8.6 4.3 4.3 0 0 0 0-8.6z" />
          </svg>
          <input className="input" type="search" placeholder="Find a record" aria-label="Find a record" autoComplete="off" data-shelf-find="" />
        </label>
        <ul className="cards shelf" data-shelf="">
          {SHELF.map((record) => (
            <li className="card sheet" key={record.name}>
              <span className="card-art" aria-hidden="true">
                <Cover song={record.art} />
              </span>
              <h3>{record.name}</h3>
              <p>{record.by}</p>
            </li>
          ))}
        </ul>
        <div className="empty sheet" data-none="" hidden>
          <i aria-hidden="true" />
          <p>No record by that name. Try a part of it.</p>
          <button type="button" className="button" data-shelf-all="">
            <span>Show them all</span>
          </button>
        </div>
        <div className="now floating">
          <span className="track-words">
            <b data-now-title="">{now.title}</b>
            <small data-now-by="">
              {now.by}, {clock(now.seconds)}
            </small>
          </span>
          <button type="button" className="step" data-play="" aria-pressed="true" aria-label="Pause">
            <i className="orb-mark" aria-hidden="true" />
          </button>
        </div>
      </section>
    </>
  );
}
