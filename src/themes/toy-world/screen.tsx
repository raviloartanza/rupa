// The harbour's crates: an application screen of a table and a form, made of the look's own
// components. Nothing links to it; its picture is taken for the prompt, and its outline carried.

const PLACES = [
  ["Harbour", "M4 14h16l-3 5H7zM11 3v11M11 4l7 8h-7zM9 6l-5 8h5z"],
  ["Observatory", "M5 20v-8a7 7 0 0 1 14 0v8zM11 5h2v7h-2zM3 20h18"],
  ["Garden", "M12 4a3 3 0 0 1 3 3 3 3 0 0 1 0 6 3 3 0 0 1-6 0 3 3 0 0 1 0-6 3 3 0 0 1 3-3zM12 16v6M12 20q4 0 5-3"],
] as const;

const CRATES = [
  ["41", "Seed packets", "Garden", "positive", "Ashore"],
  ["42", "A brass lens", "Observatory", "caution", "Loading"],
  ["43", "Paint, three tins", "Workshop", "positive", "Ashore"],
  ["44", "Rope", "Harbour", "danger", "Adrift"],
  ["45", "Star charts", "Observatory", "caution", "Loading"],
] as const;

export function Screen() {
  return (
    <main className="screen">
      <nav className="places" aria-label="Places of the planet">
        {PLACES.map(([name, drawing]) => (
          <a className="spot" href="#cargo" aria-current={name === "Harbour" ? "page" : undefined} key={name}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={drawing} />
            </svg>
            {name}
          </a>
        ))}
      </nav>
      <div id="cargo">
        <h1>Cargo</h1>
        <p>Five crates in the harbour, one of them adrift.</p>
      </div>
      <div className="pair">
        <div>
          <div className="row">
            <div className="search">
              <svg viewBox="0 0 24 24" aria-hidden="true" data-drawing="">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="M15.5 15.5 21 21" />
              </svg>
              <input type="search" className="input" aria-label="Find a crate" placeholder="Find a crate" autoComplete="off" />
              <button type="button" className="clear" aria-label="Clear the search" />
            </div>
            <div className="segments" role="group" aria-label="Which crates">
              {["All", "Ashore", "Adrift"].map((words) => (
                <button type="button" className="segment" aria-pressed={words === "All"} key={words}>
                  {words}
                </button>
              ))}
            </div>
          </div>
          <div className="table-wrap" role="region" aria-label="Crates in the harbour" tabIndex={0}>
            <table className="table">
              <caption className="sr">Crates in the harbour</caption>
              <thead>
                <tr>
                  {["Crate", "Holds", "Sails to", "State"].map((words, at) => (
                    <th scope="col" aria-sort={at === 0 ? "ascending" : undefined} key={words}>
                      <button type="button" className="sort">
                        {words}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CRATES.map(([crate, holds, to, status, said]) => (
                  <tr key={crate}>
                    <td>{crate}</td>
                    <td>{holds}</td>
                    <td>{to}</td>
                    <td>
                      <span className="badge" data-status={status}>
                        {said}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <form className="card" aria-label="Send a crate">
          <h2 className="card-title">Send a crate</h2>
          <label className="field">
            <span>What is in it</span>
            <input className="input" type="text" defaultValue="Lanterns" autoComplete="off" />
          </label>
          <label className="field">
            <span>Sail to</span>
            <select className="select" defaultValue="Garden">
              <option>Harbour</option>
              <option>Observatory</option>
              <option>Garden</option>
            </select>
          </label>
          <label className="field">
            <span>Note for the captain</span>
            <textarea className="input" rows={3} defaultValue="This side up." />
          </label>
          <div className="actions">
            <button type="button" className="button button-main">
              Send it
            </button>
            <button type="reset" className="button">
              Clear the form
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
