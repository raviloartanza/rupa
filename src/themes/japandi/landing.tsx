"use client";

// The landing page of an invented guesthouse, Nagi: three rooms by a cedar wood. It has no
// header bar and no rules: the page is laid like a floor of mats, each its own tone. A first
// screen of four mats (the name and headline, the object, a line about the house, and the
// ways in), then a day at the house told hour by hour, three rooms where the chosen one takes
// the large place, a pile of stones that counts the nights, and a closing mat. The window
// light, the slow arrivals, and the ripple are in motion.js; what a press means is here.

import { useState, type CSSProperties } from "react";

import { Bowl, Lantern, Light, Screen, Stone, Tub } from "./things";

const still = (width: number) => `/stills/japandi/object-${width}.avif`;

/** The day, an hour to a mat: its time, the thing drawn beside it, and what happens. */
const hours = [
  { time: "7:00", name: "morning", Thing: Bowl, title: "Rice, broth, and the first light", text: "Breakfast is set by the east window at seven. Nothing is served before the room is warm." },
  { time: "12:00", name: "noon", Thing: Screen, title: "The garden does the talking", text: "The screens slide back. There are two chairs, a long bench, and nothing on the clock." },
  { time: "17:00", name: "evening", Thing: Tub, title: "A cedar bath, filled to the rim", text: "Heated with wood from the next field. Yours for an hour, behind a paper screen." },
  { time: "22:00", name: "night", Thing: Lantern, title: "One lamp, then none", text: "Beds are laid while you eat. The road is far enough off that you hear the stream." },
];

const rooms = [
  { name: "Cedar", price: 140, size: "22 m²", text: "Faces the wood. A low bed, a writing shelf, and the morning." },
  { name: "Paper", price: 120, size: "16 m²", text: "Screens on two sides. The softest light in the house." },
  { name: "Stone", price: 160, size: "26 m²", text: "Opens to the bath garden. A floor that keeps the day's warmth." },
];

const arrivals = ["8 January", "22 January", "5 February", "19 February"];

/** How far each stone of the pile sits off the middle, so that it stands like a real one. */
const lean = [0, 6, -5, 3, -7, 4, -2];

const count = (number: number, thing: string) => `${number} ${thing}${number === 1 ? "" : "s"}`;

export function Landing() {
  const [room, setRoom] = useState("Cedar");
  const [nights, setNights] = useState(2);
  const [arrival, setArrival] = useState(arrivals[0]);
  const [answer, setAnswer] = useState("");

  const chosen = rooms.find((one) => one.name === room) ?? rooms[0];
  const change = (to: number) => {
    setNights(Math.min(lean.length, Math.max(1, to)));
    setAnswer("");
  };

  return (
    <div className="landing">
      <div className="window-light" aria-hidden="true" />
      <Light />

      <header className="mats" id="top">
        <div className="mat mat-name">
          <p className="brand">
            <span className="seal" lang="ja" aria-hidden="true">
              凪
            </span>
            Nagi
          </p>
          <div className="headline">
            <h1 className="display">Stay where the day is slow.</h1>
            <p className="lead">Three rooms by a cedar wood, for a few quiet days. No screens in the rooms, no one in a hurry.</p>
            <a className="button button-primary" href="#nights">
              Choose your nights
            </a>
          </div>
        </div>
        <div className="mat mat-view">
          <button className="stage" type="button" data-object="" aria-label="Touch the stones: the top one rocks and settles">
            {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
            <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 80vw, 32rem" />
          </button>
        </div>
        <div className="mat mat-word">
          <p>Open all year, except when the plum trees flower and we go to see them.</p>
        </div>
        <nav className="mat mat-index" aria-label="On this page">
          <a className="link" href="#day">
            A day here
          </a>
          <a className="link" href="#rooms">
            The rooms
          </a>
          <a className="link" href="#nights">
            Your nights
          </a>
        </nav>
      </header>

      <main>
        <section className="day" id="day" aria-labelledby="title-day">
          <h2 className="title" id="title-day" data-settle="">
            A day at the house
          </h2>
          <ol>
            {hours.map((hour) => (
              <li className="mat hour" key={hour.name} data-hour={hour.name}>
                <p className="time" data-settle="">
                  {hour.time}
                </p>
                <div className="hour-text" data-settle="">
                  <h3>{hour.title}</h3>
                  <p>{hour.text}</p>
                </div>
                <div className="scene" aria-hidden="true">
                  <hour.Thing />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="rooms" id="rooms" aria-labelledby="title-rooms">
          <h2 className="title" id="title-rooms" data-settle="">
            Three rooms
          </h2>
          <ul>
            {rooms.map((one) => (
              <li className="mat room" key={one.name} data-room={one.name.toLowerCase()} data-chosen={one.name === room ? "" : undefined} data-mat="">
                <div className="plan" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <div className="room-text">
                  <h3>{one.name}</h3>
                  <p>{one.text}</p>
                  <p className="room-facts">
                    {one.size}, € {one.price} a night
                  </p>
                  <button className="button" type="button" aria-pressed={one.name === room} aria-label={one.name === room ? `Chosen: the ${one.name} room` : `Choose the ${one.name} room`} onClick={() => (setRoom(one.name), setAnswer(""))}>
                    {one.name === room ? "Chosen" : "Choose"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="nights mat" id="nights" aria-labelledby="title-nights">
          <div className="nights-count">
            <h2 className="title" id="title-nights">
              How many nights?
            </h2>
            <p>Set a stone for each. Seven is the most: after that, write to us.</p>
            <div className="stepper">
              <button className="button" type="button" onClick={() => change(nights - 1)} disabled={nights === 1}>
                Lift a stone
              </button>
              <button className="button" type="button" onClick={() => change(nights + 1)} disabled={nights === lean.length}>
                Set a stone
              </button>
            </div>
            <p className="total">
              <output>{count(nights, "night")}</output>
              <span>
                € {nights * chosen.price} in the {chosen.name} room
              </span>
            </p>
          </div>
          <ol className="cairn" aria-hidden="true">
            {lean.slice(0, nights).map((shift, at) => (
              <li className="pebble" key={at} style={{ "--at": at, "--lean": shift } as CSSProperties}>
                <Stone at={at} />
              </li>
            ))}
          </ol>
          <form
            className="stay"
            onSubmit={(event) => {
              event.preventDefault();
              setAnswer(`Held for you: ${count(nights, "night")} in the ${chosen.name} room from ${arrival}. Write to stay@nagi.example to confirm.`);
            }}
          >
            <div className="field field-select">
              <label className="field-label" htmlFor="arrival">
                Arrive on
              </label>
              <select className="select" id="arrival" value={arrival} onChange={(event) => (setArrival(event.target.value), setAnswer(""))}>
                {arrivals.map((day) => (
                  <option key={day}>{day}</option>
                ))}
              </select>
            </div>
            <button className="button button-primary" type="submit">
              Ask to stay
            </button>
            <p className="answer" role="status">
              {answer}
            </p>
          </form>
        </section>
      </main>

      <footer className="mat closing">
        <p className="motto">
          <span lang="ja" aria-hidden="true">
            凪
          </span>{" "}
          Nagi: the stillness of water when the wind drops.
        </p>
        <a className="link" href="#top">
          Back to the top
        </a>
      </footer>
    </div>
  );
}
