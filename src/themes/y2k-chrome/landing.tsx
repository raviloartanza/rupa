"use client";

// The landing page of an invented pocket messenger, Plip, which has no keyboard: a message is
// drops of metal poured together. Nothing here is a panel. Round pools float down the page, the
// drops are tapped or carried into one another (motion.js draws the metal between them), what is
// sent pinches off as a ball and flies away, a shell of clear plastic is picked, and the order
// knows which.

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

/** What shows through the plastic: the board, and on it the coil, the chip, the cell, and two screws. */
function Inside() {
  return (
    <svg className="inside" data-drawing="" viewBox="0 0 100 130" aria-hidden="true">
      <rect className="board" x="12" y="50" width="76" height="74" rx="16" />
      <path className="metal" d="M55 62h4v5h-4zm9 0h4v5h-4zm9 0h4v5h-4zM55 88h4v5h-4zm9 0h4v5h-4zm9 0h4v5h-4zM31 98h31a9.5 9.5 0 010 19H31a9.5 9.5 0 010-19zM71 103h6v9h-6zM15 56a4 4 0 108 0 4 4 0 10-8 0m62 0a4 4 0 108 0 4 4 0 10-8 0" />
      <path className="copper" fillRule="evenodd" d="M17 76a15 15 0 1030 0 15 15 0 10-30 0m5 0a10 10 0 1020 0 10 10 0 10-20 0m4 0a6 6 0 1012 0 6 6 0 10-12 0M36 98h9v19h-9z" />
      <rect className="black" x="52" y="66" width="28" height="23" rx="4" />
      <path className="black" d="M16 55h6v2h-6zm62 0h6v2h-6z" />
      <path className="shine" d="M30 101h33v3H30zM56 70h4v4h-4z" />
    </svg>
  );
}

export function Landing() {
  const [poured, setPoured] = useState<string[]>([]);
  const [flight, setFlight] = useState<{ id: number; words: string } | null>(null);
  const [sent, setSent] = useState("");
  const [shell, setShell] = useState<string>(shells[0][0]);
  const [name, setName] = useState("");
  const [answer, setAnswer] = useState("");

  const message = poured.join(", ");
  const pour = (word: string) => (setPoured((now) => (now.includes(word) ? now.filter((one) => one !== word) : [...now, word])), setSent(""));
  // What is sent leaves the pool as a ball of its own, and the pool is empty for the next.
  const send = () => (setFlight({ id: (flight?.id ?? 0) + 1, words: message }), setSent(message), setPoured([]));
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
            {flight && (
              <p className="flight" data-flight="" key={flight.id} aria-hidden="true" onAnimationEnd={(event) => event.animationName === "fly" && setFlight(null)}>
                {flight.words}
              </p>
            )}
            {drops.map((word) => (
              <button className="drop" type="button" key={word} data-drop="" aria-pressed={poured.includes(word)} onClick={() => pour(word)}>
                {word}
              </button>
            ))}
          </div>
          <p className="actions">
            <button className="button button-primary" type="button" data-mirror="" data-sweep="" disabled={!poured.length} onClick={send}>
              Send to Juno
            </button>
          </p>
          <p className="sent" role="status">
            {sent && `Sent to Juno: ${sent}. Her Plip is wobbling.`}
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
