"use client";

// The landing page of an invented letter club, Longhand. It opens on a kitchen table: things lie
// on it, overlap, and can be picked up by their pin and stuck down somewhere else (motion.js);
// the postcard turns over. Below, last month's letters lie in a pile to leaf through, stickers go
// onto an envelope and come off again, and the reply card is stamped and posted.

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

/** Last month's letters: who, what is drawn on the picture side, and what the other side says. */
const letters = [
  {
    from: "Wren, Port Ellery",
    paper: "aqua",
    drawing: "M22 46h66l-12 14H34zM52 46V8l28 34H52M46 14v32H26zM6 68q27-9 54 0t54 0",
    words: "The boats came in late on Tuesday, so I had an hour on the harbour wall with nothing to do. I thought of you. Do you keep a notebook?",
  },
  {
    from: "Otis, the late train",
    paper: "butter",
    drawing: "M6 60h108M16 54V30h66q18 0 24 24zM26 36h14v9H26zM50 36h14v9H50zM96 8a9 9 0 1 0 8 13q-13 0-8-13",
    words: "I am writing between the second tunnel and the third. If the ink jumps, blame the points at Cressing. What does your kitchen smell of?",
  },
  {
    from: "Mina, Lowfield",
    paper: "peach",
    drawing: "M16 60q-12-34 44-34t44 34zM36 34l10 14M55 30l10 14M75 33l10 14M46 16q-6-6 0-12M64 16q-6-6 0-12",
    words: "My sourdough is called Gertrude and she is nine years old. I have taped a pinch of rye flour inside. Please do not sneeze on it.",
  },
  {
    from: "Abe, Thornsea",
    paper: "aqua",
    drawing: "M14 66h92M36 66V40l24-16 24 16v26M52 66V50h16v16M62 24q-2-12 10-14l12 3-11 3q0 9-6 8M66 24v-2",
    words: "A heron stood on our shed for all of Sunday. Nobody could get it to leave. I drew it for you, badly, on the other side.",
  },
];

const steps = ["Stick what you love on an envelope.", "We pair you with one person, far from your street.", "They write first. You answer when you are ready."];

const hours = ["Sunday mornings", "Late at night", "On the train"];

const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

/** A drawing in pen, pasted onto whatever holds it. */
const Drawing = ({ d, label }: { d: string; label: string }) => (
  <svg className="sketch" data-drawing="" viewBox="0 0 120 74" role="img" aria-label={label}>
    <path d={d} />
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
                  <Drawing d="M0 58q30-9 60 0t60 0M50 55l5-37h12l5 37M52 18h18M56 18V9h10v9M53 36h16M52 46h18M56 12L20 3M66 12l38-9M20 26q4-4 8 0 4-4 8 0M88 32q3-3 6 0 3-3 6 0" label="A lighthouse drawn in pen" />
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
              <Drawing d="M34 36q-2 26 24 27t26-27zM84 42q18-1 11 14-4 5-14 5M34 44Q18 44 16 24M46 36q12-14 26 0M59 25v-6M44 22q-6-7 0-14M74 22q6-7 0-14" label="A teapot drawn in pen" />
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

        <section className="letters" id="pile" data-slip="" aria-labelledby="title-pile">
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
                          <Drawing d={letter.drawing} label={`Drawn by ${letter.from}`} />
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
              <li className="sticky" key={step} data-paper={["butter", "aqua", "peach"][i]}>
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
