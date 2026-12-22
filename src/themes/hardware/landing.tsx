"use client";

// The landing page of an invented brand, Marl, and its kiln controller K-4. The page is a
// rack: panels screwed one under another between two rails. A masthead with a power lamp, a
// hero with the one large knob (the object), a program panel whose three knobs redraw the
// firing curve, a monitor with a needle and lamps that runs a firing, a log that sets the
// knobs back to an old firing, and a nameplate with the price. motion.js turns the knobs and
// powers the panels on; what a knob means is here.

import { useEffect, useState, type CSSProperties } from "react";

const still = (width: number) => `/stills/hardware/object-${width}.avif`;

/** Degrees Celsius, degrees an hour, and minutes: what a firing is made of. */
type Program = { peak: number; ramp: number; hold: number; cool: number };

const knobs = {
  peak: { name: "Peak temperature", label: "Peak", unit: "°C", min: 600, max: 1300, step: 10 },
  ramp: { name: "Ramp", label: "Ramp", unit: "°C/h", min: 50, max: 250, step: 10 },
  hold: { name: "Hold", label: "Hold", unit: "min", min: 0, max: 60, step: 5 },
  cool: { name: "Cool", label: "Cool", unit: "°C/h", min: 50, max: 200, step: 10 },
};
type Setting = keyof typeof knobs;

const presets = [
  { name: "Bisque", peak: 1000, ramp: 100, hold: 10, cool: 120 },
  { name: "Glaze", peak: 1240, ramp: 150, hold: 15, cool: 100 },
  { name: "Porcelain", peak: 1280, ramp: 120, hold: 30, cool: 80 },
];

const log = [
  { day: "19 December", name: "Glaze", program: presets[1] },
  { day: "12 December", name: "Porcelain", program: presets[2] },
  { day: "5 December", name: "Bisque", program: presets[0] },
  { day: "28 November", name: "Test tiles", program: { peak: 1180, ramp: 180, hold: 5, cool: 150 } },
];

/** Room temperature, where every firing starts and ends, and the top of the scales. */
const ROOM = 20;
const TOP = 1300;
/** How long the monitor takes to run a whole firing, in milliseconds. */
const RUN = 12000;

/** The three legs of a firing, in hours. */
const legs = ({ peak, ramp, hold, cool }: Program) => {
  const [up, soak, down] = [(peak - ROOM) / ramp, hold / 60, (peak - ROOM) / cool];
  return { up, soak, down, all: up + soak + down };
};

/** Where the kiln is at a share of the whole firing. */
function reading(program: Program, share: number) {
  const { up, soak, all } = legs(program);
  const hours = share * all;
  if (share >= 1) return { heat: ROOM, phase: "Done", hours: all };
  if (hours < up) return { heat: Math.round(ROOM + program.ramp * hours), phase: "Heating", hours };
  if (hours < up + soak) return { heat: program.peak, phase: "Holding", hours };
  return { heat: Math.round(Math.max(ROOM, program.peak - program.cool * (hours - up - soak))), phase: "Cooling", hours };
}

const clock = (hours: number) => `${Math.floor(hours)} h ${String(Math.round((hours % 1) * 60) % 60).padStart(2, "0")}`;

/** The curve of a firing, in a box of 100 by 100. */
function curve(program: Program) {
  const { up, soak, all } = legs(program);
  const [base, top] = [100 - (ROOM / TOP) * 100, 100 - (program.peak / TOP) * 100];
  return `M0 ${base} L${(up / all) * 100} ${top} L${((up + soak) / all) * 100} ${top} L100 ${base}`;
}

const lamps = (phase: string) => [
  ["Top element", phase === "Heating" || phase === "Holding"],
  ["Bottom element", phase === "Heating" || phase === "Holding"],
  ["Door locked", phase === "Heating" || phase === "Holding" || phase === "Cooling"],
  ["Cooling", phase === "Cooling"],
] as const;

const turned = (share: number) => ({ "--turn": Number(share.toFixed(4)) }) as CSSProperties;

/** A knob, its name, its readout, and a key to each side; the hero's holds the object. */
function Knob({ id, value, onChange, hero }: { id: Setting; value: number; onChange: (value: number) => void; hero?: boolean }) {
  const knob = knobs[id];
  const share = (value - knob.min) / (knob.max - knob.min);
  return (
    <div className="control" data-control={id}>
      <label className="knob" data-knob="" style={turned(share)}>
        <span className="knob-face">
          {hero ? (
            <span className="stage" data-object="" data-turn={share}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 72vw, 26rem" />
            </span>
          ) : (
            <span className="knob-cap" />
          )}
          <input className="knob-input" type="range" aria-label={knob.name} aria-valuetext={`${value} ${knob.unit}`} min={knob.min} max={knob.max} step={knob.step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
        </span>
        <span className="engraved">{knob.label}</span>
      </label>
      <div className="knob-row">
        <button className="key" type="button" data-step="-1" aria-label={`${knob.name} down`}>
          −
        </button>
        <output className="readout">
          {value} <small>{knob.unit}</small>
        </output>
        <button className="key" type="button" data-step="1" aria-label={`${knob.name} up`}>
          +
        </button>
      </div>
    </div>
  );
}

export function Landing() {
  const [program, setProgram] = useState<Program>(presets[1]);
  const [share, setShare] = useState<number | null>(null); // how far the running firing is
  const [vent, setVent] = useState(false);
  const [answer, setAnswer] = useState("");

  const running = share !== null && share < 1;
  useEffect(() => {
    if (!running) return;
    const from = performance.now() - (share ?? 0) * RUN;
    const timer = setInterval(() => setShare(Math.min(1, (performance.now() - from) / RUN)), 100);
    return () => clearInterval(timer);
    // The clock starts once a run, not at every reading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const set = (id: Setting) => (value: number) => setProgram((now) => ({ ...now, [id]: value }));
  const recall = (next: Program) => setProgram({ peak: next.peak, ramp: next.ramp, hold: next.hold, cool: next.cool });
  const matches = (other: Program) => (Object.keys(knobs) as Setting[]).every((id) => program[id] === other[id]);
  // Under reduced motion a firing is shown at its end at once.
  const run = () => setShare(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0);

  const now = share === null ? { heat: ROOM, phase: "Ready", hours: 0 } : reading(program, share);
  const whole = legs(program).all;

  return (
    <div className="landing">
      <header className="unit masthead">
        <a className="badge" href="#top">
          Marl <small>K-4</small>
        </a>
        <span className="power">
          <span className="lamp" data-on="" aria-hidden="true" />
          Power
        </span>
        <nav aria-label="Panels">
          {["Program", "Monitor", "Log", "Order"].map((panel) => (
            <a className="key" key={panel} href={`#${panel.toLowerCase()}`}>
              {panel}
            </a>
          ))}
        </nav>
      </header>

      <main id="top">
        <section className="unit hero" aria-labelledby="title-hero">
          <div className="hero-text">
            <h1 className="display" id="title-hero">
              Fire it the way you meant to.
            </h1>
            <p className="lead">The K-4 is a kiln controller with four knobs. They set a firing from a cold kiln to the last degree of cooling: no menus, no app, no account.</p>
            <p className="actions">
              <a className="button button-primary" href="#program">
                Set a firing
              </a>
              <a className="button" href="#order">
                Order a K-4
              </a>
            </p>
          </div>
          <div className="well">
            <Knob id="peak" value={program.peak} onChange={set("peak")} hero />
          </div>
        </section>

        <section className="unit" id="program" aria-labelledby="title-program">
          <div className="unit-head">
            <h2 className="title" id="title-program">
              Program
            </h2>
            <p>Turn a knob and the curve takes its new shape.</p>
          </div>
          <div className="bench">
            <figure className="glass curve">
              <span className="plot">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`Firing curve: up to ${program.peak} °C and down again in ${clock(whole)}`}>
                  <path className="trace" d={curve(program)} />
                </svg>
                {running && <span className="cursor" style={{ left: `${share * 100}%` }} aria-hidden="true" />}
              </span>
              <figcaption>
                <span>
                  Peak <b>{program.peak} °C</b>
                </span>
                <span>
                  Whole firing <b>{clock(whole)}</b>
                </span>
              </figcaption>
            </figure>
            <div className="knob-bank">
              {(["ramp", "hold", "cool"] as const).map((id) => (
                <Knob key={id} id={id} value={program[id]} onChange={set(id)} />
              ))}
            </div>
          </div>
          <div className="keys">
            <div className="presets" role="group" aria-label="Presets">
              {presets.map((preset) => (
                <button className="key preset" type="button" key={preset.name} aria-pressed={matches(preset)} onClick={() => recall(preset)}>
                  {preset.name}
                </button>
              ))}
            </div>
            <label className="switch vent">
              <input className="switch-input" type="checkbox" role="switch" checked={vent} onChange={(event) => setVent(event.target.checked)} />
              <span className="switch-track" aria-hidden="true" />
              <span>Vent open on the way up</span>
            </label>
          </div>
        </section>

        <section className="unit" id="monitor" aria-labelledby="title-monitor">
          <div className="unit-head">
            <h2 className="title" id="title-monitor">
              Monitor
            </h2>
            <p>A whole firing, in twelve seconds.</p>
          </div>
          <div className="bench">
            <div className="gauge">
              <div className="meter" role="img" aria-label={`Kiln at ${now.heat} °C`} style={{ "--level": Number((now.heat / TOP).toFixed(4)) } as CSSProperties}>
                <span className="needle" />
              </div>
              <p className="scale" aria-hidden="true">
                <span>0</span>
                <span>650</span>
                <span>1300</span>
              </p>
            </div>
            <div className="console">
              <p className="glass screen">
                <output className="readout big">{now.heat} °C</output>
                <span className="run-state">
                  {now.phase}, {clock(now.hours)} of {clock(whole)}
                </span>
              </p>
              <ul className="lamps">
                {lamps(now.phase).map(([name, lit]) => (
                  <li key={name}>
                    <span className="lamp" data-on={lit ? "" : undefined} aria-hidden="true" />
                    {name}
                    <span className="visually-hidden">{lit ? " on" : " off"}</span>
                  </li>
                ))}
              </ul>
              <p className="actions">
                <button className="button button-primary" type="button" onClick={run} disabled={running}>
                  Run a firing
                </button>
                <button className="button" type="button" onClick={() => setShare(null)} disabled={share === null}>
                  Stop
                </button>
              </p>
            </div>
          </div>
        </section>

        <section className="unit" id="log" aria-labelledby="title-log">
          <div className="unit-head">
            <h2 className="title" id="title-log">
              Log
            </h2>
            <p>Every firing is kept. Recall one and the knobs go back to it.</p>
          </div>
          <div className="glass table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">Program</th>
                  <th scope="col" className="cell-figure">
                    Peak
                  </th>
                  <th scope="col" className="cell-figure">
                    Took
                  </th>
                  <th scope="col">
                    <span className="visually-hidden">Recall</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {log.map((entry) => (
                  <tr key={entry.day} data-selected={matches(entry.program) || undefined}>
                    <td data-label="Day">{entry.day}</td>
                    <td data-label="Program">{entry.name}</td>
                    <td data-label="Peak" className="cell-figure">
                      {entry.program.peak} °C
                    </td>
                    <td data-label="Took" className="cell-figure">
                      {clock(legs(entry.program).all)}
                    </td>
                    <td>
                      <button className="key" type="button" aria-label={`Recall the firing of ${entry.day}`} onClick={() => recall(entry.program)}>
                        Recall
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="unit nameplate" id="order" aria-labelledby="title-order">
          <div className="unit-head">
            <h2 className="title" id="title-order">
              Nameplate
            </h2>
            <p>Made to sit beside the kiln for twenty years.</p>
          </div>
          <dl className="plate">
            {[
              ["Model", "K-4"],
              ["Range", "to 1300 °C"],
              ["Supply", "230 V, 16 A"],
              ["Sensor", "Type K and type S"],
              ["Case", "Folded aluminium, 1.5 mm"],
              ["Warranty", "Five years"],
            ].map(([term, value]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="price">
            <p className="readout big">€ 340</p>
            <p>Sensor and mounting screws in the box.</p>
            <button className="button button-primary" type="button" onClick={() => setAnswer("Reserved: one K-4, sent in March. Write to bench@marl.example to confirm.")}>
              Reserve a K-4
            </button>
            <p className="reserve-answer" role="status">
              {answer}
            </p>
          </div>
          <span className="vents" aria-hidden="true" />
        </section>
      </main>

      <footer className="unit site-footer">
        <p className="engraved">Marl instruments, serial 000318</p>
        <a className="link" href="#top">
          Back to the top
        </a>
      </footer>
    </div>
  );
}
