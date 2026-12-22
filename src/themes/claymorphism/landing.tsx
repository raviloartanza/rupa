"use client";

// The landing page of an invented brand, Billow: pocket money for families. Composed for
// this theme alone, as loose, chunky pieces. What it does with its own content is here;
// how the pieces move is in motion.js.

import { useState, type CSSProperties } from "react";

const value = (name: string, amount: number) => ({ [name]: amount }) as CSSProperties;

const still = (width: number) => `/stills/claymorphism/object-${width}.avif`;

const jars = [
  { id: "spend", name: "Spend", amount: "$8.50", level: 0.34, text: "For the corner shop and the school fair." },
  { id: "save", name: "Save", amount: "$36.00", level: 0.72, text: "Bead by bead, toward the scooter." },
  { id: "give", name: "Give", amount: "$5.25", level: 0.48, text: "For the animal shelter, or a friend." },
];

const chores = [
  { name: "Make the bed", pay: 0.5, done: true },
  { name: "Feed the cat", pay: 2, done: true },
  { name: "Water the plants", pay: 1, done: false },
  { name: "Set the table", pay: 0.75, done: false },
  { name: "Walk the dog", pay: 2.5, done: false },
  { name: "Sort the socks", pay: 1.25, done: false },
];

const toEarn = 8;
const [bead, beads] = [3, 20]; // what a bead is worth, and how many reach the goal

export function Landing() {
  const [done, setDone] = useState<ReadonlySet<string>>(new Set(chores.filter((chore) => chore.done).map((chore) => chore.name)));
  const [saved, setSaved] = useState(36);
  const earned = chores.reduce((sum, chore) => sum + (done.has(chore.name) ? chore.pay : 0), 0);
  const toggle = (name: string) => setDone(new Set(done.has(name) ? [...done].filter((other) => other !== name) : [...done, name]));

  return (
    <div className="landing" id="top">
      <header className="site-nav">
        <a className="site-brand" href="#top">
          <span className="brand-mark" aria-hidden="true" />
          Billow
        </a>
        <nav aria-label="Main">
          <ul className="site-links">
            <li>
              <a className="link" href="#jars">
                Jars
              </a>
            </li>
            <li>
              <a className="link" href="#chores">
                Chores
              </a>
            </li>
            <li>
              <a className="link" href="#goal">
                Goals
              </a>
            </li>
          </ul>
        </nav>
        <a className="button button-primary" href="#start">
          Start a jar
        </a>
      </header>

      <main>
        <section className="hero" aria-labelledby="title-hero">
          <div className="hero-copy" data-enter>
            <h1 className="display" id="title-hero">
              Pocket money you can squish
            </h1>
            <p className="lead">
              Billow gives each child three soft jars: spend, save and give. Chores fill them, and they watch the level rise.
            </p>
            <div className="actions">
              <a className="button button-primary" href="#start">
                Start a family jar
              </a>
              <a className="button" href="#chores">
                Press a few chores
              </a>
            </div>
          </div>
          <div className="hero-stage" data-enter>
            <button className="stage" type="button" data-object aria-label="Press the cloud">
              {/* The object's own first frame, until the object runs. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img
                className="stage-still"
                src={still(960)}
                srcSet={`${still(480)} 480w, ${still(960)} 960w`}
                sizes="(min-width: 1024px) 38rem, 90vw"
                width={960}
                height={960}
                alt=""
              />
            </button>
            <p className="bubble bubble-one">
              <strong>+$2.00</strong> Fed the cat
            </p>
            <p className="bubble bubble-two">
              <strong>$36</strong> toward a scooter
            </p>
          </div>
        </section>

        <section className="jars" id="jars" aria-labelledby="title-jars">
          <div className="section-head" data-rise>
            <h2 className="title" id="title-jars">
              Three jars, one for each job
            </h2>
            <p className="lead">Every payment splits itself the way your family decides.</p>
          </div>
          <ul className="jar-row">
            {jars.map((jar) => (
              <li className="card jar" key={jar.id} data-jar={jar.id} data-rise>
                <div className="jar-glass" aria-hidden="true">
                  <span className="jar-fill" style={value("--value", jar.level)} />
                </div>
                <p className="amount jar-amount">{jar.amount}</p>
                <h3 className="heading">{jar.name}</h3>
                <p className="small">{jar.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="chores" id="chores" aria-labelledby="title-chores">
          <div className="section-head" data-rise>
            <h2 className="title" id="title-chores">
              Chores that pay when you press them
            </h2>
            <p className="lead">Press a chore when it is done. The jar fills on the spot, and a grown-up checks it on Friday.</p>
            <div className="card tally">
              <p className="small">Earned this week</p>
              <p className="amount tally-total">
                $<output>{earned.toFixed(2)}</output>
              </p>
              <span className="meter" aria-hidden="true">
                <span className="meter-fill" style={value("--value", Math.min(1, earned / toEarn))} />
              </span>
            </div>
          </div>
          <ul className="chip-pile">
            {chores.map((chore) => (
              <li key={chore.name} data-rise>
                <button className="chip" type="button" aria-pressed={done.has(chore.name)} onClick={() => toggle(chore.name)}>
                  <span className="chip-check" aria-hidden="true" />
                  <span className="chip-name">{chore.name}</span>
                  <span className="chip-pay">+${chore.pay.toFixed(2)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="goal" id="goal" aria-labelledby="title-goal">
          <div className="card goal-card" data-rise>
            <div className="section-head">
              <h2 className="title" id="title-goal">
                A scooter, bead by bead
              </h2>
              <p className="lead">Each bead is $3. Your child sees how far there is to go without doing any sums.</p>
            </div>
            <ol className="beads" aria-hidden="true">
              {Array.from({ length: beads }, (_, i) => (
                <li className="bead" key={i} data-filled={i < saved / bead || undefined} style={value("--i", i)} />
              ))}
            </ol>
            <div className="goal-foot">
              <p className="amount goal-amount">
                $<output>{saved}</output> of ${bead * beads}
              </p>
              <button className="button button-primary" type="button" disabled={saved >= bead * beads} onClick={() => setSaved(Math.min(bead * beads, saved + 6))}>
                Add $6 from this week
              </button>
            </div>
          </div>
        </section>

        <section className="close" id="start" aria-labelledby="title-start">
          <div className="card close-card" data-rise>
            <h2 className="display" id="title-start">
              Start with one jar
            </h2>
            <p className="lead">Add the other two when your child is ready.</p>
            <a className="button button-primary" href="#chores">
              Press your first chore
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <p>Billow. Pocket money for families.</p>
        <ul className="site-links">
          <li>
            <a className="link" href="#top">
              Back to top
            </a>
          </li>
          <li>
            <a className="link" href="#jars">
              Jars
            </a>
          </li>
          <li>
            <a className="link" href="#chores">
              Chores
            </a>
          </li>
        </ul>
      </footer>
    </div>
  );
}
