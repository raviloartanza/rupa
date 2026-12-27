// Kinetic Type's page: the programme of an invented festival for type and print. Every word of it
// is here and in app.tsx, and nowhere else, so none of them reaches a prompt.
import type { CSSProperties, ReactNode } from "react";
import { App } from "./app";

type Talk = { id: string; hour: string; title: string; who: string; where: string; left: number };
type Day = { id: string; short: string; date: number; word: string; said: string; field: "ground" | "accent" | "ink"; layout: "band" | "base" | "side"; talks: Talk[] };

const DAYS: Day[] = [
  {
    id: "thu", short: "Thu", date: 10, word: "LETTER", said: "Thursday, the day of letters", field: "ground", layout: "band",
    talks: [
      { id: "nib", hour: "10:00", title: "Broad nib, slow hand", who: "Ines Marrow", where: "Composing room, workshop", left: 6 },
      { id: "nine", hour: "11:30", title: "Nine weights of one letter", who: "Okoro Vale", where: "Main hall, talk", left: 84 },
      { id: "hint", hour: "14:00", title: "Hinting is not dead", who: "Hanne Ruys", where: "Press floor, talk", left: 31 },
      { id: "run", hour: "16:30", title: "Signs read at a run", who: "Tomás Reyes", where: "Loading dock, talk", left: 57 },
    ],
  },
  {
    id: "fri", short: "Fri", date: 11, word: "PRESS", said: "Friday, the day of the press", field: "accent", layout: "base",
    talks: [
      { id: "forme", hour: "09:30", title: "Lock up a forme", who: "Priya Nand", where: "Press floor, workshop", left: 4 },
      { id: "inks", hour: "11:00", title: "Two inks and no black", who: "Bo Arvidsson", where: "Main hall, talk", left: 112 },
      { id: "riso", hour: "14:00", title: "Riso after dark", who: "Mireille Sato", where: "Paper store, workshop", left: 9 },
      { id: "wood", hour: "17:00", title: "Wood type, very large", who: "Jun Baptiste", where: "Press floor, talk", left: 40 },
    ],
  },
  {
    id: "sat", short: "Sat", date: 12, word: "POSTER", said: "Saturday, the day of posters", field: "ink", layout: "side",
    talks: [
      { id: "door", hour: "10:00", title: "A poster is a door", who: "Salma Idris", where: "Main hall, talk", left: 66 },
      { id: "quay", hour: "12:00", title: "Paste up the quay", who: "Teun Dekkers", where: "Quay wall, workshop", left: 12 },
      { id: "grid", hour: "15:00", title: "The grid after lunch", who: "Nora Falk", where: "Composing room, talk", left: 23 },
      { id: "long", hour: "18:00", title: "The longest word", who: "Everyone", where: "Main hall, closing", left: 180 },
    ],
  },
];

/** One phrase of the running line; four of them make the track, and it moves one a loop. */
const RUNS = "Type and print. Drukhal, Antwerp. 10 to 12 June 2027. Three days, one long line.";

/** The word before the script has set it: stretched to its box by the browser alone, in whatever
    face there is, so that the line is full from the first picture on. */
export function StandIn({ word }: { word: string }) {
  return (
    <svg className="stand-in" viewBox="0 0 1000 711" preserveAspectRatio="none" aria-hidden="true">
      <text x="0" y="711" fontSize="1000" textLength="1000" lengthAdjust="spacingAndGlyphs">
        {word}
      </text>
    </svg>
  );
}

function Running() {
  return (
    <div className="run" aria-hidden="true">
      <p className="run-track">
        {[0, 1, 2, 3, 4].map((at) => (
          <span key={at}>{RUNS}</span>
        ))}
      </p>
    </div>
  );
}

/** The fields the badge is printed on, and what it carries until a name is typed (app.tsx). */
const FACES = ["ground", "accent", "ink"] as const;
const BADGE = "Make ready";

/** The festival's badge: a card hung under the line its name is written on, and printed again at a press. */
function Badge() {
  return (
    <section className="hang" aria-labelledby="story-badge">
      <h2 className="sr" id="story-badge">
        Your festival badge
      </h2>
      <label className="field">
        Name on your badge
        <input className="input" maxLength={14} autoComplete="off" autoCapitalize="words" enterKeyHint="done" placeholder={BADGE} data-badge-name="" />
      </label>
      <div className="proof" data-proof="" data-at="0">
        {FACES.map((field, at) => (
          <div className="sheet" data-view={field} data-field={field} data-off={at > 0 ? "" : undefined} inert={at > 0} key={field}>
            <p>
              <span>Makeready 2027</span>
              <span>10 to 12 June</span>
            </p>
            <h3 className="word" data-word={BADGE} data-typed="" style={{ "--word-lines": 2 } as CSSProperties}>
              <span className="sr">{BADGE}</span>
              <StandIn word={BADGE.toUpperCase()} />
            </h3>
            <p>
              <span>Drukhal, Antwerp</span>
              <span>
                Seats <b data-seats="">0</b>
              </span>
            </p>
          </div>
        ))}
        <button type="button" className="proof-press" data-badge-next="" aria-label="Print the badge in the next colour" />
      </div>
      <p>Press the badge to print it in the next colour.</p>
      <p className="sr" role="status" data-badge-said="" />
    </section>
  );
}

const TALKS = DAYS.flatMap((day) => day.talks.map((talk) => ({ ...talk, day: day.short })));

/** A few screens where the type shows what the festival is. The scroll drives each of them. */
function Story() {
  return (
    <div className="story">
      <Badge />
      <section className="setting" data-through="" aria-labelledby="story-setting">
        <h2 className="sr" id="story-setting">
          Wood type, very large
        </h2>
        {["WOOD", "TYPE", "VERY", "LARGE"].map((word, line) => (
          <p className="word line" data-word={word} aria-hidden="true" style={{ "--line": line } as CSSProperties} key={word}>
            <StandIn word={word} />
          </p>
        ))}
        <p className="setting-note">Friday at five on the press floor, with Jun Baptiste. Bring an apron.</p>
      </section>

      <section className="tally" data-through="" aria-labelledby="story-free">
        <h2 id="story-free">Free seats, talk by talk</h2>
        <ol>
          {TALKS.map((talk, at) => (
            <li style={{ "--share": talk.left / 180, "--at": at } as CSSProperties} key={talk.id}>
              <span className="tally-when">
                {talk.day} {talk.hour}
              </span>
              <span>{talk.title}</span>
              <b data-free={talk.id}>{talk.left}</b>
            </li>
          ))}
        </ol>
        <p className="tally-sum">
          <b data-free-all="">{TALKS.reduce((all, talk) => all + talk.left, 0)}</b>
          <span>seats still free over three days</span>
        </p>
      </section>
    </div>
  );
}

function Sheet({ day, at }: { day: Day; at: number }) {
  return (
    <section className="sheet" data-view={day.id} data-field={day.field} data-layout={day.layout} data-off={at > 0 ? "" : undefined} inert={at > 0} aria-labelledby={`word-${day.id}`}>
      <header className="masthead">
        <p className="brand">
          <span data-brand="">Makeready</span>
          <span data-venue="">Festival of type and print, Antwerp</span>
        </p>
        <div className="segments" role="group" aria-label="Day">
          {DAYS.map((each, index) => (
            <button type="button" className="segment" data-to={index} data-label={`${each.short} ${each.date}`} aria-pressed={index === at} key={each.id}>
              {each.short} {each.date}
            </button>
          ))}
        </div>
        <p className="count">
          <span>Your seats</span>
          <b data-seats="">0</b>
        </p>
      </header>

      <h2 className="word" data-word={day.word} id={`word-${day.id}`}>
        <span className="sr">{day.said}</span>
        <StandIn word={day.word} />
      </h2>

      <ul className="hung">
        {day.talks.map((talk) => (
          <li data-set="" key={talk.id}>
            <p className="figure">{talk.hour}</p>
            <h3>{talk.title}</h3>
            <p className="note">
              <b>{talk.who}</b>
              <span>{talk.where}</span>
            </p>
            <div className="foot">
              <button type="button" className="button" data-seat={talk.id} aria-pressed="false">
                <span>Take a seat</span>
                <span>Seat is yours</span>
              </button>
              <span data-left={talk.id}>
                {talk.left} left
              </span>
            </div>
          </li>
        ))}
      </ul>

      <Running />
    </section>
  );
}

export function Page({ guide }: { guide?: ReactNode }) {
  return (
    <div className="page">
      <main id="top">
        <h1 className="sr">Makeready: a festival of type and print, three days in Antwerp</h1>
        <div className="poster" data-poster="" data-at="0">
          {DAYS.map((day, at) => (
            <Sheet day={day} at={at} key={day.id} />
          ))}
        </div>
        <Story />
        {guide}
      </main>
      <App />
    </div>
  );
}
