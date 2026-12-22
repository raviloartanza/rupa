"use client";

// The landing page of an invented letter club, Longhand. It is one kitchen table from top to
// foot: things lie on it, overlap, and can be picked up by their pin and stuck down somewhere else
// (motion.js); the postcard turns over. Further along, last month's letters lie in a pile to leaf
// through, stickers go onto an envelope and come off again, and the reply card is stamped and
// posted. Every picture is cut out of coloured paper.

import { useState, type ReactNode } from "react";

const still = (width: number) => `/stills/scrapbook/object-${width}.avif`;

/** What one can stick on the envelope: the sticker, the words it adds, and its paper. */
const interests = [
  { id: "garden", name: "Gardens", paper: "aqua" },
  { id: "trains", name: "Night trains", paper: "butter" },
  { id: "bread", name: "Bread", paper: "peach" },
  { id: "birds", name: "Birds", paper: "butter" },
  { id: "maps", name: "Old maps", paper: "peach" },
  { id: "choirs", name: "Choirs", paper: "aqua" },
  { id: "swims", name: "Cold swims", paper: "aqua" },
  { id: "tea", name: "Tea", paper: "butter" },
];
const ROOM = 5; // stickers an envelope holds

/** A layer of cut paper: the paper it is cut from, and its shape. Later layers lie on earlier ones. */
type Layer = [paper: string, shape: string];

/** Last month's letters: who, the picture side cut from paper, and what the other side says. */
const letters: { from: string; paper: string; picture: Layer[]; words: string }[] = [
  {
    from: "Wren, Port Ellery",
    paper: "aqua",
    picture: [
      ["y", "M104 17a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"],
      ["d", "M-2 52q16-6 31 0t31 0 31 0 31 0v24H-2z"],
      ["w", "M54 6v40H27z"],
      ["p", "M59 12l29 34H59z"],
      ["r", "M59 3l15 5-15 5zM22 49h76l-14 15H36z"],
      ["a", "M-2 66q12-7 25 0t25 0 25 0 25 0 25 0v10H-2z"],
    ],
    words: "The boats came in late on Tuesday, so I had an hour on the harbour wall with nothing to do. I thought of you. Do you keep a notebook?",
  },
  {
    from: "Otis, the late train",
    paper: "butter",
    picture: [
      ["w", "M100 6a11 11 0 1 0 12 16q-18 1-12-16z"],
      ["p", "M-2 50q26-24 52-6t46-8q14-4 26 4v36H-2z"],
      ["d", "M-2 62h124v14H-2z"],
      ["r", "M8 60V31h66q22 0 30 24v5z"],
      ["w", "M16 38h13v11H16zM35 38h13v11H35zM54 38h13v11H54zM74 38h8q8 3 11 11H74z"],
      ["k", "M17 62a6 6 0 1 0 12 0 6 6 0 1 0-12 0zM36 62a6 6 0 1 0 12 0 6 6 0 1 0-12 0zM75 62a6 6 0 1 0 12 0 6 6 0 1 0-12 0z"],
    ],
    words: "I am writing between the second tunnel and the third. If the ink jumps, blame the points at Cressing. What does your kitchen smell of?",
  },
  {
    from: "Mina, Lowfield",
    paper: "peach",
    picture: [
      ["w", "M-2 56h124v20H-2z"],
      ["r", "M8 56h11v20H8zM32 56h11v20H32zM56 56h11v20H56zM80 56h11v20H80zM104 56h11v20h-11z"],
      ["c", "M16 61q-9-38 44-38t44 38z"],
      ["y", "M36 31q11 3 11 18-11-4-11-18zM55 27q11 5 10 21-11-6-10-21zM75 30q10 5 8 19-10-5-8-19z"],
      ["w", "M46 17q-9-7 0-15-1 7 3 9t-3 6zM68 17q-9-7 0-15-1 7 3 9t-3 6z"],
    ],
    words: "My sourdough is called Gertrude and she is nine years old. I have taped a pinch of rye flour inside. Please do not sneeze on it.",
  },
  {
    from: "Abe, Thornsea",
    paper: "aqua",
    picture: [
      ["d", "M-2 60q32-16 64-4t60-2v22H-2z"],
      ["p", "M32 68V42h50v26z"],
      ["r", "M25 45l32-19 32 19z"],
      ["k", "M50 68V51h13v17zM51 18h2v12h-2zM59 17h2v13h-2z"],
      ["y", "M70 49h8v8h-8zM69 5l19 3-19 3z"],
      ["w", "M41 17q9-9 22-5l1-4q3-6 9-3l-3 6-2 1q3 10-8 10-11 3-19-5z"],
    ],
    words: "A heron stood on our shed for all of Sunday. Nobody could get it to leave. I cut him out for you, badly, on the other side.",
  },
];

/** The picture side of the postcard: a lighthouse on its rock. */
const lighthouse: Layer[] = [
  ["y", "M106 17a11 11 0 1 1-22 0 11 11 0 0 1 22 0z"],
  ["w", "M12 25q-7 0-6-6t9-4q2-9 12-7t9 9q8 0 7 5t-9 3z"],
  ["d", "M-2 52q24-16 45-3t44-6q18-5 35 4v29H-2z"],
  ["p", "M30 66q10-12 25-9t26-3l13 14H26z"],
  ["w", "M46 58l6-37h15l6 37z"],
  ["r", "M50 32h19l1 8H49zM47 47h25l1 7H46zM50 12l9-9 10 9z"],
  ["k", "M47 22v-4h25v4zM52 18v-6h15v6z"],
  ["y", "M56 17v-4h7v4z"],
  ["a", "M-2 64q10-7 21 0t21 0 21 0 21 0 21 0 21 0v12H-2z"],
  ["l", "M16 40q4-4 8 0 4-4 8 0M90 34q3-3 6 0 3-3 6 0"],
];

/** The stamp: a pot of tea. */
const teapot: Layer[] = [
  ["w", "M45 20q-9-8 0-17-1 7 3 10t-3 7zM70 20q-9-8 0-17-1 7 3 10t-3 7z"],
  ["r", "M34 40Q20 45 13 27l9-4q4 14 15 14zM84 38q24-4 18 14-5 12-22 9l2-8q11 2 12-6t-11-3zM32 38q-1 27 28 28t28-28z"],
  ["d", "M38 38q6-15 22-15t22 15zM55 24a5 5 0 1 1 10 0z"],
  ["w", "M43 49a4 4 0 1 0 8 0 4 4 0 1 0-8 0zM59 55a4 4 0 1 0 8 0 4 4 0 1 0-8 0zM73 47a4 4 0 1 0 8 0 4 4 0 1 0-8 0z"],
  ["a", "M24 65h72l-10 8H34z"],
];

const steps = ["Stick what you love on an envelope.", "We pair you with one person, far from your street.", "They write first. You answer when you are ready."];

const hours = ["Sunday mornings", "Late at night", "On the train"];

const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

/** A picture in cut paper, pasted onto whatever holds it. */
const Picture = ({ layers, label }: { layers: Layer[]; label: string }) => (
  <svg className="cut" data-drawing="" viewBox="0 0 120 74" role="img" aria-label={label}>
    {layers.map(([paper, shape]) => (
      <path key={shape} className={paper} d={shape} />
    ))}
  </svg>
);

/** The shadow every layer casts on the one below. It stands once on the page. */
const Lift = () => (
  <svg data-drawing="" width="0" height="0" aria-hidden="true">
    <filter id="lift" x="-30%" y="-30%" width="160%" height="180%">
      <feDropShadow className="lift" dx="0.5" dy="1.3" stdDeviation="0.8" />
    </filter>
  </svg>
);

/** A strip of tape across a corner or an edge. */
const Tape = () => <span className="tape" aria-hidden="true" />;

/** The pin a loose thing is carried by. */
const Pin = ({ thing }: { thing: string }) => <button className="pin" type="button" data-grip="" aria-pressed="false" aria-label={`Move the ${thing}`} aria-describedby="how-move" />;

/** Two sides of one card. The one facing away takes no focus and is not read out. */
const Flip = ({ turned, front, back }: { turned: boolean; front: ReactNode; back: ReactNode }) => (
  <div className="flip">
    <div className="face front" inert={turned}>
      {front}
    </div>
    <div className="face back" inert={!turned}>
      {back}
    </div>
  </div>
);

export function Landing() {
  const [turned, setTurned] = useState(false);
  const [pile, setPile] = useState(() => letters.map((_, i) => i));
  const [read, setRead] = useState(false);
  const [stuck, setStuck] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [posts, setPosts] = useState(0);

  const peel = (id: string) => setStuck((now) => now.filter((one) => one !== id));
  const stick = (id: string) => setStuck((now) => [...now, id]);
  const words = stuck.map((id) => interests.find((one) => one.id === id)!.name.toLowerCase());

  return (
    <div className="landing">
      <Lift />
      <header className="head" id="top">
        <a className="brand" href="#top">
          Longhand
        </a>
        <nav aria-label="On this page">
          <ul className="strips">
            <li>
              <a className="strip" href="#pile">
                The letters
              </a>
            </li>
            <li>
              <a className="strip" href="#envelope">
                Your envelope
              </a>
            </li>
            <li>
              <a className="strip" href="#join">
                Join
              </a>
            </li>
          </ul>
        </nav>
      </header>

      <main>
        <section className="desk" data-table="" aria-labelledby="title-hero">
          <div className="note">
            <Tape />
            <h1 className="display" id="title-hero">
              A stranger writes to you. <em>You write back.</em>
            </h1>
            <p className="lead">Longhand is a letter club. We pair you with one person, somewhere else, who would rather hold a page than a screen.</p>
            <p className="actions">
              <a className="button button-primary" href="#join">
                Join the club
              </a>
              <a className="button" href="#pile">
                Read some letters
              </a>
            </p>
          </div>

          <div className="pad">
            <Tape />
            <Tape />
            <p className="hand">Flick it. It comes back.</p>
            <button className="stage" type="button" data-object="" data-post={posts || undefined} aria-label="Flick the paper plane">
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img className="stage-still" alt="" width={960} height={960} src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(max-width: 767px) 80vw, 30rem" />
            </button>
          </div>

          <article className="piece postcard" data-piece="" data-paper="aqua" aria-label="A postcard from Port Ellery">
            <Pin thing="postcard" />
            <Flip
              turned={turned}
              front={
                <>
                  <Picture layers={lighthouse} label="A lighthouse cut from paper" />
                  <p className="hand">Greetings from Port Ellery</p>
                </>
              }
              back={
                <>
                  <p className="hand">Dear stranger, I have never written to someone I have not met. Is this how it goes? Yours, Wren.</p>
                  <span className="cancel">Port Ellery</span>
                </>
              }
            />
            <button className="turn" type="button" aria-pressed={turned} aria-label="Turn over the postcard" onClick={() => setTurned(!turned)}>
              Turn over
            </button>
          </article>

          <div className="piece postage" data-piece="">
            <Pin thing="stamp" />
            <div className="scallop">
              <Picture layers={teapot} label="A teapot cut from paper" />
              <p>
                <b>Longhand post</b> one letter
              </p>
            </div>
          </div>

          <div className="piece ticket" data-piece="">
            <Pin thing="ticket" />
            <div className="stub">
              <p className="label">Admit one letter</p>
              <p className="price">€4 a month</p>
              <p className="label">stamps included</p>
            </div>
          </div>

          <p className="how hand" id="how-move">
            Pick things up by their pins: drag, or press and use the arrow keys.
          </p>
        </section>

        <section className="letters" id="pile" data-slip="" data-table="" aria-labelledby="title-pile">
          <h2 className="title" id="title-pile">
            What landed last month
          </h2>
          <div className="reading">
            <div className="deck">
              {pile.map((which, at) => {
                const letter = letters[which];
                return (
                  <article className="letter" key={letter.from} data-at={at} data-paper={letter.paper} inert={at > 0} aria-label={`A card from ${letter.from}`}>
                    <Flip
                      turned={at === 0 && read}
                      front={
                        <>
                          <Picture layers={letter.picture} label={`Cut out by ${letter.from}`} />
                          <p className="hand">{letter.from}</p>
                        </>
                      }
                      back={
                        <>
                          <p className="hand">{letter.words}</p>
                          <p className="label">{letter.from}</p>
                        </>
                      }
                    />
                  </article>
                );
              })}
            </div>
            <p className="keys">
              <button className="button" type="button" aria-pressed={read} onClick={() => setRead(!read)}>
                Turn the letter over
              </button>
              <button className="button button-primary" type="button" data-next="" onClick={() => (setRead(false), setPile(([first, ...rest]) => [...rest, first]))}>
                Next letter
              </button>
            </p>
          </div>
          <ol className="stickies">
            {steps.map((step, i) => (
              <li className="sticky piece" key={step} data-piece="" data-paper={["butter", "aqua", "peach"][i]}>
                <Pin thing={`${["first", "second", "third"][i]} note`} />
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section className="post" id="envelope" data-slip="" aria-labelledby="title-envelope">
          <div className="post-words">
            <h2 className="title" id="title-envelope">
              Fill your envelope
            </h2>
            <p>Peel up to five stickers. They decide who finds your letter box. Tap one again to take it off.</p>
            <ul className="stickers">
              {interests.map(({ id, name: label, paper }) => {
                const on = stuck.includes(id);
                return (
                  <li key={id}>
                    <button className="sticker" type="button" data-paper={paper} aria-pressed={on} disabled={!on && stuck.length === ROOM} onClick={() => (on ? peel(id) : stick(id))}>
                      {label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="envelope">
            <p className="address">
              <span>To</span> your pen pal, somewhere else
            </p>
            <span className="cancel" aria-hidden="true">
              Post paid
            </span>
            <ul className="stuck">
              {stuck.map((id) => {
                const one = interests.find((other) => other.id === id)!;
                return (
                  <li key={id}>
                    <button className="sticker" type="button" data-paper={one.paper} aria-label={`Peel off ${one.name}`} onClick={() => peel(id)}>
                      {one.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="match" role="status">
            {words.length ? `We will look for someone who likes ${list(words)}.` : "Nothing stuck on yet. Tea is a fine place to start."}
          </p>
        </section>

        <section className="join" id="join" data-slip="" aria-labelledby="title-join">
          <form
            className="reply"
            onSubmit={(event) => {
              event.preventDefault();
              setPosts(posts + 1);
            }}
          >
            <Tape />
            <div className="reply-words">
              <h2 className="title" id="title-join">
                Post us your address
              </h2>
              <p>No app and no feed. One letter at a time, on paper, to your door.</p>
              <p className="answer" role="status">
                {posts > 0 && `Posted, ${name.trim() || "stranger"}. Your first letter should land within three weeks.`}
              </p>
            </div>
            <div className="reply-lines">
              <div className="field field-input">
                <label className="field-label" htmlFor="name">
                  Your name
                </label>
                <input className="input" id="name" name="name" autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} />
              </div>
              <div className="field field-input">
                <label className="field-label" htmlFor="town">
                  Your town
                </label>
                <input className="input" id="town" name="town" autoComplete="off" />
              </div>
              <div className="field field-select">
                <label className="field-label" htmlFor="when">
                  When do you write?
                </label>
                <select className="select" id="when" name="when">
                  {hours.map((hour) => (
                    <option key={hour}>{hour}</option>
                  ))}
                </select>
              </div>
              <button className="button button-primary" type="submit">
                Stamp and post
              </button>
            </div>
            <span className="postmark" key={posts} data-stamped={posts > 0 || undefined} aria-hidden="true">
              Posted 22 Dec
            </span>
          </form>
        </section>
      </main>

      <footer className="foot">
        <p>Longhand letter club, the back room of a stationer on Ferry Street. letters@longhand.example</p>
        <a className="link" href="#top">
          Back to the table
        </a>
      </footer>
    </div>
  );
}
