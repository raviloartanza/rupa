"use client";

// The landing page of an invented sandwich counter, Doorstop. The page is built of heavy
// blocks and nothing else: the headline is four of them, the lunch is piled up by hand and
// weighed, the house rules step down like stairs, and one block says not to push it. What is
// pushed shoves its neighbours (motion.js); what a press means is here.

import { useState, type CSSProperties } from "react";

const still = (width: number) => `/stills/neobrutalism/object-${width}.avif`;

/** What goes between the bread: how thick, how heavy, what it costs. */
const fillings = [
  { id: "beef", name: "Roast beef", mm: 22, grams: 140, price: 2.6 },
  { id: "cheese", name: "Cheddar slab", mm: 12, grams: 80, price: 1.2 },
  { id: "pickle", name: "Whole pickles", mm: 18, grams: 60, price: 0.8 },
  { id: "egg", name: "Fried egg", mm: 14, grams: 60, price: 1.1 },
  { id: "slaw", name: "Heap of slaw", mm: 20, grams: 90, price: 0.9 },
  { id: "chips", name: "Chips. Inside.", mm: 18, grams: 70, price: 1.4 },
];
type Filling = (typeof fillings)[number];

const bread = { mm: 30, grams: 180, price: 2 }; // one slice of rye; a sandwich takes two
const MOST = 7;

/** What a sandwich of that height is, in the house's words. */
const verdict = (mm: number) => (mm < 100 ? "A snack. Shameful." : mm < 130 ? "Lunch." : mm < 170 ? "Jaw warning." : "Structural. Sign here.");

const rules = [
  ["No crusts off.", "Crusts are load-bearing."],
  ["No half portions.", "Bring a friend and a saw."],
  ["No foam. No tiny herbs.", "A sprig of cress was shown the door."],
  ["No eating it standing up.", "You will lose. We have watched."],
];

const shouts = ["Do not push.", "We did ask.", "The jars are rattling.", "Fine. Free pickle."];

const stops = ["No foam", "No tweezers", "No small plates", "Rye from six", "Gone by two"];

const times = ["12:00", "12:30", "13:00", "13:30"];

export function Landing() {
  const [pile, setPile] = useState(() => ["pickle", "cheese", "beef"].map((id, at) => ({ key: at, id, free: false })));
  const [argued, setArgued] = useState<number[]>([]);
  const [pushes, setPushes] = useState(0);
  const [time, setTime] = useState(times[1]);
  const [name, setName] = useState("");
  const [answer, setAnswer] = useState("");

  const inside = pile.map(({ key, id, free }) => ({ key, free, ...(fillings.find((one) => one.id === id) as Filling) }));
  const sum = (part: "mm" | "grams" | "price") => inside.reduce((total, one) => total + (part === "price" && one.free ? 0 : one[part]), bread[part] * 2);
  const [height, weight, price] = [sum("mm"), sum("grams"), sum("price")];
  const measure = `${(height / 10).toFixed(1)} cm`;
  const full = pile.length >= MOST;

  const add = (id: string, free = false) => (setPile((now) => [{ key: (now[0]?.key ?? 0) + 1, id, free }, ...now]), setAnswer(""));
  const drop = (key: number) => (setPile((now) => now.filter((one) => one.key !== key)), setAnswer(""));

  return (
    <div className="landing">
      <header className="bar" data-shove="" id="top">
        <a className="brand" href="#top">
          Doorstop
        </a>
        <a className="brick" href="#build">
          Build one
        </a>
        <a className="brick" href="#rules">
          Rules
        </a>
        <a className="brick brick-loud" href="#order">
          Shout your order
        </a>
      </header>

      <main>
        <section className="hero" aria-labelledby="title-hero">
          <div className="hero-words">
            <h1 className="display slabs" id="title-hero" data-shove="">
              <span className="slab">Lunch </span>
              <span className="slab">that </span>
              <span className="slab">holds </span>
              <span className="slab">doors.</span>
            </h1>
            <p className="lead">Rye sandwiches as thick as a paperback, made while you wait and weighed in front of you.</p>
            <p className="actions" data-shove="">
              <a className="button button-primary" href="#build">
                Build yours
              </a>
              <a className="button" href="#rules">
                Read the rules
              </a>
            </p>
          </div>
          <div className="crate-stand" data-thud="">
            <button className="stage" type="button" data-object="" aria-label="Prod the star">
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 80vw, 30rem" />
            </button>
            <p className="tag">Prod it. Go on.</p>
          </div>
        </section>

        {/* It only moves when the page is scrolled: a shove at a time. */}
        <div className="ticker" aria-hidden="true">
          <ul className="ticker-line">
            {[...stops, ...stops, ...stops].map((stop, i) => (
              <li key={i}>{stop}</li>
            ))}
          </ul>
        </div>

        <section className="build" id="build" aria-labelledby="title-build">
          <h2 className="title" id="title-build">
            Pile it up
          </h2>
          <div className="counter">
            <ul className="bins" data-shove="">
              {fillings.map((one) => (
                <li key={one.id}>
                  <button className="bin" type="button" data-filling={one.id} disabled={full} onClick={() => add(one.id)}>
                    <b>{one.name}</b>
                    <span>
                      € {one.price.toFixed(2)}, {one.mm} mm
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="pile-side">
              <ol className="pile" aria-label="Your sandwich, from the top down">
                <li className="layer" data-filling="bread">
                  <span>Rye</span>
                </li>
                {inside.map((one) => (
                  <li className="layer" key={one.key} data-filling={one.id} style={{ "--mm": one.mm } as CSSProperties}>
                    <button type="button" aria-label={`Take out ${one.name}`} onClick={() => drop(one.key)}>
                      {one.free ? `${one.name} (free)` : one.name}
                    </button>
                  </li>
                ))}
                <li className="layer" data-filling="bread">
                  <span>Rye</span>
                </li>
              </ol>
              <dl className="scales" aria-live="polite" data-shove="">
                <div>
                  <dt>Height</dt>
                  <dd>{measure}</dd>
                </div>
                <div>
                  <dt>Weight</dt>
                  <dd>{weight} g</dd>
                </div>
                <div>
                  <dt>Price</dt>
                  <dd>€ {price.toFixed(2)}</dd>
                </div>
                <div className="verdict">
                  <dt>Verdict</dt>
                  <dd>{full ? "It will not take another." : verdict(height)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="rules" id="rules" aria-labelledby="title-rules">
          <h2 className="title" id="title-rules">
            House rules
          </h2>
          <ol className="stairs" data-shove="">
            {rules.map(([rule, reply], at) => (
              <li className="rule" key={rule} data-thud="">
                <h3>{rule}</h3>
                <button className="button button-quiet" type="button" aria-pressed={argued.includes(at)} onClick={() => setArgued((now) => (now.includes(at) ? now.filter((one) => one !== at) : [...now, at]))}>
                  Argue<span className="visually-hidden"> with rule {at + 1}</span>
                </button>
                <p className="reply" role="status">
                  {argued.includes(at) && (
                    <>
                      <strong>No.</strong> {reply}
                    </>
                  )}
                </p>
              </li>
            ))}
          </ol>
          <div className="dare">
            <button
              className="big-red"
              type="button"
              data-quake=""
              onClick={() => {
                setPushes(pushes + 1);
                if (pushes === 2 && !full) add("pickle", true); // it gives in once
              }}
            >
              {pushes ? shouts[Math.min(pushes, shouts.length - 1)] : shouts[0]}
            </button>
            <p className="count" role="status">
              {pushes > 0 && `Pushed ${pushes} ${pushes === 1 ? "time" : "times"}.`}
            </p>
          </div>
        </section>

        <section className="order" id="order" aria-labelledby="title-order">
          <h2 className="title" id="title-order">
            Shout your order
          </h2>
          <form
            className="shout"
            onSubmit={(event) => {
              event.preventDefault();
              setAnswer(`Heard. ${name.trim() || "Stranger"}, ${time}: ${measure}, € ${price.toFixed(2)}. Bring both hands.`);
            }}
          >
            <div className="field field-input">
              <label className="field-label" htmlFor="name">
                Name
              </label>
              <input className="input" id="name" name="name" autoComplete="off" placeholder="Loud Sam" value={name} onChange={(event) => (setName(event.target.value), setAnswer(""))} />
            </div>
            <div className="field field-select">
              <label className="field-label" htmlFor="time">
                Pick it up at
              </label>
              <select className="select" id="time" value={time} onChange={(event) => (setTime(event.target.value), setAnswer(""))}>
                {times.map((one) => (
                  <option key={one}>{one}</option>
                ))}
              </select>
            </div>
            <button className="button button-primary" type="submit">
              Shout it
            </button>
            <p className="heard" role="status">
              {answer}
            </p>
          </form>
        </section>
      </main>

      <footer className="floor">
        <p className="floor-words">
          <span>Doorstop counter, under the railway arches.</span>
          <a className="link" href="#top">
            Back to the top
          </a>
        </p>
        <p className="colossus" aria-hidden="true">
          Doorstop
        </p>
      </footer>
    </div>
  );
}
