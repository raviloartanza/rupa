"use client";

// The landing page of an invented late-night station, Halfway FM, built as a drive. One scene
// stands behind the whole page: sky, a sliced sun, a range drawn in light, a floor of lines and
// the posts going by. What the station has to say stands on signs and panels in front of it, and a
// dashboard rides along the foot of the screen. motion.js steers, drives, and sets the sun.

import { useState, type CSSProperties, type FormEvent } from "react";

const still = (width: number) => `/stills/synthwave/object-${width}.avif`;

/** The programmes, each at its frequency in tenths of a megahertz. */
const stations = [
  { at: 893, name: "Slow Lane", host: "Odile Ferran", hours: "9 to 11", words: "Soft records for the inside lane." },
  { at: 946, name: "Night Shift", host: "Mara Quist", hours: "11 to 1", words: "Synths, and long straights to hear them on." },
  { at: 999, name: "Last Call", host: "Teo Marsh", hours: "1 to 3", words: "Your voices, from lay-bys and kitchen tables." },
  { at: 1047, name: "First Light", host: "Noor Haddad", hours: "3 to 5", words: "Slower and brighter as the sky turns." },
];
const [LOW, HIGH] = [880, 1080]; // the ends of the dial
const REACH = 6; // how close the needle has to be for a programme to come through

/** What else is down the road: when, what, and what it is. */
const exits = [
  ["Every half hour", "Road report", "Closures, fog banks, and which all-night counter still has coffee on."],
  ["After midnight", "Calls from the cab", "Pull over and ring in. We play you back after the next record."],
  ["At four", "The quiet hour", "One long record and no talking, until the sky goes pale."],
];

const megahertz = (tenths: number) => (tenths / 10).toFixed(1);
const along = (tenths: number) => ({ "--at": (tenths - LOW) / (HIGH - LOW) }) as CSSProperties;
const numbered = (at: number) => ({ "--i": at }) as CSSProperties;

/** Everything behind the windscreen. It is scenery: nothing here is read out. */
const Road = () => (
  <div className="road" data-road="" data-turns="" aria-hidden="true">
    <div className="view">
      <div className="stars" />
      <div className="sun" />
      <svg className="hills" data-drawing="" viewBox="0 0 1200 160" preserveAspectRatio="none">
        <path d="M0 160 110 62l60 40 90-84 100 98 70-36 90 74 80 6h40l90-10 80-66 70 40L990 16l100 112 60-30 50 62" />
      </svg>
      <div className="floor">
        <div className="grid" />
      </div>
      <div className="posts">
        {[0, 1, 2, 3, 4, 5].map((at) => (
          <i key={at} style={numbered(at)} />
        ))}
      </div>
    </div>
  </div>
);

export function Landing() {
  const [khz, setKhz] = useState(946);
  const [sent, setSent] = useState({ flashes: 0, song: "", town: "" });
  const station = stations.find((one) => Math.abs(one.at - khz) <= REACH);

  function flash(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSent({ flashes: sent.flashes + 1, song: String(form.get("song")).trim(), town: String(form.get("town")).trim() });
  }

  return (
    <div className="landing" id="top">
      <Road />

      <header className="head">
        <a className="brand" href="#top">
          <svg className="mast" data-drawing="" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 10v11M8 21h8M7 13a5 5 0 0 1 0-8M17 5a5 5 0 0 1 0 8M11 9a1 1 0 1 0 2 0 1 1 0 1 0-2 0" />
          </svg>
          Halfway FM
        </a>
        <nav aria-label="Main">
          <ul>
            <li>
              <a className="way" href="#tuner">
                The dial
              </a>
            </li>
            <li>
              <a className="way" href="#exits">
                Down the road
              </a>
            </li>
            <li>
              <a className="way" href="#request">
                Request line
              </a>
            </li>
          </ul>
        </nav>
      </header>

      <main>
        <section className="drive" data-drag="">
          <h1 className="display">
            Still driving? <em>So are we.</em>
          </h1>
          <p className="lead">The late station for night shifts, long hauls, and anyone not home yet.</p>
          <p className="actions">
            <a className="button button-primary" href="#tuner">
              Find a programme
            </a>
            <a className="button" href="#request">
              Send a request
            </a>
          </p>
          <button className="stage" type="button" data-object="" data-post={sent.flashes || undefined} data-tune={station?.at} aria-label="Send a pulse out from the beacon">
            {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
            <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 70vw, 22rem" />
          </button>
          <p className="hint">Drag the road to turn. Scroll to drive.</p>
        </section>

        <section className="exits" id="exits" aria-labelledby="exits-title">
          <h2 className="title gantry" id="exits-title">
            Down the road
          </h2>
          <ul>
            {exits.map(([when, name, words]) => (
              <li className="sign" data-exit="" key={name}>
                <h3>{name}</h3>
                <p>{words}</p>
                <p className="when">{when}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="tuner" id="tuner" aria-labelledby="dial-title">
          <h2 className="title gantry" id="dial-title">
            The dial
          </h2>
          <div className="radio">
            <div className="scale" style={along(khz)}>
              <ol aria-hidden="true">
                {stations.map((one) => (
                  <li key={one.at} style={along(one.at)}>
                    {megahertz(one.at)}
                  </li>
                ))}
              </ol>
              <span className="needle" aria-hidden="true" />
              <input className="dial" type="range" min={LOW} max={HIGH} value={khz} aria-label="Frequency" aria-valuetext={`${megahertz(khz)}, ${station?.name ?? "static"}`} onChange={(event) => setKhz(Number(event.target.value))} />
            </div>
            <div className="bars" data-on={station ? "" : undefined} aria-hidden="true">
              {[5, 8, 4, 10, 6, 9, 3, 7, 5, 8, 4, 6].map((height, at) => (
                <span key={at} style={{ "--i": at, "--h": height / 10 } as CSSProperties} />
              ))}
            </div>
            <p className="readout" role="status">
              <b>{megahertz(khz)}</b>
              {station ? ` ${station.name} with ${station.host}, ${station.hours}. ${station.words}` : " Only static out here. Turn a little further."}
            </p>
            <div className="presets" role="group" aria-label="Presets">
              {stations.map((one) => (
                <button className="preset" type="button" key={one.at} aria-pressed={station === one} onClick={() => setKhz(one.at)}>
                  <b>{megahertz(one.at)}</b> {one.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="request" id="request" aria-labelledby="request-title">
          <div className="beams" key={sent.flashes} data-flash={sent.flashes || undefined} aria-hidden="true" />
          <form className="ask" onSubmit={flash}>
            <h2 className="title" id="request-title">
              Request line
            </h2>
            <p>Nobody is alone on a night road. Name a record, say where you are, and flash your lights.</p>
            <label className="field">
              <span className="field-label">Song</span>
              <input className="input" name="song" required autoComplete="off" />
            </label>
            <label className="field">
              <span className="field-label">Where are you?</span>
              <input className="input" name="town" required autoComplete="address-level2" />
            </label>
            <button className="button button-primary" type="submit">
              Flash your headlights
            </button>
            <p className="answer" role="status">
              {sent.flashes > 0 && `We saw you, ${sent.town}. “${sent.song}” goes on after the road report.`}
            </p>
          </form>
        </section>
      </main>

      <footer className="dawn" data-dawn="">
        <p className="lead">Sign-off is at five. The road keeps going.</p>
        <p>Halfway FM, upstairs at the Amber Street bus depot. studio@halfway.example</p>
        <a className="link" href="#top">
          Back to the on-ramp
        </a>
      </footer>

      <div className="dash" role="group" aria-label="Dashboard">
        <p className="gauge">
          <span className="readmark">Speed</span>
          <b data-speed="">55</b> km/h
        </p>
        <p className="gauge">
          <span className="readmark">Driven</span>
          <b data-km="">0.0</b> km
        </p>
        <p className="gauge">
          <span className="readmark">On air</span>
          <b data-radio="">{station?.name ?? "static"}</b>
        </p>
        <label className="wheel">
          <svg data-drawing="" data-turns="" viewBox="0 0 48 48" aria-hidden="true">
            <path d="M24 4a20 20 0 1 0 .1 0M5 21h13M30 21h13M24 30v14M24 18a6 6 0 1 0 .1 0" />
          </svg>
          <span className="visually-hidden">Steer</span>
          <input type="range" data-steer="" min={-100} max={100} defaultValue={0} />
        </label>
      </div>
    </div>
  );
}
