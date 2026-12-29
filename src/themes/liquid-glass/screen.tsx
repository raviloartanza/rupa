// Rill's library: an application screen of a table and a form, made of the look's own components.
// Nothing links to it; its picture is taken for the prompt, and its outline carried.
import { STILLS } from "./page";

const SONGS = [
  ["Night Ferry", "Vela Marin", "41", "3:41"],
  ["Glasshouse Rain", "Ines Maro", "27", "5:12"],
  ["Copper Morning", "Ines Maro", "19", "2:58"],
  ["Paper Lanterns", "The Slow Arcade", "8", "4:05"],
  ["Low Tide", "Vela Marin", "5", "4:47"],
] as const;

const FIND = "M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4 4a1.6 1.6 0 0 1-2.3 2.3l-4-4A7.5 7.5 0 1 1 10.5 3zm0 3.2a4.3 4.3 0 1 0 0 8.6 4.3 4.3 0 0 0 0-8.6z";
const CLOSE = "M5.1 5.1a1.7 1.7 0 0 1 2.4 0L12 9.6l4.5-4.5a1.7 1.7 0 0 1 2.4 2.4L14.4 12l4.5 4.5a1.7 1.7 0 0 1-2.4 2.4L12 14.4l-4.5 4.5a1.7 1.7 0 0 1-2.4-2.4L9.6 12 5.1 7.5a1.7 1.7 0 0 1 0-2.4z";

export function Screen() {
  return (
    <div className="page">
      <div className="sea" data-scene="" data-playing="false" data-tempo="60">
        <picture className="still" data-still="">
          <source media="(max-aspect-ratio: 4/5) and (min-aspect-ratio: 3/5)" srcSet={STILLS.mid} />
          <source media="(max-aspect-ratio: 4/5)" srcSet={STILLS.tall} />
          <img src={STILLS.wide} alt="" decoding="async" />
        </picture>
      </div>
      <header className="bar">
        <a className="brand" href="#library" data-brand="" data-glass="">
          Rill
        </a>
        <nav className="places" data-glass="" data-marks="" aria-label="Places">
          <i className="mark" aria-hidden="true" />
          <a className="place" href="#library">
            Listening
          </a>
          <a className="place" href="#library" aria-current="page">
            Library
          </a>
        </nav>
      </header>
      <main className="screen" id="library">
        <h1>Library</h1>
        <div className="filters" data-basin="soft">
          <label className="search" data-glass="">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={FIND} />
            </svg>
            <input className="input" type="search" aria-label="Find a song" placeholder="Find a song" autoComplete="off" />
            <button type="button" className="step" data-clear="" aria-label="Empty the search">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={CLOSE} />
              </svg>
            </button>
          </label>
          <div className="segments" data-glass="" data-marks="" role="group" aria-label="Which songs">
            <i className="mark" aria-hidden="true" />
            {["All", "Loved", "New"].map((words) => (
              <button type="button" className="segment" aria-pressed={words === "All"} key={words}>
                {words}
              </button>
            ))}
          </div>
        </div>
        <div className="split">
          <div className="table-wrap sheet" role="region" aria-label="Songs" tabIndex={0}>
            <table className="table">
              <thead>
                <tr>
                  {["Song", "Sung by", "Played", "Length"].map((words, at) => (
                    <th scope="col" aria-sort={at === 2 ? "descending" : undefined} key={words}>
                      <button type="button" className="sort">
                        {words}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SONGS.map(([title, by, played, length]) => (
                  <tr data-choose="" key={title}>
                    <td>
                      <a className="link" href="#library">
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
          <div className="basin" data-basin="">
            <form className="panel" data-glass="" aria-label="Add a record">
              <h2>Add a record</h2>
              <label className="field">
                <span>Call it</span>
                <input className="input" type="text" defaultValue="Harbour Songs" autoComplete="off" />
              </label>
              <label className="field">
                <span>Where it plays</span>
                <select className="select" defaultValue="Kitchen speaker">
                  <option>This telephone</option>
                  <option>Kitchen speaker</option>
                  <option>The car</option>
                </select>
              </label>
              <label className="switch">
                <span>Let songs overlap</span>
                <input type="checkbox" role="switch" defaultChecked />
                <span className="switch-track" aria-hidden="true">
                  <span className="switch-drop" />
                </span>
              </label>
              <div className="actions">
                <button type="button" className="button" data-kind="primary" data-glass="">
                  Add the record
                </button>
                <button type="reset" className="button">
                  Clear the form
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
