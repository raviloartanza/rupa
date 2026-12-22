"use client";

// The landing page of an invented night aquarium, Noctiluca. The page is a dive: open water lies
// behind everything, animals of their own light drift in it, a gauge says how deep the visitor
// is, and thick panes float between: a lens to drag through a tank, three halls, tonight's times,
// and the tickets. The glass is tinted and lit by motion.js; what a press means is here.

import { useState, type FormEvent, type PointerEvent } from "react";
import { Animals, Creature } from "./sea";

const still = (width: number) => `/stills/glassmorphism/object-${width}.avif`;

/** What the lens can be called to: its name, a note, and where it floats in the tank. */
const tank = [
  { name: "Moon jelly", note: "Mostly water. It swims by squeezing its bell about once a second.", x: 190, y: 210 },
  { name: "Comb jelly", note: "Not a true jelly. Eight rows of tiny beating plates carry it along.", x: 400, y: 280 },
  { name: "Lantern fish", note: "Its belly is lit, so that nothing below can see its shadow.", x: 600, y: 180 },
  { name: "Sea sparkle", note: "Noctiluca, one cell each. Stir the water and thousands flash.", x: 270, y: 420 },
];

const halls = [
  { depth: "0 to 200 m", name: "Shallows Hall", text: "Sunlit water. Comb jellies row on plates that split the light into moving colour." },
  { depth: "200 to 1,000 m", name: "Twilight Hall", text: "Lantern fish rise every night to feed, and light their bellies to hide their shadows." },
  { depth: "Below 1,000 m", name: "Midnight Hall", text: "No daylight reaches here. Everything you can see is making its own." },
];

const times = [
  { at: "18:30", what: "Lights down", text: "The halls dim. Your eyes take ten minutes to catch up." },
  { at: "19:45", what: "Feeding the moon jellies", text: "Brine shrimp, poured slowly, in the Shallows Hall." },
  { at: "21:00", what: "Glow walk", text: "A keeper leads you through the Midnight Hall with every lamp off." },
];

const nights = ["Thursday", "Friday", "Saturday", "Sunday"];
const fares = [
  { id: "adult", name: "Adults", price: 18 },
  { id: "child", name: "Children", price: 9 },
];

export function Landing() {
  const [lens, setLens] = useState({ x: 190, y: 210 });
  const [dragging, setDragging] = useState(false);
  const [reminded, setReminded] = useState<string[]>([]);
  const [night, setNight] = useState("Friday");
  const [seats, setSeats] = useState<Record<string, number>>({ adult: 2, child: 0 });
  const [answer, setAnswer] = useState("");

  const under = tank.find((one) => Math.hypot(one.x - lens.x, one.y - lens.y) < 90);
  const total = fares.reduce((sum, fare) => sum + seats[fare.id] * fare.price, 0);
  const count = seats.adult + seats.child;

  const drag = (event: PointerEvent<SVGSVGElement>) => {
    if (event.type === "pointermove" && !event.buttons) return;
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(event.currentTarget.getScreenCTM()!.inverse());
    setDragging(event.type === "pointermove");
    setLens({ x: Math.min(690, Math.max(110, at.x)), y: Math.min(490, Math.max(110, at.y)) });
  };

  const reserve = (event: FormEvent) => {
    event.preventDefault();
    setAnswer(count ? `Held for ${night}: ${count} ${count === 1 ? "person" : "people"}, €${total}. Pay at the door.` : "Add at least one person first.");
  };

  return (
    <div className="landing">
      <div className="sea">
        <Animals />
        <Creature kind="jelly" glow="a" at="s1" />
        <Creature kind="jelly" glow="b" at="s2" />
        <Creature kind="comb" glow="c" at="s3" />
        <Creature kind="fish" glow="d" at="s4" />
        <Creature kind="jelly" glow="c" at="s5" />
        <Creature kind="comb" glow="b" at="s6" />
        <Creature kind="fish" glow="a" at="s7" />
        <Creature kind="jelly" glow="d" at="s8" />
      </div>

      <header className="dock glass" data-pane="">
        <a className="wordmark" href="#top">
          Noctiluca
        </a>
        <nav aria-label="Around the aquarium">
          <a href="#closer">Look closer</a>
          <a href="#halls">Halls</a>
          <a href="#tickets">Tickets</a>
        </nav>
      </header>

      <nav className="gauge glass" aria-label="Depth" data-pane="">
        <a href="#top">Surface</a>
        <a href="#closer">Tank</a>
        <a href="#halls">Halls</a>
        <a href="#tickets">Floor</a>
        <span className="bead" aria-hidden="true" />
        <output data-depth="">0 m</output>
      </nav>

      <main id="top">
        <section className="hero" aria-labelledby="title-hero">
          <div className="hero-words">
            <h1 className="display" id="title-hero">
              Watch the dark light up.
            </h1>
            <p className="lead">A night aquarium on Quay Street: three dim halls, and thousands of animals that make their own light.</p>
            <p className="actions">
              <a className="button button-primary" href="#tickets">
                Book a night
              </a>
              <a className="button" href="#closer">
                Look closer
              </a>
            </p>
          </div>
          <div className="art">
            <button className="stage" type="button" data-object="" aria-label="Flex the glass ring">
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 90vw, 36rem" />
            </button>
            <p className="open glass" data-pane="">
              <strong>Open tonight</strong> 18:00 to midnight
            </p>
          </div>
        </section>

        <section className="closer" id="closer" aria-labelledby="title-closer">
          <h2 className="title" id="title-closer">
            Look closer.
          </h2>
          <p className="lead">Drag the lens through the tank, or call an animal to it.</p>
          <div className="tank glass" data-pane="">
            <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`A tank of glowing animals under a glass lens${under ? `, over the ${under.name.toLowerCase()}` : ""}`} data-drag={dragging || undefined} onPointerDown={drag} onPointerMove={drag}>
              <linearGradient id="tank-water" x1="0" y1="0" x2="0" y2="1">
                <stop className="shallow" offset="0" />
                <stop className="deep" offset="1" />
              </linearGradient>
              <rect className="water" width="800" height="600" />
              <g id="shoal">
                <path className="plankton" d="M60 70h.1M150 40h.1M262 96h.1M318 34h.1M44 214h.1M300 196h.1M472 62h.1M560 30h.1M736 96h.1M706 232h.1M470 262h.1M90 322h.1M378 402h.1M452 512h.1M64 468h.1M160 556h.1M330 532h.1M520 436h.1M664 520h.1M758 420h.1M620 300h.1M410 140h.1" />
                <use href="#jelly" x="110" y="115" width="150" height="195" data-glow="a" />
                <use href="#comb" x="340" y="205" width="120" height="156" data-glow="c" />
                <use href="#fish" x="500" y="120" width="190" height="117" data-glow="d" />
                <use href="#spark" x="195" y="345" width="150" height="150" data-glow="b" />
                <use href="#jelly" x="570" y="330" width="100" height="130" data-glow="b" />
              </g>
              <g className="magnified" style={{ clipPath: `circle(104px at ${lens.x}px ${lens.y}px) view-box` }}>
                <rect className="water" width="800" height="600" />
                <use href="#shoal" style={{ transform: `translate(${lens.x}px, ${lens.y}px) scale(1.8) translate(${-lens.x}px, ${-lens.y}px)` }} />
              </g>
              <g className="lens" style={{ transform: `translate(${lens.x}px, ${lens.y}px)` }}>
                <circle className="rim" r="104" />
                <path className="glint" d="M-84-36a92 92 0 0 1 62-50" />
              </g>
            </svg>
          </div>
          <fieldset className="chips">
            <legend className="visually-hidden">Call an animal to the lens</legend>
            {tank.map((one) => (
              <button className="chip" type="button" key={one.name} aria-pressed={under === one} onClick={() => (setDragging(false), setLens({ x: one.x, y: one.y }))}>
                {one.name}
              </button>
            ))}
          </fieldset>
          <p className="note" role="status">
            {under ? under.note : "Open water. Move the lens over an animal."}
          </p>
        </section>

        <section className="halls" id="halls" aria-labelledby="title-halls">
          <h2 className="title" id="title-halls">
            Three halls, three depths.
          </h2>
          <ol className="hall-list">
            {halls.map((hall) => (
              <li className="hall glass" key={hall.name} data-pane="">
                <p className="depth">{hall.depth}</p>
                <h3>{hall.name}</h3>
                <p>{hall.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="tide glass" aria-labelledby="title-tide" data-pane="">
          <h2 className="title" id="title-tide">
            Tonight.
          </h2>
          <ol className="times">
            {times.map((one) => (
              <li key={one.at}>
                <time>{one.at}</time>
                <div>
                  <h3>{one.what}</h3>
                  <p>{one.text}</p>
                </div>
                <button className="chip" type="button" aria-pressed={reminded.includes(one.at)} aria-label={`Remind me at ${one.at}`} onClick={() => setReminded((now) => (now.includes(one.at) ? now.filter((at) => at !== one.at) : [...now, one.at]))}>
                  Remind me
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className="tickets" id="tickets" aria-labelledby="title-tickets">
          <h2 className="title" id="title-tickets">
            Book a night.
          </h2>
          <form className="ticket glass" data-pane="" onSubmit={reserve}>
            <fieldset className="chips">
              <legend>Which night</legend>
              {nights.map((one) => (
                <button className="chip" type="button" key={one} aria-pressed={night === one} onClick={() => (setNight(one), setAnswer(""))}>
                  {one}
                </button>
              ))}
            </fieldset>
            {fares.map((fare) => (
              <p className="stepper" key={fare.id}>
                <span>
                  {fare.name}, €{fare.price}
                </span>
                <button className="chip" type="button" aria-label={`${fare.name}: one fewer`} onClick={() => (setSeats((now) => ({ ...now, [fare.id]: Math.max(0, now[fare.id] - 1) })), setAnswer(""))}>
                  −
                </button>
                <output>{seats[fare.id]}</output>
                <button className="chip" type="button" aria-label={`${fare.name}: one more`} onClick={() => (setSeats((now) => ({ ...now, [fare.id]: Math.min(9, now[fare.id] + 1) })), setAnswer(""))}>
                  +
                </button>
              </p>
            ))}
            <p className="total">
              <span>Total</span> <output>€{total}</output>
            </p>
            <button className="button button-primary" type="submit">
              Hold my tickets
            </button>
            <p className="answer" role="status">
              {answer}
            </p>
          </form>
        </section>
      </main>

      <footer className="foot">
        <p>Noctiluca, Quay Street. Thursday to Sunday, 18:00 to midnight. hello@noctiluca.example</p>
        <a className="link" href="#top">
          Back to the surface
        </a>
      </footer>
    </div>
  );
}
