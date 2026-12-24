// The fixture's page: a hero that does one task, a few screens of the almanac, and its guide.
// All its words are here and in specimens.tsx, so none of them reaches a prompt.
import type { ReactNode } from "react";

export function Page({ guide }: { guide?: ReactNode }) {
  return (
    <div className="page">
      <header className="nav" data-part="navigation">
        <a className="brand" href="#top" data-brand="">
          Tidewright
        </a>
        <nav aria-label="Almanac">
          <a className="link" data-part="link" href="#top" aria-current="page">
            Forecast
          </a>
          <a className="link" data-part="link" href="#harbours">
            Harbours
          </a>
          <a className="link" data-part="link" href="#tables">
            Tables
          </a>
        </nav>
        <button type="button" className="button button-quiet" data-part="button">
          Sign in
        </button>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-words">
            <p className="eyebrow">Skerrow Point, west jetty</p>
            <h1>Plan the morning around the water.</h1>
            <p className="lead">Choose the tide you sail on, and the almanac answers with the hour.</p>
            <div className="choice" role="group" aria-label="Tide">
              <button type="button" className="button" data-part="button" data-choose="low" data-tour="neap" aria-pressed="true">
                Neap tide
              </button>
              <button type="button" className="button" data-part="button" data-choose="high" data-tour="spring" aria-pressed="false">
                Spring tide
              </button>
            </div>
            <p className="figure" aria-live="polite">
              <span data-when="low">06:42</span>
              <span data-when="high" hidden>
                04:08
              </span>
              <small>first high water</small>
            </p>
          </div>
          <div className="stage" data-scene="" data-level="low" aria-hidden="true">
            <svg className="still" viewBox="0 0 400 400" data-still="">
              <circle className="still-halo" cx="200" cy="200" r="168" />
              <circle className="still-body" cx="200" cy="200" r="104" />
            </svg>
          </div>
        </section>

        <section className="band" id="harbours">
          <h2 data-rise="">Harbours you follow</h2>
          <div className="cards">
            <article className="card" data-part="card" data-rise="">
              <h3>Dunmorrow</h3>
              <p>Sheltered, shallow at low water. Keep to the marked channel.</p>
              <a className="link" data-part="link" href="#tables">
                Open the tables
              </a>
            </article>
            <article className="card" data-part="card" data-rise="">
              <h3>Amberly Quay</h3>
              <p>Deep berth, strong stream on the ebb. Arrive before the turn.</p>
              <a className="link" data-part="link" href="#tables">
                Open the tables
              </a>
            </article>
          </div>
          <ul className="list" data-part="list" data-rise="">
            <li data-status="positive">
              <span>Dunmorrow bar</span>
              <span className="status">Open</span>
            </li>
            <li data-status="caution">
              <span>Amberly lock</span>
              <span className="status">Slow</span>
            </li>
            <li data-status="danger">
              <span>Skerrow slip</span>
              <span className="status">Closed</span>
            </li>
          </ul>
        </section>

        <section className="band" id="tables">
          <h2 data-rise="">Tables</h2>
          <div className="tabs" data-part="tabs">
            <div role="tablist" aria-label="Range">
              <button type="button" role="tab" id="tab-today" aria-selected="true" aria-controls="panel-today" data-tour="today">
                Today
              </button>
              <button type="button" role="tab" id="tab-week" aria-selected="false" aria-controls="panel-week" tabIndex={-1} data-tour="week">
                This week
              </button>
            </div>
            <div role="tabpanel" id="panel-today" aria-labelledby="tab-today">
              <p>High water 06:42 and 19:05. Low water 00:30 and 12:51.</p>
            </div>
            <div role="tabpanel" id="panel-week" aria-labelledby="tab-week" hidden>
              <p>Ranges grow towards Saturday, then ease through the weekend.</p>
            </div>
          </div>

          <form className="form" data-rise="">
            <label className="field">
              <span>Vessel name</span>
              <input className="input" data-part="input" type="text" name="vessel" defaultValue="Marigold" autoComplete="off" />
            </label>
            <label className="field">
              <span>Draught in metres</span>
              <input className="input" data-part="input" type="text" name="draught" inputMode="decimal" defaultValue="nine" aria-invalid="true" aria-describedby="draught-error" />
              <span className="error" id="draught-error">
                Enter the draught as a number, such as 1.4.
              </span>
            </label>
            <label className="field">
              <span>Station code</span>
              <input className="input" data-part="input" type="text" name="station" defaultValue="SKP-7" disabled />
            </label>
            <label className="field">
              <span>Home harbour</span>
              <select className="select" data-part="select" name="harbour" defaultValue="amberly">
                <option value="dunmorrow">Dunmorrow</option>
                <option value="amberly">Amberly Quay</option>
              </select>
            </label>
            <label className="check">
              <input className="checkbox" data-part="checkbox" type="checkbox" name="dawn" defaultChecked />
              <span>Warn me before dawn sailings</span>
            </label>
            <label className="check">
              <input className="switch" data-part="switch" type="checkbox" role="switch" name="swell" defaultChecked />
              <span>Include swell height</span>
            </label>
            <div className="actions">
              <button type="button" className="button button-main" data-part="button" data-tour="add" data-open="add">
                Add a harbour
              </button>
              <button type="button" className="button" data-part="button" disabled>
                Export
              </button>
            </div>
          </form>

          <div className="messages" data-rise="">
            <p className="message" data-part="message" data-status="positive" role="status">
              Tables for Dunmorrow are up to date.
            </p>
            <p className="message" data-part="message" data-status="caution">
              A gale is forecast for Friday night.
            </p>
            <p className="message" data-part="message" data-status="danger">
              The Skerrow gauge has stopped reporting.
            </p>
          </div>

          <div className="empty" data-part="empty" data-rise="">
            <h3>No alerts set</h3>
            <p>An alert wakes you when the water reaches your draught.</p>
            <button type="button" className="button" data-part="button">
              Set an alert
            </button>
          </div>
        </section>
        {guide}
      </main>

      <footer className="foot">
        <p>Heights are predictions, never a promise. Look at the water.</p>
      </footer>

      <dialog className="dialog" data-part="dialog" data-name="add" aria-labelledby="add-title">
        <h2 id="add-title">Add a harbour</h2>
        <label className="field">
          <span>Name or code</span>
          <input className="input" data-part="input" type="text" name="harbour-code" autoComplete="off" />
        </label>
        <div className="actions">
          <button type="button" className="button" data-part="button" data-close="" data-tour="cancel">
            Not now
          </button>
          <button type="button" className="button button-main" data-part="button" data-close="">
            Follow it
          </button>
        </div>
      </dialog>
    </div>
  );
}
