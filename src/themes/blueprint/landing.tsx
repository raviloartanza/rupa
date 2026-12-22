"use client";

// The landing page of an invented shop that cuts gears nobody sells any more, Quillon. The
// whole page is one drawing sheet: a ruled frame with its zone marks, views with their names
// under them, a parts list keyed to the balloons of the object, the work told as a chain of
// dimensions in days, a gear the visitor sizes, and a title block to end it. The dimension
// lines that measure the page are in motion.js; what a press means is here.

import { useState, type CSSProperties } from "react";

import { Gear, sizes } from "./gear";

const still = (width: number) => `/stills/blueprint/object-${width}.avif`;

const views = [
  ["assembly", "A", "Assembly"],
  ["method", "B", "Method"],
  ["size", "C", "Size it"],
  ["request", "D", "Request"],
];

/** The parts of the object, in the order of its balloons. */
const parts = [
  ["Spur gear, 32 teeth", 1, "Bronze"],
  ["Pinion, 12 teeth", 1, "Steel"],
  ["Shaft, 16 mm", 1, "Steel"],
  ["Parallel key", 1, "Steel"],
  ["Collar", 2, "Brass"],
] as const;

/** Each leg of the work, as long on the page as it is in days. */
const legs = [
  { days: 2, title: "It arrives", text: "Post us the broken gear, or what is left of it. We measure every tooth, the bore, and the keyway." },
  { days: 3, title: "We draw it", text: "You get the drawing before any metal is touched. Change a figure, or approve it." },
  { days: 7, title: "We cut it", text: "Turned, hobbed, and hardened in our own shop, then checked against the drawing and posted." },
];

const PITCHES = [1, 1.5, 2, 3];
const metals = { Steel: 1, Bronze: 1.35, Brass: 1.2 };
type Metal = keyof typeof metals;

export function Landing() {
  const [teeth, setTeeth] = useState(24);
  const [pitch, setPitch] = useState(2);
  const [metal, setMetal] = useState<Metal>("Bronze");
  const [sent, setSent] = useState("");

  const real = sizes(teeth, pitch);
  const price = Math.round((45 + teeth * pitch * 1.4) * metals[metal]);
  const change = <T,>(set: (value: T) => void) => (value: T) => (set(value), setSent(""));

  return (
    <div className="landing">
      <div className="frame-marks" aria-hidden="true">
        {["1", "2", "3", "4", "5", "6"].map((zone) => (
          <span key={zone}>{zone}</span>
        ))}
      </div>

      <header className="strip" id="top">
        <p className="brand">
          Quillon <span>gear cutters</span>
        </p>
        <nav aria-label="Views on this sheet">
          <ul className="views">
            {views.map(([id, letter, name]) => (
              <li key={id}>
                <a className="link" href={`#${id}`}>
                  <b aria-hidden="true">{letter}</b>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="stamp">Rev C</p>
      </header>

      <main>
        <section className="view hero" id="assembly" aria-labelledby="title-hero">
          <div className="hero-words">
            <h1 className="display" id="title-hero" data-measure="">
              Gears for machines nobody makes any more.
            </h1>
            <p className="lead">Post us the broken one. We measure it, draw it, and cut a new one that fits, in twelve days.</p>
            <p className="actions">
              <a className="button button-primary" href="#request">
                Send us the old one
              </a>
              <a className="button" href="#size">
                Size a gear
              </a>
            </p>
          </div>

          <figure className="drawing" data-draw="">
            <button className="stage" type="button" data-object="" data-measure="" aria-label="Put the gear stage together, or take it apart">
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 90vw, 36rem" />
            </button>
            <figcaption className="view-label">
              <b>Fig. 1</b> Reduction stage. Press to assemble it, or take it apart.
            </figcaption>
          </figure>

          <table className="parts">
            <caption>Parts list</caption>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Part</th>
                <th scope="col">Qty</th>
                <th scope="col">Metal</th>
              </tr>
            </thead>
            <tbody>
              {parts.map(([name, count, from], i) => (
                <tr key={name}>
                  <td>
                    <span className="balloon">{i + 1}</span>
                  </td>
                  <td>{name}</td>
                  <td>{count}</td>
                  <td>{from}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="view method" id="method" aria-labelledby="title-method">
          <h2 className="title" id="title-method">
            From a broken tooth to a new gear
          </h2>
          <ol className="chain">
            {legs.map((leg) => (
              <li className="leg" key={leg.title} style={{ "--days": leg.days } as CSSProperties} data-draw="">
                <p className="leg-days">
                  <span>{leg.days} days</span>
                </p>
                <h3>{leg.title}</h3>
                <p>{leg.text}</p>
              </li>
            ))}
          </ol>
          <p className="chain-all">
            <span>12 days, door to door</span>
          </p>
        </section>

        <section className="view sizer" id="size" aria-labelledby="title-size">
          <div className="controls">
            <h2 className="title" id="title-size">
              Size your gear
            </h2>
            <p>Count the teeth that are left and the gaps between them. The dimensions follow.</p>
            <div className="field">
              <label className="field-label" htmlFor="teeth">
                Teeth: <output htmlFor="teeth">{teeth}</output>
              </label>
              <input className="range" id="teeth" type="range" min={10} max={60} value={teeth} onChange={(event) => change(setTeeth)(Number(event.target.value))} />
            </div>
            <fieldset className="chips">
              <legend className="field-label">Module, the size of a tooth</legend>
              {PITCHES.map((one) => (
                <button className="chip" type="button" key={one} aria-pressed={one === pitch} onClick={() => change(setPitch)(one)}>
                  {one} mm
                </button>
              ))}
            </fieldset>
            <fieldset className="chips">
              <legend className="field-label">Metal</legend>
              {(Object.keys(metals) as Metal[]).map((one) => (
                <button className="chip" type="button" key={one} aria-pressed={one === metal} onClick={() => change(setMetal)(one)}>
                  {one}
                </button>
              ))}
            </fieldset>
          </div>
          <figure className="drawing" data-draw="" data-measure="">
            <Gear teeth={teeth} pitch={pitch} />
            <figcaption className="view-label">
              <b>Fig. 2</b> Front view, scale {real.scale.name}
            </figcaption>
          </figure>
          <dl className="sums" aria-live="polite">
            <div>
              <dt>Outside</dt>
              <dd>{real.outside} mm</dd>
            </div>
            <div>
              <dt>Root</dt>
              <dd>{real.root} mm</dd>
            </div>
            <div>
              <dt>In {metal.toLowerCase()}</dt>
              <dd>€ {price}</dd>
            </div>
          </dl>
        </section>
      </main>

      <footer className="title-block" id="request">
        <form
          className="request"
          onSubmit={(event) => {
            event.preventDefault();
            setSent(`Noted: ${teeth} teeth, module ${pitch}, in ${metal.toLowerCase()}. Write to drawings@quillon.example with a photograph of the old one.`);
          }}
        >
          <h2 className="title">Ask for a drawing</h2>
          <div className="field field-input">
            <label className="field-label" htmlFor="machine">
              What machine is it from?
            </label>
            <input className="input" id="machine" name="machine" autoComplete="off" placeholder="A 1958 lathe" />
          </div>
          <button className="button button-primary" type="submit">
            Ask for the drawing
          </button>
          <p className="answer" role="status">
            {sent}
          </p>
        </form>
        <dl className="fields">
          {[
            ["Title", "Gear, spur"],
            ["Drawn", "I. Quillon"],
            ["Checked", "R. Quillon"],
            ["Teeth", String(teeth)],
            ["Module", `${pitch} mm`],
            ["Sheet", "1 of 1"],
          ].map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="closing">
          <span>Quillon gear cutters. Every gear leaves with its drawing.</span>
          <a className="link" href="#top">
            Back to the top
          </a>
        </p>
      </footer>
    </div>
  );
}
