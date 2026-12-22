"use client";

// The landing page of an invented supper club on the twenty-first floor of a tower, The Maraval.
// Everything stands on one centre line: a crest with a lift dial that rises as the page is
// read, an entrance whose doors part on the tower, the evening as a fan that the visitor turns
// to any hour, three places to sit, and a ticket. A floor link rides there in the lift: doors
// shut over the page and open on the floor. The movement is in motion.js; what a press means
// is here.

import { useState, type CSSProperties } from "react";

import { blade, out, Sunburst } from "./fan";

const still = (width: number) => `/stills/art-deco/object-${width}.avif`;

/** The evening, hour by hour: how full the floor is, what plays, what is carried out. */
const hours = [
  { hour: "7", full: 0.3, plays: "The piano alone, by the windows", served: "Oysters and cold plates", free: 14 },
  { hour: "8", full: 0.5, plays: "The orchestra tunes and sits", served: "The first course", free: 9 },
  { hour: "9", full: 0.75, plays: "First set: foxtrot and quickstep", served: "The roast, carved at the table", free: 4 },
  { hour: "10", full: 1, plays: "Second set, and no room on the floor", served: "Ices in silver cups", free: 1 },
  { hour: "11", full: 0.85, plays: "A singer, and the slow numbers", served: "Coffee and small cakes", free: 3 },
  { hour: "12", full: 0.62, plays: "Requests, written on your card", served: "Supper of eggs and toast", free: 8 },
  { hour: "1", full: 0.4, plays: "The last waltz", served: "Tea for the lift down", free: 12 },
];
/** Degrees of the fan that each hour takes. */
const span = 180 / hours.length;

const places = [
  { id: "balcony", name: "The Balcony", price: 48, text: "A table for two at the rail, above the band." },
  { id: "floor", name: "The Floor", price: 64, text: "A round table at the very edge of the dancing." },
  { id: "terrace", name: "The Terrace", price: 56, text: "Out among the lamps, with the whole city under you." },
];
const nights = ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const links = [
  ["evening", "Evening"],
  ["places", "Tables"],
  ["reserve", "Reserve"],
  ["top", "Entrance"],
];

/** The band between two parts of the page, a different one each time, opened as it is reached. */
function Divider({ shape }: { shape: "stair" | "chevrons" | "pipes" }) {
  return <div className={`divider ${shape}`} data-divider="" aria-hidden="true" />;
}

export function Landing() {
  const [hour, setHour] = useState(2);
  const [place, setPlace] = useState("floor");
  const [guests, setGuests] = useState(2);
  const [night, setNight] = useState("Friday");
  const [sent, setSent] = useState("");

  const now = hours[hour];
  const chosen = places.find((one) => one.id === place)!;
  const change = <T,>(set: (value: T) => void) => (value: T) => (set(value), setSent(""));
  const link = ([id, name]: string[]) => (
    <li key={id}>
      <a className="link" href={`#${id}`}>
        {name}
      </a>
    </li>
  );

  return (
    <div className="landing">
      <header className="crest" id="top">
        <nav className="floors" aria-label="Parts of this page">
          <ul className="floors-left">{links.slice(0, 2).map(link)}</ul>
          <ul className="floors-right">{links.slice(2).map(link)}</ul>
        </nav>
        {/* The lift's indicator: its needle stands where the reader is, from the street to the roof. */}
        <div className="lift" aria-hidden="true">
          <svg className="dial" data-drawing="" viewBox="-60 -60 120 66">
            <path className="dial-face" d="M-56 0 A56 56 0 0 1 56 0 Z" />
            {["G", "7", "14", "21"].map((floor, i) => (
              <text key={floor} className="dial-floor" x={out(-66 + i * 44, 42).split(" ")[0]} y={out(-66 + i * 44, 42).split(" ")[1]}>
                {floor}
              </text>
            ))}
            <path className="needle" d="M-2.5 0 L0 -34 L2.5 0 Z" />
            <circle className="dial-hub" r="4" />
          </svg>
          <p className="brand">The Maraval</p>
        </div>
      </header>

      {/* The lift's car doors: motion.js shuts them for a ride and names the floor. */}
      <div className="ride" aria-hidden="true">
        <span className="leaf leaf-left" />
        <span className="leaf leaf-right" />
        <p className="ride-floor title frame" />
      </div>

      <main>
        <section className="entrance" aria-labelledby="title-entrance">
          <p className="eyebrow">Supper and dancing on the twenty-first floor</p>
          <h1 className="display" id="title-entrance">
            The Maraval
          </h1>
          <p className="lead">A band, a sprung floor, and a table until two in the morning.</p>
          <p className="actions">
            <a className="button button-primary" href="#reserve">
              Hold a table
            </a>
            <a className="button" href="#evening">
              See the evening
            </a>
          </p>
          <div className="hall">
            {/* The sun rises from behind the portal, over everything said above it. */}
            <Sunburst className="burst" />
            <p className="plaque frame">
              <b>Tonight</b> The Odile Varga Orchestra, from eight.
            </p>
            <div className="portal frame">
              <div className="opening">
                <button className="stage" type="button" data-object="" aria-label="Open the crown of the tower, or close it">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
                  <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 80vw, 30rem" />
                </button>
                <span className="leaf leaf-left" aria-hidden="true" />
                <span className="leaf leaf-right" aria-hidden="true" />
              </div>
            </div>
            <p className="plaque frame">
              <b>Tuesday to Saturday</b> Doors at seven. Last lift down at two.
            </p>
          </div>
        </section>

        <Divider shape="stair" />

        <section className="evening" id="evening" aria-labelledby="title-evening">
          <h2 className="title" id="title-evening">
            The evening, hour by hour
          </h2>
          <p className="lead">The longer the blade, the fuller the floor. Choose an hour.</p>
          <div className="evening-fan" data-fan="">
            <svg className="hour-fan" data-drawing="" viewBox="-112 -112 224 116" aria-hidden="true">
              {hours.map((one, i) => {
                const from = -90 + i * span;
                return (
                  <g key={one.hour} data-turn={(from + span / 2).toFixed(1)}>
                    <path className="hour-blade" data-on={i === hour ? "" : undefined} d={blade(from + 0.8, from + span - 0.8, 40 + 58 * one.full)} onClick={() => setHour(i)} />
                    <text className="hour-mark" x={out(from + span / 2, 106).split(" ")[0]} y={out(from + span / 2, 106).split(" ")[1]}>
                      {one.hour}
                    </text>
                  </g>
                );
              })}
              <path className="rim" d="M-100 0 A100 100 0 0 1 100 0" />
              <path className="hub" d={blade(-90, 90, 24)} />
            </svg>
          </div>
          <div className="hours" role="group" aria-label="Hour">
            {hours.map((one, i) => (
              <button className="chip" type="button" key={one.hour} aria-pressed={i === hour} onClick={() => setHour(i)}>
                {one.hour} {i < 5 ? "pm" : "am"}
              </button>
            ))}
          </div>
          <dl className="hour-card frame" aria-live="polite">
            <div>
              <dt>Plays</dt>
              <dd>{now.plays}</dd>
            </div>
            <div>
              <dt>Served</dt>
              <dd>{now.served}</dd>
            </div>
            <div>
              <dt>Tables free</dt>
              <dd>{now.free}</dd>
            </div>
          </dl>
        </section>

        <Divider shape="chevrons" />

        <section className="places" id="places" aria-labelledby="title-places">
          <h2 className="title" id="title-places">
            Three places to sit
          </h2>
          <ul className="triptych">
            {places.map((one) => (
              <li className="place frame" key={one.id} data-chosen={one.id === place ? "" : undefined} style={{ "--price": one.price } as CSSProperties}>
                <span className="emblem" data-emblem={one.id} aria-hidden="true" />
                <h3>{one.name}</h3>
                <p>{one.text}</p>
                <p className="price">
                  € {one.price} <span>a head</span>
                </p>
                <button className="button" type="button" aria-pressed={one.id === place} aria-label={`${one.id === place ? "Yours" : "Take it"}: ${one.name}`} onClick={() => change(setPlace)(one.id)}>
                  {one.id === place ? "Yours" : "Take it"}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <Divider shape="pipes" />

        <section className="reserve" id="reserve" aria-labelledby="title-reserve">
          <form
            className="ticket"
            onSubmit={(event) => {
              event.preventDefault();
              setSent(`Held: ${guests === 1 ? "a seat" : `a table for ${guests}`} on ${night} at ${chosen.name}. Write to table@maraval.example to confirm.`);
            }}
          >
            <h2 className="title" id="title-reserve">
              Hold a table
            </h2>
            <div className="field field-select">
              <label className="field-label" htmlFor="night">
                Night
              </label>
              <select className="select" id="night" value={night} onChange={(event) => change(setNight)(event.target.value)}>
                {nights.map((one) => (
                  <option key={one}>{one}</option>
                ))}
              </select>
            </div>
            <fieldset className="guests">
              <legend className="field-label">Guests</legend>
              <button className="chip" type="button" aria-label="One guest fewer" disabled={guests === 1} onClick={() => change(setGuests)(guests - 1)}>
                −
              </button>
              <output>{guests}</output>
              <button className="chip" type="button" aria-label="One guest more" disabled={guests === 8} onClick={() => change(setGuests)(guests + 1)}>
                +
              </button>
            </fieldset>
            <div className="field field-input">
              <label className="field-label" htmlFor="name">
                Name
              </label>
              <input className="input" id="name" name="name" autoComplete="off" placeholder="Mrs. and Mr. Arden" />
            </div>
            <p className="total" aria-live="polite">
              <span>
                {guests} {guests === 1 ? "guest" : "guests"}, {chosen.name}
              </span>
              <b>€ {guests * chosen.price}</b>
            </p>
            <button className="button button-primary" type="submit">
              Hold it
            </button>
            <p className="answer" role="status">
              {sent}
            </p>
          </form>
        </section>
      </main>

      <footer className="coda" data-fan="">
        <Sunburst className="coda-fan" />
        <p className="brand">The Maraval</p>
        <p>Supper and dancing, twenty-one floors above the street.</p>
        <a className="link" href="#top">
          Back to the entrance
        </a>
      </footer>
    </div>
  );
}
