// The landing page of an invented brand, Billow: pocket money for families. Composed for
// this theme alone, as loose, chunky pieces. motion.js makes its chores, beads, and
// stepper work through the data- attributes, so the page holds no state of its own.

import type { CSSProperties } from "react";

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

export function Landing() {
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
            <li>
              <a className="link" href="#grown-ups">
                Grown-ups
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
            <span className="coin coin-one" aria-hidden="true">
              $
            </span>
            <span className="coin coin-two" aria-hidden="true">
              $
            </span>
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
                <p className="jar-amount">{jar.amount}</p>
                <h3 className="heading">{jar.name}</h3>
                <p className="small">{jar.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="chores" id="chores" aria-labelledby="title-chores" data-tally data-goal="8">
          <div className="section-head" data-rise>
            <h2 className="title" id="title-chores">
              Chores that pay when you press them
            </h2>
            <p className="lead">Press a chore when it is done. The jar fills on the spot, and a grown-up checks it on Friday.</p>
            <div className="card tally">
              <p className="small">Earned this week</p>
              <p className="tally-total">
                $<output data-total>2.50</output>
              </p>
              <span className="meter" aria-hidden="true">
                <span className="meter-fill" data-meter style={value("--value", 0.3125)} />
              </span>
            </div>
          </div>
          <ul className="chip-pile">
            {chores.map((chore) => (
              <li key={chore.name} data-rise>
                <button className="chip" type="button" aria-pressed={chore.done} data-add={chore.pay}>
                  <span className="chip-check" aria-hidden="true" />
                  <span className="chip-name">{chore.name}</span>
                  <span className="chip-pay">+${chore.pay.toFixed(2)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="goal" id="goal" aria-labelledby="title-goal">
          <div className="card goal-card" data-beads data-worth="3" data-rise>
            <div className="section-head">
              <h2 className="title" id="title-goal">
                A scooter, bead by bead
              </h2>
              <p className="lead">Each bead is $3. Your child sees how far there is to go without doing any sums.</p>
            </div>
            <ol className="beads" aria-hidden="true">
              {Array.from({ length: 20 }, (_, i) => (
                <li className="bead" key={i} data-filled={i < 12 || undefined} style={value("--i", i)} />
              ))}
            </ol>
            <div className="goal-foot">
              <p className="goal-amount">
                $<output data-bead-total>36</output> of $60
              </p>
              <button className="button button-primary" type="button" data-bead-add="6">
                Add $6 from this week
              </button>
            </div>
          </div>
        </section>

        <section className="grown-ups" id="grown-ups" aria-labelledby="title-grown-ups">
          <div className="section-head" data-rise>
            <h2 className="title" id="title-grown-ups">
              Grown-ups keep the lid
            </h2>
            <p className="lead">You set the rules once, and the jars follow them.</p>
          </div>
          <div className="rules">
            <div className="card rule" data-rise>
              <h3 className="heading">Pay day</h3>
              <p className="small">Allowance lands every Friday at four.</p>
              <label className="switch">
                <input className="switch-input" type="checkbox" role="switch" defaultChecked />
                <span className="switch-track" aria-hidden="true" />
                <span>Pay on Fridays</span>
              </label>
            </div>
            <div className="card rule" data-rise>
              <h3 className="heading">Spending</h3>
              <p className="small">A tap on your phone says yes or not yet.</p>
              <label className="switch">
                <input className="switch-input" type="checkbox" role="switch" defaultChecked />
                <span className="switch-track" aria-hidden="true" />
                <span>Ask before spending</span>
              </label>
            </div>
            <div className="card rule" data-rise>
              <h3 className="heading">Weekly allowance</h3>
              <p className="small">Change it any time; it starts next Friday.</p>
              <div className="stepper">
                <button className="button" type="button" data-step="-1" aria-label="One dollar less">
                  −
                </button>
                <p className="stepper-amount">
                  $<output data-min="1" data-max="50">8</output>
                </p>
                <button className="button" type="button" data-step="1" aria-label="One dollar more">
                  +
                </button>
              </div>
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
