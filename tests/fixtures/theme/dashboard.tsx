// The fixture's dashboard: what the tests of a theme's pages stand on. All its words are here,
// so none of them reaches a prompt. It is fetched apart and drawn in the frame, so it is code
// of the browser.
"use client";

export function Dashboard() {
  return (
    <div className="page">
      <header className="nav" data-part="navigation">
        <a className="brand" href="#desk" data-brand="">
          Tidewright
        </a>
      </header>

      <main id="desk">
        <section className="hero">
          <div className="hero-words">
            <h1>The week&apos;s sailings</h1>
            <p className="lead">Every harbour you follow, and when the water lets you in.</p>
          </div>
          <div className="stage" data-scene="" data-level="high" aria-hidden="true">
            <svg className="still" viewBox="0 0 400 400" data-still="">
              <circle className="still-halo" cx="200" cy="200" r="168" />
              <circle className="still-body" cx="200" cy="200" r="104" />
            </svg>
          </div>
        </section>

        <section className="band">
          <h2>Harbours</h2>
          <ul className="list" data-part="list">
            <li data-status="positive">
              <span>Dunmorrow bar</span>
              <span className="status">Open</span>
            </li>
            <li data-status="caution">
              <span>Amberly lock</span>
              <span className="status">Slow</span>
            </li>
          </ul>
          <div className="actions">
            <button type="button" className="button" data-part="button">
              Print the week
            </button>
          </div>
        </section>
      </main>

      <footer className="foot">
        <p>Tidewright, at the desk.</p>
      </footer>
    </div>
  );
}
