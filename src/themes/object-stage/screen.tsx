// The workshop's order book: an application screen of a table and a form, made of the look's own
// components. Nothing links to it; its picture is taken for the prompt, and its outline carried.

const PLACES = [
  ["Lamps", "M5 21h9M9.5 21v-3M9.5 18C7 12 7 6 11.5 4.5c2.8-.8 5 .6 5 3M12.5 12a4 3.8 0 0 1 8 0z"],
  ["Orders", "M6 4h12v17H6zM9 9h6M9 13h6M9 17h3"],
  ["Parts", "M12 4a8 8 0 1 0 .01 0M12 7.5a4.5 4.5 0 1 0 .01 0"],
] as const;

const ORDERS = [
  ["212", "Noor Halvard", "Dome, polished", "Week 2", "positive", "Ready"],
  ["213", "Ines Marrow", "Globe, brushed", "Week 3", "caution", "Firing"],
  ["214", "Teun Dekkers", "Cone, blackened", "Week 3", "danger", "Held"],
  ["215", "Salma Idris", "Dome, brushed", "Week 4", "positive", "Ready"],
  ["216", "Bo Arvidsson", "Globe, polished", "Week 4", "caution", "Turning"],
] as const;

export function Screen() {
  return (
    <div>
      <nav className="places" aria-label="Workshop">
        {PLACES.map(([words, drawing]) => (
          <a className="place" href="#orders" aria-current={words === "Orders" ? "page" : undefined} key={words}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={drawing} />
            </svg>
            <span>{words}</span>
          </a>
        ))}
      </nav>
      <main className="band" id="orders">
        <div className="head">
          <h1>Orders</h1>
          <p>Five lamps on the bench, one held for its cord.</p>
        </div>
        <div className="pair">
          <div>
            <div className="row">
              <div className="search">
                <svg viewBox="0 0 24 24" aria-hidden="true" data-drawing="">
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="M15.5 15.5 21 21" />
                </svg>
                <input type="search" className="input" aria-label="Find an order" placeholder="Find an order" autoComplete="off" />
                <button type="button" className="round clear" data-clear="" aria-label="Clear the search" />
              </div>
              <div className="group segments" role="group" aria-label="Which orders">
                {["All", "Ready", "Held"].map((words) => (
                  <button type="button" className="segment" aria-pressed={words === "All"} key={words}>
                    {words}
                  </button>
                ))}
              </div>
            </div>
            <div className="table-wrap" role="region" aria-label="Orders on the bench" tabIndex={0}>
              <table className="table">
                <caption className="sr">Orders on the bench</caption>
                <thead>
                  <tr>
                    {["Order", "Made for", "Lamp", "Leaves", "State"].map((words, at) => (
                      <th scope="col" aria-sort={at === 0 ? "ascending" : undefined} key={words}>
                        <button type="button" className="sort">
                          {words}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ORDERS.map(([order, name, lamp, week, status, said]) => (
                    <tr data-status={status} key={order}>
                      <td>{order}</td>
                      <td>{name}</td>
                      <td>{lamp}</td>
                      <td>{week}</td>
                      <td>
                        <span className="status">{said}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <form aria-label="Add an order">
            <h2 className="card-title">Add an order</h2>
            <label className="field">
              <span>Made for</span>
              <input className="input" type="text" defaultValue="Hanne Ruys" autoComplete="off" />
            </label>
            <label className="field">
              <span>Shade</span>
              <select className="select" defaultValue="Dome">
                <option>Dome</option>
                <option>Cone</option>
                <option>Globe</option>
              </select>
            </label>
            <label className="field">
              <span>Note for the bench</span>
              <textarea className="input" rows={3} defaultValue="Cord from the back of the foot." />
            </label>
            <div className="actions">
              <button type="button" className="button button-main">
                Add the order
              </button>
              <button type="reset" className="button">
                Clear the form
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
