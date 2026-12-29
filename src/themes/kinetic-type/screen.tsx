// The festival's seat book: an application screen of a table and a form, made of the look's own
// components. Nothing links to it; its picture is taken for the prompt, and its outline carried.
import { StandIn } from "./page";

const TALKS = [
  ["10:00", "Cutting a face by hand", "Ines Marrow", "14", "positive", "Open"],
  ["11:30", "Riso, one drum at a time", "Teun Dekkers", "2", "caution", "Few"],
  ["14:00", "The long line", "Salma Idris", "0", "danger", "Full"],
  ["16:00", "Letters that move", "Bo Arvidsson", "31", "positive", "Open"],
  ["17:30", "Paper that keeps", "Noor Halvard", "8", "positive", "Open"],
] as const;

export function Screen() {
  return (
    <main className="screen">
      <h2 className="word" data-word="SEATS">
        <span className="sr">Seats</span>
        <StandIn word="SEATS" />
      </h2>
      <div className="split">
        <div>
          <div className="row">
            <div className="segments" role="group" aria-label="Day">
              {["All", "Thursday", "Friday"].map((words) => (
                <button type="button" className="segment" data-label={words} aria-pressed={words === "All"} key={words}>
                  {words}
                </button>
              ))}
            </div>
            <div className="search">
              <span aria-hidden="true">Find</span>
              <input type="search" className="input" aria-label="Find a talk" placeholder="a talk or a name" autoComplete="off" />
              <button type="button" className="clear" aria-label="Clear the search">
                ×
              </button>
            </div>
          </div>
          <div className="table-wrap" role="region" aria-label="Talks and their seats" tabIndex={0}>
            <table className="table">
              <caption className="sr">Talks and the seats left in each</caption>
              <thead>
                <tr>
                  {["Hour", "Talk", "Speaker", "Left", "State"].map((words, at) => (
                    <th scope="col" aria-sort={at === 0 ? "ascending" : undefined} key={words}>
                      <button type="button" className="sort">
                        {words}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TALKS.map(([hour, title, speaker, left, status, said]) => (
                  <tr key={hour}>
                    <td>{hour}</td>
                    <td>{title}</td>
                    <td>{speaker}</td>
                    <td>{left}</td>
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
        <form aria-label="Hold a seat">
          <h3>Hold a seat</h3>
          <label className="field">
            <span>Name on your badge</span>
            <input className="input" type="text" defaultValue="Hanne Ruys" autoComplete="off" />
          </label>
          <label className="field">
            <span>Which talk</span>
            <select className="select" defaultValue="Riso, one drum at a time">
              <option>Cutting a face by hand</option>
              <option>Riso, one drum at a time</option>
              <option>Letters that move</option>
            </select>
          </label>
          <label className="check">
            <input type="checkbox" className="checkbox" defaultChecked />
            <span>Remind me ten minutes before</span>
          </label>
          <div className="actions">
            <button type="button" className="button button-main">
              Hold the seat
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
