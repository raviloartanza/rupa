"use client";

// What the application shown on this page does with its own content: it hands the scene its
// world, and plays the four activities. Each tells the scene where it stands through the stage's
// data-<place> attribute, and the world answers. The look's script (motion.js) does the rest.
import { useEffect, useState } from "react";

const stage = () => document.querySelector<HTMLElement & { world?: unknown }>("[data-scene][data-world]");

/** Tells the world where an activity stands, and its card whether it is finished. */
function useReport(place: string, state: string, finished: boolean) {
  useEffect(() => {
    const here = stage();
    if (here) here.dataset[place] = state;
    document.querySelector(`.place[data-place="${place}"]`)?.toggleAttribute("data-finished", finished);
  }, [place, state, finished]);
}

function Key({ onClick, children, label, pressed }: { onClick: () => void; children: React.ReactNode; label?: string; pressed?: boolean }) {
  return (
    <button type="button" className="button" data-part="button" onClick={onClick} aria-label={label} aria-pressed={pressed}>
      {children}
    </button>
  );
}

const CRATES = [3, 1, 2, 2];

function Harbour() {
  const [sides, setSides] = useState("");
  const weigh = (side: string) => [...sides].reduce((sum, s, i) => sum + (s === side ? CRATES[i] : 0), 0);
  const [left, right] = [weigh("L"), weigh("R")];
  const full = sides.length === CRATES.length;
  const level = full && left === right;
  useReport("harbour", sides + (level ? "!" : ""), level);
  return (
    <>
      <div className="scales" aria-hidden="true" style={{ "--lean": right - left } as React.CSSProperties}>
        {(["L", "R"] as const).map((side) => (
          <span key={side}>
            {[...sides].map((s, i) => s === side && <i key={i} style={{ "--weight": CRATES[i] } as React.CSSProperties}>{CRATES[i]}</i>)}
          </span>
        ))}
      </div>
      <p className="answer" role="status">
        {level ? "Level as a tabletop. Off she goes!" : full ? "She leans like a duck with one heavy pocket." : `Next crate weighs ${CRATES[sides.length]}. Left ${left}, right ${right}.`}
      </p>
      {!full && (
        <div className="choices">
          <Key onClick={() => setSides(sides + "L")}>Load left</Key>
          <Key onClick={() => setSides(sides + "R")}>Load right</Key>
        </div>
      )}
      {full && !level && <Key onClick={() => setSides("")}>Unload her</Key>}
    </>
  );
}

// Where each star stands in its patch of sky, as percentages; the world puts them up the same way.
const STARS = [[18, 70], [34, 30], [58, 52], [72, 14], [90, 46]];

function Observatory() {
  const [joined, setJoined] = useState(0);
  const [wrong, setWrong] = useState(0);
  const done = joined === STARS.length;
  useReport("observatory", String(joined), done);
  return (
    <>
      <div className="starfield">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={STARS.slice(0, joined).map((s) => s.join(",")).join(" ")} />
        </svg>
        {STARS.map(([x, y], i) => (
          <button
            type="button"
            className="star"
            data-part="button"
            key={wrong && i === joined - 100 ? `${i} ${wrong}` : i}
            aria-label={`Star ${i + 1}`}
            aria-pressed={joined > i}
            style={{ left: `${x}%`, top: `${y}%` }}
            onClick={() => {
              if (i === joined) setJoined(joined + 1);
              setWrong(i > joined ? i + 1 : 0);
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <p className="answer" role="status">
        {done ? "That is the Kite. It was up there all along." : wrong ? `Star ${wrong} is shy. Look for number ${joined + 1}.` : `Join star ${joined + 1}.`}
      </p>
    </>
  );
}

const PAINTS = [["P", "Rose"], ["G", "Sunflower"], ["S", "Sky"]] as const;
const GROWS: Record<string, string> = { GG: "a sunny one", PP: "a very pink one", SS: "a bluebell", GP: "a coral one", GS: "a green one, bold choice", PS: "a violet one" };

function Garden() {
  const [paints, setPaints] = useState("");
  const [watered, setWatered] = useState(0);
  const mix = [...paints].sort().join("");
  useReport("garden", paints + watered, watered > 1);
  return (
    <>
      <div className="choices">
        {PAINTS.map(([id, name]) => (
          <button type="button" className="pot" data-part="button" data-paint={id} key={id} disabled={paints.length > 1} aria-pressed={paints.includes(id)} onClick={() => setPaints(paints + id)}>
            <span aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      <p className="answer" role="status">
        {paints.length === 0 && "Pour a paint into the seed pot."}
        {paints.length === 1 && "And one more, the same or another."}
        {paints.length === 2 && watered === 0 && `Planted: ${GROWS[mix]}. It is thirsty.`}
        {watered === 1 && "A stem! One more drink."}
        {watered > 1 && `Bloom: ${GROWS[mix]}.`}
      </p>
      {paints.length === 2 && watered < 2 && <Key onClick={() => setWatered(watered + 1)}>Water it</Key>}
    </>
  );
}

const GEARS = { "0": "bare", s: "small wheel", b: "big wheel" } as const;

function Workshop() {
  const [pegs, setPegs] = useState("000");
  const done = pegs === "bsb";
  const wrong = [...pegs].findIndex((p, i) => p !== "0" && p !== "bsb"[i]);
  useReport("workshop", pegs, done);
  return (
    <>
      <div className="choices pegs">
        {[...pegs].map((peg, i) => (
          <button
            type="button"
            className="peg"
            data-part="button"
            data-gear={peg}
            key={i}
            aria-label={`Peg ${i + 1}: ${GEARS[peg as keyof typeof GEARS]}`}
            onClick={() => setPegs(pegs.slice(0, i) + (peg === "0" ? "s" : peg === "s" ? "b" : "0") + pegs.slice(i + 1))}
          >
            <svg viewBox="-20 -20 40 40" aria-hidden="true">
              <path d="M-3-18h6l1 5 4 2 5-3 4 4-3 5 2 4 5 1v6l-5 1-2 4 3 5-4 4-5-3-4 2-1 5h-6l-1-5-4-2-5 3-4-4 3-5-2-4-5-1v-6l5-1 2-4-3-5 4-4 5 3 4-2z" />
              <circle r="6" />
            </svg>
          </button>
        ))}
      </div>
      <p className="answer" role="status">
        {done
          ? "Click, clack, whirr. The whole mill is turning!"
          : wrong < 0
            ? "Press a peg to put a wheel on it, press again for another size."
            : pegs[wrong] === "b"
              ? `Peg ${wrong + 1} jams and squeaks. Too big.`
              : `Peg ${wrong + 1} cannot reach its neighbour. Too small.`}
      </p>
    </>
  );
}

const ACTIVITIES = { harbour: Harbour, observatory: Observatory, garden: Garden, workshop: Workshop };

export function Activity({ place }: { place: keyof typeof ACTIVITIES }) {
  const Play = ACTIVITIES[place];
  return <Play />;
}

export function App() {
  useEffect(() => {
    const here = stage();
    if (!here) return;
    let gone = false;
    // Fetched apart: the page shows before the world is wanted.
    void import("./world.js").then(({ world }) => {
      if (gone) return;
      here.world = world;
      here.dispatchEvent(new Event("world"));
    });
    return () => void (gone = true);
  }, []);
  return null;
}

/** The way on from the last screen, where the story ends as it began: back up to the planet, to
    the next place that has no flag yet; once every place has one, the planet is given a spin. */
export function Onward() {
  const [all, setAll] = useState(false);
  useEffect(() => {
    const here = stage();
    if (!here) return;
    const read = () => setAll((here.dataset.flags ?? "").split(",").filter(Boolean).length === document.querySelectorAll("[data-pin]").length);
    const watch = new MutationObserver(read);
    watch.observe(here, { attributeFilter: ["data-flags"] });
    read();
    return () => watch.disconnect();
  }, []);
  const go = () => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "instant" : "smooth" });
    // What opens does so once the page is there: a place closes again on a long scroll (motion.js).
    let [last, still] = [-1, 0];
    const arrive = () => {
      const at = window.scrollY;
      still = at === last ? still + 1 : 0;
      last = at;
      // A hand that stops the way, or takes it elsewhere, keeps the page where it is.
      if (at > 1) return void (still < 30 && requestAnimationFrame(arrive));
      const here = stage();
      // The hero's own button opens the next place without a flag.
      if (!all) document.querySelector<HTMLButtonElement>("[data-next]")?.click();
      else if (here) here.dataset.turn = String(Number(here.dataset.turn || 0) + Math.PI * 2);
    };
    requestAnimationFrame(arrive);
  };
  return (
    <button type="button" className="button button-main" data-part="button" onClick={go}>
      {all ? "Give it a spin" : "Plant the next flag"}
    </button>
  );
}
