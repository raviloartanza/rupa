"use client";

// The landing page of an invented pocket messenger, Plip, which has no keyboard: a message is
// drops of metal poured together. Nothing here is a panel. Round pools float down the page, the
// drops are tapped or carried into one another (motion.js draws the metal between them), a shell
// of clear plastic is picked, and the order knows which.

import { useState } from "react";

const still = (width: number) => `/stills/y2k-chrome/object-${width}.avif`;

const drops = ["hi", "miss you", "come out", "5 min", "home safe"];

const shells = [
  ["lime", "Lime jelly"],
  ["tangerine", "Tangerine"],
  ["clear", "Your colour"],
] as const;

const specs = [
  ["61 g", "in the hand"],
  ["9 days", "on one charge"],
  ["40", "friends, no more"],
  ["0", "feeds, ads, or cameras"],
];

/** What shows through the plastic: the coil, the chip, the cell, and two screws. */
function Inside() {
  return (
    <svg className="inside" data-drawing="" viewBox="0 0 100 130" aria-hidden="true">
      <path d="M22 78c0-9 14-9 14 0s-14 9-14 0m3 0c0-5 8-5 8 0s-8 5-8 0M36 78h14v14h28V78h-8M50 85H38v17h24" />
      <path d="M56 68h22v20H56zm4-5v5m7-5v5m7-5v5M60 88v5m7-5v5m7-5v5M32 102h36v14H32zm36 4h5v6h-5" />
      <circle cx="19" cy="56" r="3" />
      <circle cx="81" cy="56" r="3" />
    </svg>
  );
}

export function Landing() {
  const [poured, setPoured] = useState<string[]>([]);
  const [sent, setSent] = useState(0);
  const [shell, setShell] = useState<string>(shells[0][0]);
  const [name, setName] = useState("");
  const [answer, setAnswer] = useState("");

  const message = poured.join(", ");
  const pour = (word: string) => (setPoured((now) => (now.includes(word) ? now.filter((one) => one !== word) : [...now, word])), setSent(0));
  const pick = (id: string) => (setShell(id), setAnswer(""));
  const chosen = shells.find(([id]) => id === shell)![1];

  return (
    <div className="landing">
      <header className="dock" data-mirror="" id="top">
        <a className="brand" href="#top">
          <span className="bead" aria-hidden="true" />
          plip
        </a>
        <a className="link" href="#pour">
          Pour
        </a>
        <a className="link" href="#shells">
          Shells
        </a>
        <a className="button button-primary" href="#get">
          Get one
        </a>
      </header>

      <main>
        <section className="hero" aria-labelledby="title-hero">
          <div className="hero-words">
            <h1 className="display" id="title-hero" data-mirror="">
              Say it <br />
              in drops.
            </h1>
            <p className="lead">Plip is a pocket messenger with no keyboard. You pour drops together, and a friend feels them land.</p>
            <p className="actions">
              <a className="button button-primary" data-mirror="" data-sweep="" href="#pour">
                Pour a message
              </a>
              <a className="button" href="#shells">
                See the shells
              </a>
            </p>
          </div>
          <div className="orbit">
            <button className="stage" type="button" data-object="" aria-label="Splash the metal">
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 90vw, 34rem" />
            </button>
            <p className="hint">Come near it. Press to splash.</p>
          </div>
        </section>

        <section className="pour" id="pour" aria-labelledby="title-pour">
          <h2 className="title" id="title-pour">
            Pour a message
          </h2>
          <p className="lead">Tap a drop, or carry it into the middle. Tap it again to pull it out.</p>
          <div className="pool" data-pool="">
            <svg className="liquid" aria-hidden="true">
              <linearGradient id="liquid" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100%">
                <stop className="stop-shine" offset="0.05" />
                <stop className="stop-silver" offset="0.45" />
                <stop className="stop-shade" offset="0.66" />
                <stop className="stop-shine" offset="0.7" />
                <stop className="stop-silver" offset="0.92" />
                <stop className="stop-accent" offset="1" />
              </linearGradient>
              <path data-liquid="necks" />
              <path data-liquid="drops" />
            </svg>
            <p className="core" data-core="" role="status">
              {message || "Your plip is empty."}
            </p>
            {drops.map((word) => (
              <button className="drop" type="button" key={word} data-drop="" aria-pressed={poured.includes(word)} onClick={() => pour(word)}>
                {word}
              </button>
            ))}
          </div>
          <p className="actions">
            <button className="button button-primary" type="button" data-mirror="" data-sweep="" disabled={!poured.length} onClick={() => setSent(sent + 1)}>
              Send to Juno
            </button>
          </p>
          <p className="sent" role="status">
            {sent > 0 && message && `Sent to Juno: ${message}. Her Plip is wobbling.`}
          </p>
        </section>

        <section className="shells" id="shells" aria-labelledby="title-shells">
          <h2 className="title" id="title-shells">
            Pick your shell
          </h2>
          <ul className="casings">
            {shells.map(([id, label]) => (
              <li key={id}>
                <button className="casing" type="button" data-shell={id} data-mirror="" data-sweep="" aria-pressed={shell === id} onClick={() => pick(id)}>
                  <span className="screen" aria-hidden="true">
                    hi
                  </span>
                  <Inside />
                  <span className="casing-name">{label}</span>
                </button>
              </li>
            ))}
          </ul>
          <dl className="specs">
            {specs.map(([value, label]) => (
              <div key={label}>
                <dt>{value}</dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="get" id="get" aria-labelledby="title-get">
          <h2 className="title" id="title-get">
            Get a Plip
          </h2>
          <form
            className="well"
            onSubmit={(event) => {
              event.preventDefault();
              setAnswer(`Poured. ${name.trim() || "Stranger"}, your ${chosen === "Your colour" ? "own colour" : chosen.toLowerCase()} ships in April.`);
            }}
          >
            <div className="field field-input">
              <label className="field-label" htmlFor="name">
                Your name
              </label>
              <input className="input" id="name" name="name" autoComplete="off" value={name} onChange={(event) => (setName(event.target.value), setAnswer(""))} />
            </div>
            <div className="field field-select">
              <label className="field-label" htmlFor="shell">
                Shell
              </label>
              <select className="select" id="shell" value={shell} onChange={(event) => pick(event.target.value)}>
                {shells.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <button className="button button-primary" type="submit" data-mirror="" data-sweep="">
              Pour mine
            </button>
            <p className="poured" role="status">
              {answer}
            </p>
          </form>
        </section>
      </main>

      <footer className="puddle" data-mirror="">
        <p>Plip is poured in small batches above a laundrette on Dock Road. hello@plip.example</p>
        <a className="link" href="#top">
          Back up
        </a>
      </footer>
    </div>
  );
}
