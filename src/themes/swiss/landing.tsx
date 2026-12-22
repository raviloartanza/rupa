"use client";

// The landing page of an invented brand, Halbton: nine evenings of new music in one hall, in
// three families, each with a shape. It is a poster on a grid of sixteen columns: a masthead,
// a first screen with the object in its own nine fields, a programme of nine modules, a seat
// plan on a black field, the visitor's own poster with its sum, and a closing numeral.
// Choosing a family fills the first fields of the programme and sends its shape to the middle
// of the object. The grid's lines, the moves between fields, and the masthead's links are in
// motion.js; what a module does with its own content is here.

import { useState, type CSSProperties } from "react";

const still = (width: number) => `/stills/swiss/object-${width}.avif`;

/** A family of music, its shape, and that shape's place in the object: sphere, cube, cone. */
const families = [
  { name: "Voices", shape: "circle", at: 0 },
  { name: "Strings", shape: "triangle", at: 2 },
  { name: "Percussion", shape: "square", at: 1 },
];
const family = (name: string) => families.find((one) => one.name === name);

const evenings = [
  { day: "14", month: "January", on: "14.01", title: "Glass harmonics", who: "String quartet and a glass harmonica", kind: "Strings" },
  { day: "21", month: "January", on: "21.01", title: "Low voices", who: "Nine singers, no microphone", kind: "Voices" },
  { day: "28", month: "January", on: "28.01", title: "Stone and water", who: "Slate, gravel, and a bowl of water", kind: "Percussion" },
  { day: "4", month: "February", on: "04.02", title: "Skin and wood", who: "Two percussionists, twelve drums", kind: "Percussion" },
  { day: "11", month: "February", on: "11.02", title: "Open strings", who: "One cello, no left hand", kind: "Strings" },
  { day: "18", month: "February", on: "18.02", title: "Breath count", who: "Four singers and a clock", kind: "Voices" },
  { day: "4", month: "March", on: "04.03", title: "Walking quartet", who: "Four players who never sit down", kind: "Strings" },
  { day: "11", month: "March", on: "11.03", title: "Struck metal", who: "Bronze plates and temple bowls", kind: "Percussion" },
  { day: "25", month: "March", on: "25.03", title: "Closing canon", who: "Everyone from the season, at once", kind: "Voices" },
];

const kinds = ["All", ...families.map((one) => one.name)];

const rows = ["A", "B", "C", "D", "E", "F", "G", "H"];
const places = [1, 2, 3, 4, 5, 6];

/** The front three rows cost most, the back three least. */
const price = (row: string) => (row <= "C" ? 24 : row <= "E" ? 18 : 12);

const count = (number: number, thing: string) => `${number} ${thing}${number === 1 ? "" : "s"}`;

/** A family's shape, flat. */
const Mark = ({ shape }: { shape: string }) => <i className="mark" data-shape={shape} aria-hidden="true" />;

export function Landing() {
  const [kind, setKind] = useState("All");
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  const [seats, setSeats] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState("");

  const matches = (one: (typeof evenings)[number]) => kind === "All" || one.kind === kind;
  // What matches takes the first fields; the rest keep their order behind it.
  const programme = [...evenings.filter(matches), ...evenings.filter((one) => !matches(one))];
  const id = (one: (typeof evenings)[number]) => `${one.day} ${one.month}`;
  const chosen = evenings.filter((one) => added.has(id(one))); // in the order of their dates
  const each = [...seats].reduce((sum, seat) => sum + price(seat[0]), 0);

  const flip = (set: ReadonlySet<string>, one: string) => {
    const next = new Set(set);
    if (!next.delete(one)) next.add(one);
    setNotice("");
    return next;
  };

  const hold = () =>
    setNotice(
      seats.size && added.size
        ? `Held for 20 minutes: ${count(seats.size, "seat")}, ${count(added.size, "evening")}. Write to tickets@halbton.example to pay.`
        : "Add an evening and choose a seat first.",
    );

  return (
    <div className="landing">
      <div className="grid-lines" aria-hidden="true" />

      <header className="masthead">
        <a className="wordmark" href="#top">
          Halbton
        </a>
        <p className="masthead-what">Nine evenings of new music</p>
        <p className="masthead-when">14 January to 25 March 2027</p>
        <nav aria-label="Main">
          <ul className="masthead-nav">
            <li>
              <a className="link" href="#programme">
                Programme
              </a>
            </li>
            <li>
              <a className="link" href="#hall">
                Hall
              </a>
            </li>
            <li>
              <a className="link" href="#tickets">
                Poster
              </a>
            </li>
          </ul>
        </nav>
      </header>

      <main>
        <section className="poster" id="top" aria-labelledby="title-top">
          <h1 className="display" id="title-top" data-slide>
            <span>Nine </span>
            <span>evenings of </span>
            <span>new music</span>
          </h1>
          {/* data-lead names the shape the object brings to its middle field. */}
          <button className="stage" type="button" data-object data-lead={family(kind)?.at ?? ""} aria-label="Move the shapes one field on">
            {/* The object's own first frame, until the object runs. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
            <img className="stage-still" src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(min-width: 1024px) 30vw, 90vw" width={960} height={960} alt="" />
          </button>
          <div className="keys" role="group" aria-label="Families of music">
            {families.map((one) => (
              <button className="tab" type="button" key={one.name} aria-pressed={one.name === kind} aria-label={`${one.name}, ${one.shape}`} onClick={() => setKind(one.name === kind ? "All" : one.name)}>
                <Mark shape={one.shape} />
                {one.name}
              </button>
            ))}
          </div>
          <div className="block block-dates" data-slide>
            <p className="numeral">14.01</p>
            <p>to 25.03.2027, Thursdays at 20:00</p>
          </div>
          <div className="block" data-slide>
            <p className="block-name">Old Harbour Hall</p>
            <p>One room, forty-eight seats, the players in the middle of the far wall.</p>
          </div>
          <div className="block" data-slide>
            <p className="block-name">€ 12 to € 24</p>
            <p>A seat for an evening. The closer to the players, the more it costs.</p>
          </div>
          <div className="block block-action" data-slide>
            <a className="button button-primary" href="#programme">
              Choose your evenings
            </a>
          </div>
        </section>

        <section className="programme" id="programme" aria-labelledby="title-programme">
          <div className="section-head">
            <h2 className="title" id="title-programme">
              Programme
            </h2>
            <div className="tabs" role="group" aria-label="Show">
              {kinds.map((one) => (
                <button className="tab" type="button" key={one} aria-pressed={one === kind} onClick={() => setKind(one)}>
                  {one}
                </button>
              ))}
            </div>
            {/* The chosen family's shape, large; a new one comes in along x. */}
            <p className="banner" aria-hidden="true">
              {(family(kind) ? [family(kind)!] : families).map((one) => (
                <span key={`${kind} ${one.name}`} data-arrive>
                  <Mark shape={one.shape} />
                </span>
              ))}
            </p>
          </div>
          <ol className="evenings">
            {programme.map((one) => {
              const date = id(one);
              return (
                <li className="evening" key={date} data-field data-match={matches(one)}>
                  <p className="evening-date">
                    <span className="numeral">{one.day}</span> {one.month}
                  </p>
                  <h3 className="evening-title">{one.title}</h3>
                  <p>{one.who}</p>
                  <p className="evening-kind">
                    <Mark shape={family(one.kind)!.shape} />
                    {one.kind}
                  </p>
                  <button className="add" type="button" aria-pressed={added.has(date)} aria-label={`Add ${date}, ${one.title}`} onClick={() => setAdded(flip(added, date))}>
                    {added.has(date) ? "Added" : "Add"}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="hall" id="hall" aria-labelledby="title-hall">
          <div className="section-head">
            <h2 className="title" id="title-hall">
              The hall
            </h2>
            <p>Choose your seats. They are the same for every evening you add.</p>
            <ul className="bands">
              <li data-price="24">Rows A to C: € 24</li>
              <li data-price="18">Rows D and E: € 18</li>
              <li data-price="12">Rows F to H: € 12</li>
            </ul>
          </div>
          <div className="room">
            <p className="players">Players</p>
            <fieldset className="seats">
              <legend className="visually-hidden">Seats</legend>
              {rows.map((row) => (
                <div className="row-of-seats" key={row}>
                  <span className="row-name" aria-hidden="true">
                    {row}
                  </span>
                  {places.map((place) => {
                    const seat = `${row}${place}`;
                    return (
                      <label className="seat" key={seat} data-price={price(row)}>
                        <input type="checkbox" checked={seats.has(seat)} aria-label={`Row ${row}, seat ${place}, € ${price(row)}`} onChange={() => setSeats(flip(seats, seat))} />
                      </label>
                    );
                  })}
                </div>
              ))}
            </fieldset>
          </div>
        </section>

        <section className="tickets" id="tickets" aria-labelledby="title-tickets">
          <div className="section-head">
            <h2 className="title" id="title-tickets">
              Your poster
            </h2>
            <p>Each evening you add takes its place on it. The sum is under your seats.</p>
          </div>
          <div className="sheet" style={{ "--rows": Math.max(1, chosen.length) } as CSSProperties}>
            <p className="sheet-head">
              <span>Halbton</span>
              <span>Old Harbour Hall, 2027</span>
            </p>
            {chosen.length ? (
              <ol className="sheet-dates">
                {chosen.map((one) => (
                  <li key={id(one)} data-field data-arrive>
                    <Mark shape={family(one.kind)!.shape} />
                    <span className="numeral">{one.on}</span>
                    <span className="sheet-title">{one.title}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="sheet-empty">
                <p className="banner" aria-hidden="true">
                  {families.map((one) => (
                    <Mark key={one.name} shape={one.shape} />
                  ))}
                </p>
                <p>Nothing on it yet. Add an evening in the programme.</p>
              </div>
            )}
          </div>
          <div className="sum">
            <p className="total">
              <output>€ {each * added.size}</output>
            </p>
            <p className="sum-of">
              {seats.size ? `${count(seats.size, "seat")}, € ${each} an evening, for ${count(added.size, "evening")}` : added.size ? `${count(added.size, "evening")}. Choose your seats in the hall.` : "Add evenings in the programme, then choose seats in the hall."}
            </p>
            <button className="button button-primary" type="button" onClick={hold}>
              Hold these seats
            </button>
            <p className="notice" role="status">
              {notice}
            </p>
          </div>
        </section>
      </main>

      <footer className="coda">
        <p className="coda-figure" aria-hidden="true" data-slide>
          9
        </p>
        <div className="coda-words">
          <h2 className="title">Nine evenings, then the hall closes until autumn.</h2>
          <ul className="footer-links">
            <li>Old Harbour Hall, Harbour Quay</li>
            <li>
              <a className="link" href="mailto:tickets@halbton.example">
                tickets@halbton.example
              </a>
            </li>
            <li>
              <a className="link" href="#top">
                Back to the top
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
