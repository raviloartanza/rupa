"use client";

// The landing page of an invented club that watches the sky from the top of a car park, Level Six.
// The page is one printed job: a headline struck by both drums, a planet printed over a sun and a
// sea of stripes, the winter's nights as big numbers with a shape run over each, a press where the
// visitor pulls a night's poster drum by drum, a ticket that prints as it is asked for, and a two-ink
// colophon. One night is chosen at a time, and the programme, the press, and the ticket all print it. The drums are moved by motion.js;
// what a press means is here.

import { useState, type CSSProperties } from "react";

const still = (width: number) => `/stills/risograph/object-${width}.avif`;

const nights = [
  { day: "02", shape: "slash", sky: "meteors", word: "Meteors", title: "Quadrantid meteors", text: "Lie back and count the streaks. They are best late, so we stay late.", time: "22:00" },
  { day: "09", shape: "ring", sky: "jupiter", word: "Jupiter", title: "Jupiter and its moons", text: "Four dots in a row through the long tube. They move while you watch.", time: "20:30" },
  { day: "16", shape: "half", sky: "moon", word: "Half Moon", title: "Half a Moon", text: "The shadow line is sharp tonight, and every crater stands up out of it.", time: "20:00" },
  { day: "23", shape: "arch", sky: "orion", word: "Orion", title: "Orion's nursery", text: "A grey smudge below the belt, where new stars are being made.", time: "20:30" },
];

/** A heading as both drums print it: the second ink is the text, the first is laid over it. */
function Struck({ children, as: Tag = "h2", className, id }: { children: string; as?: "h1" | "h2"; className: string; id?: string }) {
  return (
    <Tag className={`${className} struck`} id={id} data-ink={children}>
      {children}
    </Tag>
  );
}

export function Landing() {
  const [picked, setPicked] = useState(false);
  const [drums, setDrums] = useState({ one: true, two: true });
  const [slip, setSlip] = useState(5);
  const [pulls, setPulls] = useState(0);
  const [name, setName] = useState("");
  const [night, setNight] = useState(nights[1].day);
  const [answer, setAnswer] = useState("");

  const chosen = nights.find((one) => one.day === night)!;
  const choose = (day: string) => {
    setNight(day);
    setPicked(true);
    setAnswer("");
  };

  return (
    <div className="landing">
      <header className="masthead" id="top">
        <a className="wordmark struck" href="#top" data-ink="Level Six">
          Level Six
        </a>
        <p>sky club</p>
        <nav aria-label="On this sheet">
          <a className="link" href="#winter">
            This winter
          </a>
          <a className="link" href="#press">
            Print a poster
          </a>
          <a className="link" href="#come">
            Come up
          </a>
        </nav>
        <span className="mark" aria-hidden="true" />
      </header>

      <main>
        <section className="hero" aria-labelledby="title-hero">
          <div className="hero-words">
            <Struck as="h1" className="display" id="title-hero">
              Look up from level six.
            </Struck>
            <p className="lead">Every Saturday we set up telescopes on the top floor of the Cotton Street car park. Bring a blanket. We bring the sky.</p>
            <p className="actions">
              <a className="button button-primary" href="#come">
                Save me a chair
              </a>
              <a className="button" href="#press">
                Print a poster
              </a>
            </p>
            <p className="when">Saturdays after dark. Free. Sixth floor, by the lift.</p>
          </div>

          <div className="art">
            <span className="sun" aria-hidden="true" />
            <span className="sea" aria-hidden="true" />
            <button className="stage" type="button" data-object="" aria-label="Print the planet again">
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 90vw, 36rem" />
            </button>
          </div>
          <span className="proof" aria-hidden="true" />
        </section>

        <section className="winter" id="winter" aria-labelledby="title-winter">
          <Struck className="title" id="title-winter">
            Overhead this January
          </Struck>
          <ol className="nights">
            {nights.map((one) => (
              <li className="night" key={one.day} data-shape={one.shape} data-print="">
                <p className="date">{one.day}</p>
                <h3>{one.title}</h3>
                <p>{one.text}</p>
                <p className="when">Saturday, {one.time}</p>
                <button
                  className="chip"
                  type="button"
                  aria-pressed={night === one.day}
                  onClick={() => {
                    choose(one.day);
                    // To the sheet itself, which lies under the keys on a narrow screen; the keyboard goes too.
                    const press = document.getElementById("press")!;
                    press.focus({ preventScroll: true });
                    press.querySelector(".sheet")!.scrollIntoView({ block: "center" });
                  }}
                >
                  Print {one.day} January
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className="press" id="press" tabIndex={-1} aria-labelledby="title-press">
          <div className="press-words" data-print="">
            <Struck className="title" id="title-press">
              Pull your own poster
            </Struck>
            <p>Two drums, two inks. Run both and a third colour turns up where they cross.</p>
            <fieldset className="chips">
              <legend>Which night?</legend>
              {nights.map((one) => (
                <button className="chip" type="button" key={one.day} aria-pressed={night === one.day} onClick={() => choose(one.day)}>
                  {one.word}
                </button>
              ))}
            </fieldset>
            <fieldset className="chips">
              <legend>Drums on the press</legend>
              {(["one", "two"] as const).map((drum) => (
                <button className="chip drum-key" type="button" key={drum} data-drum={drum} aria-pressed={drums[drum]} onClick={() => setDrums((now) => ({ ...now, [drum]: !now[drum] }))}>
                  Drum {drum}
                </button>
              ))}
            </fieldset>
            <label className="slip">
              Slip between the drums: <span>{slip}</span>
              <input className="range" type="range" min={0} max={24} value={slip} onChange={(event) => setSlip(Number(event.target.value))} />
            </label>
            <p className="pull">
              <button className="button button-primary" type="button" onClick={() => setPulls(pulls + 1)}>
                Pull a print
              </button>
              <span role="status">{!drums.one && !drums.two ? "Both drums are off. The paper stays blank." : pulls > 0 && `Print ${pulls} of 50.`}</span>
            </p>
          </div>
          {/* A new key puts a new sheet through, so both drums print it again. */}
          <div className="sheet" key={`${night}-${pulls}`} data-sky={chosen.sky} data-pulled={picked || pulls > 0 || undefined} style={{ "--off": slip } as CSSProperties} role="img" aria-label={`Poster: ${chosen.word}, ${[drums.one && "drum one", drums.two && "drum two"].filter(Boolean).join(" and ") || "blank"}`}>
            {(["one", "two"] as const).map((drum) => (
              <span className="run" key={drum} data-drum={drum} hidden={!drums[drum]}>
                <span className="form" />
                <span className="base" />
                <b>
                  {drum === "one" ? chosen.word : "Level Six"}
                  {drum === "two" && (
                    <small>
                      {chosen.day} January, {chosen.time}
                    </small>
                  )}
                </b>
              </span>
            ))}
          </div>
        </section>

        <section className="come" id="come" aria-labelledby="title-come" data-print="">
          <Struck className="title" id="title-come">
            Bring a blanket. We bring the telescopes.
          </Struck>
          <form
            className="rsvp"
            onSubmit={(event) => {
              event.preventDefault();
              setAnswer(`Saved, ${name.trim() || "stargazer"}: Saturday ${chosen.day} January, ${chosen.time}. Take the lift to six.`);
            }}
          >
            <div className="field field-input">
              <label className="field-label" htmlFor="name">
                Your name
              </label>
              <input className="input" id="name" name="name" autoComplete="off" maxLength={24} value={name} onChange={(event) => (setName(event.target.value), setAnswer(""))} />
            </div>
            <div className="field field-select">
              <label className="field-label" htmlFor="night">
                Which Saturday
              </label>
              <select className="select" id="night" value={night} onChange={(event) => (setNight(event.target.value), setAnswer(""))}>
                {nights.map((one) => (
                  <option key={one.day} value={one.day}>
                    {one.day} January, {one.title}
                  </option>
                ))}
              </select>
            </div>
            <button className="button button-primary" type="submit">
              Save my chair
            </button>
            <p className="answer" role="status">
              {answer}
            </p>
          </form>
          {/* The ticket prints as the form is filled in. It says nothing the form does not. */}
          <div className="stub" data-shape={chosen.shape} aria-hidden="true">
            <b className="date">
              {chosen.day}
            </b>
            <p className="holder struck" data-ink={name.trim() || "Stargazer"}>
              {name.trim() || "Stargazer"}
            </p>
            <p className="when">
              {chosen.title}, {chosen.time}
            </p>
          </div>
        </section>
      </main>

      <footer className="colophon">
        <span className="venn venn-big" aria-hidden="true" />
        <p>
          Printed in two inks. Where they meet, a third.
          <br />
          Level Six Sky Club, Cotton Street car park. hello@levelsix.example
        </p>
        <a className="link" href="#top">
          Back to the top
        </a>
      </footer>
    </div>
  );
}
