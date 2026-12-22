"use client";

// The landing page of an invented perfumer, Liane, who distils the flowers of one walled
// garden. One line grows down the whole page: the places it passes are marked in the markup
// with [data-vine], placed by the stylesheet, and motion.js draws the line through them and
// opens a flower at each one marked [data-vine="flower"]. Choosing the blend is here.

import { useState, type CSSProperties } from "react";

const still = (width: number) => `/stills/art-nouveau/object-${width}.avif`;

const flowers = [
  { id: "lilac", name: "Lilac", note: "Cool powder and a wet leaf.", cut: "Cut in May, before the sun." },
  { id: "iris", name: "Iris", note: "The root, dried three years. Dry, quiet, grey.", cut: "Lifted in August." },
  { id: "tuberose", name: "Tuberose", note: "Cream and green. Loud after dark.", cut: "Picked in July, at midnight." },
  { id: "honeysuckle", name: "Honeysuckle", note: "Warm honey on a garden wall.", cut: "Gathered in June, at dusk." },
];

const seasons = [
  ["March", "Prune and tie in", "The honeysuckle is cut back to its frame and tied along the south wall."],
  ["May", "Lilac", "Picked by hand into flat baskets, then laid on cold fat for a week."],
  ["July", "Night picking", "Tuberose is opened by the dark. We pick it with lamps and no talking."],
  ["October", "Sealing", "The stills go cold. Each bottle is stoppered, waxed, and numbered."],
];

const MOST = 5;

/** The place the line goes through; a flower opens there when it is named. */
const Vine = ({ flower, at }: { flower?: string; at?: string }) => <span className={at ? `vine-at ${at}` : "vine-at"} data-vine={flower ? "flower" : "turn"} data-flower={flower} aria-hidden="true" />;

/** Where the line throws a curl into the room above a heading. */
const Curl = () => <span className="vine-at vine-curl" data-vine="curl" aria-hidden="true" />;

export function Landing() {
  const [drops, setDrops] = useState<Record<string, number>>({ lilac: 1, iris: 2, tuberose: 0, honeysuckle: 1 });
  const [name, setName] = useState("");
  const [sent, setSent] = useState("");

  const chosen = flowers.filter((flower) => drops[flower.id] > 0).sort((a, b) => drops[b.id] - drops[a.id]);
  const total = chosen.reduce((sum, flower) => sum + drops[flower.id], 0);
  const set = (id: string, count: number) => (setDrops((now) => ({ ...now, [id]: Math.min(MOST, Math.max(0, count)) })), setSent(""));
  const blend = total === 0 ? "An empty bottle. Add a drop." : `${total} ${total === 1 ? "drop" : "drops"}, mostly ${chosen[0].name.toLowerCase()}.`;

  return (
    <div className="landing">
      <svg className="vine" aria-hidden="true" focusable="false" />

      <header className="masthead" id="top">
        <a className="brand" href="#top">
          Liane
        </a>
        <nav aria-label="Main">
          <ul className="paths">
            <li>
              <a className="link" href="#garden">
                The flowers
              </a>
            </li>
            <li>
              <a className="link" href="#blend">
                Your blend
              </a>
            </li>
            <li>
              <a className="link" href="#year">
                The year
              </a>
            </li>
            <li>
              <a className="link" href="#sample">
                A sample
              </a>
            </li>
          </ul>
        </nav>
      </header>

      <main>
        <section className="hero" aria-labelledby="title-hero">
          <Vine at="vine-start" />
          <div className="hero-words">
            <h1 className="display" id="title-hero">
              Perfume grown behind one wall
            </h1>
            <p className="lead">Four flowers from our own garden, distilled in copper the night they are cut.</p>
            <p className="actions">
              <a className="button button-primary" href="#blend">
                Compose yours
              </a>
              <a className="button" href="#year">
                Walk the year
              </a>
            </p>
          </div>
          <div className="window">
            <button className="stage" type="button" data-object="" aria-label="Open the bud">
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 80vw, 28rem" />
            </button>
            <p className="tag">Press the bud and it opens.</p>
          </div>
          <Vine at="vine-turn-hero" />
        </section>

        <section className="garden" id="garden" aria-labelledby="title-garden">
          <Curl />
          <h2 className="title" id="title-garden">
            Four flowers
          </h2>
          <ul className="beds">
            {flowers.map((flower, i) => (
              <li className="bed" key={flower.id}>
                <Vine flower={flower.id} />
                {i === 0 && <Vine at="vine-exit" />}
                <h3>{flower.name}</h3>
                <p>{flower.note}</p>
                <p className="cut">{flower.cut}</p>
                <button className="button" type="button" disabled={drops[flower.id] >= MOST} onClick={() => set(flower.id, drops[flower.id] + 1)}>
                  Add a drop<span className="visually-hidden"> of {flower.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="blend" id="blend" aria-labelledby="title-blend">
          <Vine at="vine-into-blend" />
          <div className="measures">
            <h2 className="title" id="title-blend">
              Your blend
            </h2>
            {flowers.map((flower) => (
              <label className="measure" key={flower.id} data-flower={flower.id}>
                <span>{flower.name}</span>
                <input type="range" min={0} max={MOST} value={drops[flower.id]} onChange={(event) => set(flower.id, Number(event.target.value))} />
                <output>{drops[flower.id]}</output>
              </label>
            ))}
          </div>
          <figure className="flask">
            <div className="glass" aria-hidden="true">
              {chosen.map((flower) => (
                <span className="pour" key={flower.id} data-flower={flower.id} style={{ "--drops": drops[flower.id] } as CSSProperties} />
              ))}
            </div>
            <figcaption aria-live="polite">
              <b>{blend}</b> <span>30 ml, € {40 + total * 3}.</span>
            </figcaption>
          </figure>
          <Vine at="vine-turn-blend" flower="iris" />
        </section>

        <section className="year" id="year" aria-labelledby="title-year">
          <Curl />
          <h2 className="title" id="title-year">
            The year in the garden
          </h2>
          <ol className="seasons">
            {seasons.map(([month, work, text], i) => (
              <li className="season" key={month}>
                <Vine flower={flowers[i].id} />
                {i === 0 && <Vine at="vine-into-year" />}
                <p className="month">{month}</p>
                <h3>{work}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="sample" id="sample" aria-labelledby="title-sample">
          <form
            className="letter"
            onSubmit={(event) => {
              event.preventDefault();
              setSent(`Noted, ${name.trim() || "friend"}. A vial of your blend leaves on Monday.`);
            }}
          >
            <h2 className="title" id="title-sample">
              Send for a sample
            </h2>
            <p>Two millilitres of the blend above, by post, with its number written on the label.</p>
            <div className="field field-input">
              <label className="field-label" htmlFor="name">
                Name for the label
              </label>
              <input className="input" id="name" name="name" autoComplete="off" value={name} onChange={(event) => (setName(event.target.value), setSent(""))} />
            </div>
            <button className="button button-primary" type="submit" disabled={total === 0}>
              Send a vial
            </button>
            <p className="answer" role="status">
              {sent}
            </p>
          </form>
          <Vine at="vine-end" flower="lilac" />
        </section>
      </main>

      <footer className="roots">
        <p className="roots-name">Liane</p>
        <p>Perfumers, behind the old convent wall. Visits on the first Sunday of summer months.</p>
        <a className="link" href="#top">
          Back to the top
        </a>
      </footer>
    </div>
  );
}
