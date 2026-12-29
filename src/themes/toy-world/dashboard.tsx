// Whirligig's studio, where its lessons are made: the planet is the map of the work. Every word
// of it is here and in lessons.ts, and nowhere else, so none reaches a prompt.
"use client";

import { useEffect, useRef, useState, type PointerEvent as Held } from "react";
import { App } from "./app";
import { add, AGES, AT_HAND, change, finished, freeSpots, HOMES, justNow, LESSONS, MAKERS, matches, missing, neighbour, opened, publish, put, revert, SPOTS, stands, stateOf, takeOff, weekTotal, type Age, type Lesson, type Maker } from "./lessons";
import { planted, published } from "./visit";

type Stage = HTMLElement & { spotAt?: (x: number, y: number) => string };
type View = "world" | "lessons";

/** The class's aim for the week. */
const AIM = 120;
const STATES = { published: "Published", draft: "Draft", box: "In the box" } as const;
const TONES = { published: "positive", draft: "caution", box: undefined } as const;
const PLACES: Record<string, string> = { ...HOMES, ...SPOTS };
const LACKS = { words: "Write what the child reads", aloud: "Read it aloud once", place: "Put it on the planet" } as const;
const initials = (maker: Maker) => MAKERS[maker].split(" ").map((word) => word[0]).join("");
/** Each maker is known by a colour; red is left to the action and the choice. */
const TINTS: Record<Maker, number> = { mara: 1, ines: 2, tobi: 3, noor: 4 };

function Avatar({ maker, small }: { maker: Maker; small?: boolean }) {
  return (
    <span className={small ? "avatar avatar-small" : "avatar"} data-part="avatar" data-tint={TINTS[maker]} role="img" aria-label={MAKERS[maker]}>
      <b>{initials(maker)}</b>
    </span>
  );
}

function State({ lesson }: { lesson: Lesson }) {
  const state = stateOf(lesson);
  return (
    <span className="badge" data-part="badge" data-status={TONES[state]}>
      {state === "box" ? (
        <svg className="mark-icon mark-box" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2 6h12v8H2zM1 3h14v3H1zM6 9h4" />
        </svg>
      ) : (
        <Mark built={state === "published"} />
      )}
      <span className="word">{STATES[state]}</span>
    </span>
  );
}

/** The sign of a lesson on the planet: a flag where it is finished, a hammer where it is being built. */
function Mark({ built }: { built: boolean }) {
  return (
    <svg className="mark-icon" viewBox="0 0 16 16" aria-hidden="true">
      {built ? <path d="M3 15V1h11l-3 4 3 4H5" /> : <path d="m2 14 6-6M6 3l3-2 6 6-2 2-2-1-2 2-3-3 2-2z" />}
    </svg>
  );
}

/** The chosen lesson, beside the planet; on a phone, below it, where only what publishes it stays in reach. */
function Sheet({ lesson, lessons, above, onChange, onPlace, onPublish, onRevert, onPicking, onTakeOff }: {
  lesson: Lesson;
  lessons: Lesson[];
  above: boolean;
  onChange: (made: Partial<Lesson>) => void;
  onPlace: (spot: string) => void;
  onPublish: () => void;
  onRevert: () => void;
  onPicking: (on: boolean) => void;
  onTakeOff: () => void;
}) {
  const state = stateOf(lesson);
  const lacks = missing(lesson);
  const published = state === "published";
  const pending = !!lesson.live;
  const check = !published && (
    <div className="accordion" data-part="accordion">
      <details>
        <summary>
          Ready to go?
          {!above && <span className="status">{lacks.length ? LACKS[lacks[0]] : "Yes"}</span>}
        </summary>
        <ul className="checks">
          <li data-done={!lacks.includes("words") || undefined}>The words are written</li>
          <li>
            <label className="check">
              <input type="checkbox" className="checkbox" data-part="checkbox" checked={lesson.aloud} onChange={(event) => onChange({ aloud: event.target.checked })} />I have read it aloud
            </label>
          </li>
          <li data-done={!lacks.includes("place") || undefined}>It has its place</li>
        </ul>
      </details>
    </div>
  );
  const link = published && (
    <a className="link" data-part="link" href="/themes/toy-world" target="_top">
      See it as a child does
    </a>
  );
  const takeOff = state !== "box" && (
    <button type="button" className="button take-off" data-part="button" data-open="takeoff" onClick={onTakeOff}>
      Take it off
    </button>
  );
  const said = pending ? "Children still have the old one" : !published && above ? (lacks.length ? LACKS[lacks[0]] : "Ready to go") : "";
  const act = (!published || pending) && (
    <>
      {said && <span className="foot-state">{said}</span>}
      {pending && (
        <button type="button" className="button" data-part="button" onClick={onRevert}>
          Keep the old one
        </button>
      )}
      <button type="button" className="button button-main" data-part="button" disabled={lacks.length > 0} onClick={onPublish}>
        {published ? "Publish the change" : "Publish"}
      </button>
    </>
  );
  return (
    <form className="card sheet" data-part="card" aria-label={lesson.name} onSubmit={(event) => event.preventDefault()}>
      <div className="sheet-head">
        <Avatar maker={lesson.maker} />
        <label className="field sheet-name">
          <span className="sr">Name of the lesson</span>
          <input className="input" data-part="input" value={lesson.name} onChange={(event) => onChange({ name: event.target.value })} />
        </label>
        <State lesson={lesson} />
      </div>

      <div className="sheet-body">
        <div>
          <label className="field">
            What the child reads
            <textarea className="input" data-part="textarea" rows={3} value={lesson.reads} onChange={(event) => onChange({ reads: event.target.value })} />
          </label>
          <fieldset className="field">
            <legend>For which age</legend>
            <div className="row">
              {AGES.map((age) => (
                <label className="check" key={age}>
                  <input type="radio" className="radio" data-part="radio" name="age" checked={lesson.age === age} onChange={() => onChange({ age: age as Age })} />
                  {age}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="field">
            <span className="field-line">
              Minutes <output>{lesson.minutes}</output>
            </span>
            <input type="range" data-part="slider" min={3} max={20} value={lesson.minutes} style={{ "--value": (lesson.minutes - 3) / 17 } as React.CSSProperties} onChange={(event) => onChange({ minutes: Number(event.target.value) })} />
          </label>
        </div>
        <div>
          <fieldset className="field">
            <legend>At hand</legend>
            <div className="hand">
              {AT_HAND.map((thing) => (
                <label className="check" key={thing}>
                  <input type="checkbox" className="checkbox" data-part="checkbox" checked={lesson.hand.includes(thing)} onChange={(event) => onChange({ hand: event.target.checked ? [...lesson.hand, thing] : lesson.hand.filter((one) => one !== thing) })} />
                  {thing}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="check">
            <input type="checkbox" role="switch" className="switch plain" data-part="switch" checked={lesson.night} onChange={(event) => onChange({ night: event.target.checked })} />
            Opens only at night
          </label>
          {state === "published" ? (
            <p className="field">
              <span>On the planet</span>
              <b>{PLACES[lesson.spot]}</b>
            </p>
          ) : (
            <label className="field">
              Where on the planet
              <select className="select" data-part="select" value={lesson.spot} onFocus={() => onPicking(true)} onBlur={() => onPicking(false)} onChange={(event) => onPlace(event.target.value)}>
                <option value="" disabled>
                  Not on it yet
                </option>
                {[...(lesson.spot ? [lesson.spot] : []), ...freeSpots(lessons, lesson.id)].map((spot) => (
                  <option value={spot} key={spot}>
                    {PLACES[spot]}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {published && (
        <div className="field lately-of">
          <p>
            <b>Finished lately</b> <span>{lesson.week} this week</span>
          </p>
          {lesson.lately.length ? (
            <ul className="list lately" data-part="list" aria-label="Finished lately">
              {lesson.lately.slice(0, 3).map(([who, when]) => (
                <li className="entry" data-status="positive" key={who + when} aria-current={when === "just now" || undefined}>
                  {who}
                  <span className="status">{when}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="nobody" data-part="empty">
              Nobody has finished it yet.
            </p>
          )}
        </div>
      )}

      {above ? (
        <>
          {check}
          {link}
          {takeOff}
          {act && <div className="sheet-foot">{act}</div>}
        </>
      ) : (
        <div className="sheet-foot">
          {check}
          {!pending && link}
          {!pending && takeOff}
          {act}
        </div>
      )}
    </form>
  );
}

const COLUMNS = ["Lesson", "Maker", "Ages", "Minutes", "Here now", "This week", "State"] as const;
const FIGURES: readonly string[] = ["Minutes", "Here now", "This week"];

export function Dashboard() {
  const [lessons, setLessons] = useState(LESSONS);
  const [view, setView] = useState<View>("world");
  const [chosen, setChosen] = useState("bridge");
  /** How often a lesson has been chosen: the planet turns to it each time, also after a hand spun it away. */
  const [turns, setTurns] = useState(0);
  const [pointed, setPointed] = useState("");
  const [query, setQuery] = useState("");
  const [state, setState] = useState("all");
  const [age, setAge] = useState("all");
  const [note, setNote] = useState<{ n: number; text: string; back?: Lesson[] }>();
  const [asked, setAsked] = useState("");
  const [held, setHeld] = useState<{ id: string; x: number; y: number; from: [number, number]; moved: boolean }>();
  /** Whether the planet stands above the work, as on a phone, rather than behind and beside it. */
  const [above, setAbove] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef(lessons);
  const said = useRef(0);

  const one = lessons.find((lesson) => lesson.id === chosen) ?? lessons[0];
  const boxed = lessons.filter((lesson) => !lesson.spot);
  const found = lessons.filter((lesson) => matches(lesson, query, state, age));
  const week = weekTotal(lessons);
  const looked = lessons.find((lesson) => lesson.id === ((view === "lessons" && pointed) || chosen));
  const [faced, night] = [looked?.spot ?? "", looked?.night ?? false];

  const stage = () => root.current!.querySelector<Stage>("[data-scene]")!;
  const tell = (text: string, back?: Lesson[]) => setNote({ n: ++said.current, text, back });
  const choose = (id: string, to: View = view) => {
    setChosen(id);
    setView(to);
    setPointed("");
    setTurns((n) => n + 1);
  };
  const place = (id: string, spot: string) => {
    const next = put(lessons, id, spot);
    if (next === lessons) return;
    setLessons(next);
    choose(id, "world");
    tell(`A building site stands at ${PLACES[spot].toLowerCase()}.`, lessons);
  };
  const out = (id: string) => {
    const next = publish(lessons, id);
    if (next === lessons) return;
    const again = lessons.find((each) => each.id === id)!.published;
    setLessons(next);
    choose(id);
    tell(again ? "The change is out. The children have the new one." : "Published. The scaffold is down and a flag is up.", lessons);
  };
  const off = (id: string) => {
    const lesson = lessons.find((each) => each.id === id)!;
    setLessons(takeOff(lessons, id));
    tell(`“${lesson.name}” is back in the box.`, lessons);
  };
  const picking = (on: boolean, spot = "") => {
    const here = stage();
    here.toggleAttribute("data-picking", on);
    if (spot) here.dataset.lift = spot;
    else delete here.dataset.lift;
  };

  useEffect(() => {
    latest.current = lessons;
    stage().dataset.stands = JSON.stringify(stands(lessons));
    published.write(() => opened(lessons));
  }, [lessons]);

  // A flag planted on the landing page is a lesson finished here, just now.
  useEffect(() => planted.watch((places) => setLessons((was) => finished(was, places))), []);

  useEffect(() => {
    const here = stage();
    if (faced) here.dataset.face = faced;
    else delete here.dataset.face;
    here.dataset.hour = night ? "0.62" : "0"; // a lesson that opens at night brings evening round
  }, [faced, night, turns]);

  useEffect(() => {
    const here = stage();
    const pick = (event: Event) => {
      const at = (event as CustomEvent<string>).detail;
      const lesson = latest.current.find((each) => each.spot === at);
      if (!lesson) return;
      setChosen(lesson.id);
      setView("world");
      setTurns((n) => n + 1);
    };
    here.addEventListener("pick", pick);
    return () => here.removeEventListener("pick", pick);
  }, []);

  // On a phone the planet draws together into a strip as the work scrolls under it.
  useEffect(() => {
    const desk = root.current!;
    const orbit = desk.querySelector<HTMLElement>("[data-orbit]")!;
    const stacked = window.matchMedia("(max-width: 899px), (max-aspect-ratio: 1/1)");
    const draw = () => {
      setAbove(stacked.matches);
      // As far as the page scrolls before the planet's window stops under the bar.
      const travel = desk.querySelector<HTMLElement>(".desk-bar")!.offsetHeight - parseFloat(getComputedStyle(desk.querySelector(".view")!).top);
      const sticks = getComputedStyle(desk.querySelector(".view")!).position === "sticky";
      const drawn = stacked.matches && sticks ? Math.min(1, Math.max(0, window.scrollY / Math.max(1, travel))) : 0;
      desk.style.setProperty("--draw", drawn.toFixed(3));
      desk.toggleAttribute("data-strip", drawn > 0.5);
      // The chosen place stands in the middle of what is seen of the planet, and near its horizon in the strip.
      const rest = !stacked.matches ? 24 : view === "lessons" ? 36 : 16;
      orbit.dataset.up = String(Math.round(rest + (64 - rest) * drawn));
    };
    draw();
    window.addEventListener("scroll", draw, { passive: true });
    window.addEventListener("resize", draw);
    return () => {
      window.removeEventListener("scroll", draw);
      window.removeEventListener("resize", draw);
    };
  }, [view]);

  // Along the strip a swipe turns the planet to the next place, and the sheet with it.
  const swiped = useRef<[number, number] | null>(null);
  const swipeFrom = (event: Held<HTMLElement>) => {
    swiped.current = root.current!.hasAttribute("data-strip") ? [event.clientX, event.clientY] : null;
  };
  const swipeTo = (event: Held<HTMLElement>) => {
    const from = swiped.current;
    swiped.current = null;
    if (!from) return;
    const [across, down] = [event.clientX - from[0], event.clientY - from[1]];
    // After the scene has let go of the planet, which forgets the place it looked at.
    if (Math.abs(across) > 40 && Math.abs(across) > Math.abs(down)) setTimeout(() => choose(neighbour(lessons, chosen, across < 0 ? 1 : -1)));
  };

  // A lesson is pulled out of the box by a finger or a mouse, and set down on a free spot.
  const grab = (id: string) => (event: Held<HTMLElement>) => {
    if (event.button || (event.pointerType === "touch" && !(event.target as Element).closest(".grip"))) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setHeld({ id, x: event.clientX, y: event.clientY, from: [event.clientX, event.clientY], moved: false });
  };
  const drag = (event: Held<HTMLElement>) => {
    if (!held) return;
    const moved = held.moved || Math.hypot(event.clientX - held.from[0], event.clientY - held.from[1]) > 8;
    setHeld({ ...held, x: event.clientX, y: event.clientY, moved });
    if (moved) picking(true, stage().spotAt?.(event.clientX, event.clientY));
  };
  const drop = (event: Held<HTMLElement>) => {
    if (!held) return;
    setHeld(undefined);
    picking(false);
    const spot = held.moved && event.type === "pointerup" ? stage().spotAt?.(event.clientX, event.clientY) : "";
    if (spot) place(held.id, spot);
  };

  const fresh = () => {
    const next = add(lessons);
    setLessons(next);
    setQuery("");
    setState("all");
    setAge("all");
    choose(next.at(-1)!.id, "world");
    tell("A new lesson is in the box.", lessons);
  };
  const copy = (lesson: Lesson) => {
    const next = add(lessons);
    const made = next.at(-1)!;
    setLessons(change(next, made.id, () => ({ name: `${lesson.name} (copy)`, reads: lesson.reads, age: lesson.age, minutes: lesson.minutes, night: lesson.night, hand: lesson.hand, kind: lesson.kind || "cabin" })));
    choose(made.id, "world");
    tell("A copy is in the box.", lessons);
  };

  return (
    <div className="desk" data-story="" data-view={view} ref={root}>
      <h1 className="sr">Whirligig&rsquo;s studio</h1>
      <header className="desk-bar" data-clear="">
        <a className="brand" href="/themes/toy-world" target="_top">
          <svg className="spinner" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M3 13c0-4 6-6 13-6s13 2 13 6c0 3-9 10-13 16C12 23 3 16 3 13Z" />
            <path d="M16 2v6M5 14c3 3 19 3 22 0" />
          </svg>
          <span data-brand="">Whirligig</span>
        </a>
        <div role="tablist" aria-label="Studio" data-part="tabs">
          {(["world", "lessons"] as const).map((id) => (
            <button type="button" role="tab" id={`tab-${id}`} aria-controls={`panel-${id}`} aria-selected={view === id} tabIndex={view === id ? 0 : -1} onClick={() => setView(id)} onFocus={() => setView(id)} key={id}>
              {id === "world" ? "World" : "Lessons"}
            </button>
          ))}
        </div>
        <div className="bar-end">
          <span className="week">Flags this week</span>
          <div className="track" data-part="progress" role="progressbar" aria-label="Flags this week" aria-valuemin={0} aria-valuemax={AIM} aria-valuenow={week} style={{ "--done": Math.min(1, week / AIM) } as React.CSSProperties}>
            <span className="train" aria-hidden="true">
              <svg viewBox="0 0 48 28">
                <path d="M3 8h14v12H3zM19 4h9v16h-9zM28 11h12a5 5 0 0 1 5 5v4H28z" />
                <path d="M34 11V5h5v6" />
                <circle cx="9" cy="22" r="4" />
                <circle cx="23" cy="22" r="4" />
                <circle cx="37" cy="22" r="4" />
              </svg>
            </span>
            <output>
              <Mark built />
              {week}/{AIM}
            </output>
          </div>
          <Avatar maker="mara" />
        </div>
      </header>

      <div className="view" onPointerDownCapture={swipeFrom} onPointerUp={swipeTo}>
        <div className="stage" data-scene="" data-world="" data-turn="0" data-hour="0">
          <div className="still" data-still="" />
        </div>
        <div className="orbit" data-orbit="" />
        <nav className="signs" aria-label="Lessons on the planet" data-part="navigation">
          {lessons
            .filter((lesson) => lesson.spot)
            .map((lesson) => (
              <button type="button" className="sign tip" data-part="button" data-pin={lesson.spot} data-built={lesson.published || undefined} data-pointed={(view === "lessons" && lesson.id === pointed) || undefined} aria-current={lesson.id === chosen || undefined} onClick={() => choose(lesson.id, "world")} key={lesson.spot}>
                <Mark built={lesson.published} />
                {lesson.tag}
                <span className="sr">: {lesson.name}</span>
                {justNow(lesson) && <span className="badge" data-part="badge" data-status="positive">just now</span>}
                <span className="tip-tag" role="tooltip" data-part="tooltip">
                  {lesson.published ? `${lesson.week} finished this week` : "Being built"}
                </span>
              </button>
            ))}
        </nav>
      </div>

      <main className="desk-main">
        <div className="desk-world" id="panel-world" role="tabpanel" aria-labelledby="tab-world" hidden={view !== "world"}>
          <div className="desk-tray" role="region" aria-label="Box of drafts" data-clear={above ? undefined : ""}>
            <h2 className="tray-title">In the box</h2>
            {boxed.length ? (
              <ul className="drafts">
                {boxed.map((lesson) => (
                  <li key={lesson.id}>
                    <article className="card draft" data-part="card" aria-current={lesson.id === chosen || undefined} onPointerDown={grab(lesson.id)} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}>
                      <span className="grip" aria-hidden="true" />
                      <button type="button" className="draft-name" onClick={() => choose(lesson.id)}>
                        {lesson.name}
                      </button>
                      <p>
                        Ages {lesson.age}, {lesson.minutes} min
                      </p>
                    </article>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="nobody">The box is empty.</p>
            )}
          </div>
          <div className="desk-sheet" data-clear={above ? undefined : ""}>
            <Sheet
              lesson={one}
              lessons={lessons}
              above={above}
              key={one.id}
              onChange={(made) => setLessons(change(lessons, one.id, () => made))}
              onPlace={(spot) => place(one.id, spot)}
              onPublish={() => out(one.id)}
              onRevert={() => setLessons(revert(lessons, one.id))}
              onPicking={(on) => picking(on)}
              onTakeOff={() => setAsked(one.id)}
            />
          </div>
        </div>

        <div className="desk-board" id="panel-lessons" role="tabpanel" aria-labelledby="tab-lessons" hidden={view !== "lessons"}>
          <div className="card board" data-part="card" data-clear={above ? undefined : ""}>
            <div className="board-tools">
              <div className="search">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="10" cy="10" r="7" />
                  <path d="m15.5 15.5 5 5" />
                </svg>
                <input type="search" className="input" data-part="search" placeholder="Find a lesson" aria-label="Find a lesson" value={query} onChange={(event) => setQuery(event.target.value)} />
                <button type="button" className="clear" aria-label="Clear the search" onClick={() => setQuery("")} />
              </div>
              <div className="segments" data-part="segmented" role="group" aria-label="State">
                {["all", "published", "draft", "box"].map((id) => (
                  <button type="button" className="segment" aria-pressed={state === id} onClick={() => setState(id)} key={id}>
                    {id === "all" ? "All" : id === "box" ? "Box" : STATES[id as keyof typeof STATES]}
                  </button>
                ))}
              </div>
              <select className="select" data-part="select" aria-label="Age" value={age} onChange={(event) => setAge(event.target.value)}>
                <option value="all">All ages</option>
                {AGES.map((each) => (
                  <option value={each} key={each}>
                    Ages {each}
                  </option>
                ))}
              </select>
              <button type="button" className="button button-main" data-part="button" onClick={fresh}>
                New lesson
              </button>
            </div>
            <div className="table-wrap" role="region" aria-label="All lessons" tabIndex={0}>
              <table className="table" data-part="table">
                <thead>
                  <tr>
                    {COLUMNS.map((name) => (
                      <th scope="col" className={FIGURES.includes(name) ? "num" : undefined} aria-sort={name === "State" ? "ascending" : undefined} key={name}>
                        <button type="button" className="sort">
                          {name === "State" ? (
                            <>
                              {/* A flag stands for the word where there is no room for it. */}
                              <span className="word">{name}</span>
                              <Mark built />
                            </>
                          ) : (
                            name
                          )}
                        </button>
                      </th>
                    ))}
                    <th scope="col">
                      <span className="sr">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lessons.map((lesson, i) => (
                    <tr style={{ "--i": i } as React.CSSProperties} key={lesson.id} hidden={!found.includes(lesson)} aria-current={lesson.id === chosen || undefined} onPointerEnter={() => setPointed(lesson.id)} onFocus={() => setPointed(lesson.id)}>
                      <td>
                        <button type="button" className="row-name" onClick={() => choose(lesson.id, "world")}>
                          {lesson.name}
                        </button>
                        <span className="row-more">
                          Ages {lesson.age}, {lesson.minutes} min
                        </span>
                      </td>
                      <td>
                        <span className="maker">
                          <Avatar maker={lesson.maker} small />
                          <span className="word">{MAKERS[lesson.maker].split(" ")[0]}</span>
                        </span>
                      </td>
                      <td>{lesson.age}</td>
                      <td className="num">{lesson.minutes}</td>
                      <td className="num">{lesson.here}</td>
                      <td className="num">{lesson.week}</td>
                      <td>
                        <State lesson={lesson} />
                      </td>
                      <td>
                        <details className="menu" data-part="menu">
                          <summary className="button button-round" aria-label={`Actions for ${lesson.name}`}>
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M5 12h.01M12 12h.01M19 12h.01" />
                            </svg>
                          </summary>
                          <div className="menu-list">
                            <button type="button" className="menu-item" onClick={() => choose(lesson.id, "world")}>
                              {lesson.spot ? "Show on the planet" : "Open to place it"}
                            </button>
                            <button type="button" className="menu-item" onClick={() => copy(lesson)}>
                              Make a copy
                            </button>
                            {lesson.spot && (
                              <button type="button" className="menu-item" data-tone="danger" data-open="takeoff" onClick={() => setAsked(lesson.id)}>
                                Take off the planet
                              </button>
                            )}
                          </div>
                        </details>
                      </td>
                    </tr>
                  ))}
                  {!found.length && (
                    <tr className="none">
                      <td colSpan={COLUMNS.length + 1}>
                        <div className="empty" data-part="empty">
                          <p>No lesson matches.</p>
                          <button
                            type="button"
                            className="button"
                            data-part="button"
                            onClick={() => {
                              setQuery("");
                              setState("all");
                              setAge("all");
                            }}
                          >
                            Show all lessons
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      <div className="desk-note" role="status">
        {note && (
          <div className="message" data-part="message" data-status="positive" key={note.n}>
            <p>{note.text}</p>
            {note.back && (
              <button
                type="button"
                className="button"
                data-part="button"
                onClick={() => {
                  setLessons(note.back!);
                  setNote(undefined);
                }}
              >
                Undo
              </button>
            )}
            <button type="button" className="button button-round" data-part="button" data-dismiss="" aria-label="Dismiss">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {held?.moved && (
        <div className="card draft ghost" aria-hidden="true" style={{ left: held.x, top: held.y }}>
          {lessons.find((lesson) => lesson.id === held.id)?.name}
        </div>
      )}

      <dialog className="card dialog" data-part="dialog" data-name="takeoff" aria-labelledby="takeoff-title">
        <h2 id="takeoff-title">Take it off the planet?</h2>
        <p>“{(lessons.find((lesson) => lesson.id === asked) ?? one).name}” goes back into the box. Children will not find it until it is published again.</p>
        <div className="actions" data-end="">
          <button type="button" className="button" data-part="button" data-close="" onClick={() => (off(asked || one.id), setAsked(""))}>
            Take it off
          </button>
          <button type="button" className="button button-main" data-part="button" data-close="" onClick={() => setAsked("")}>
            Keep it there
          </button>
        </div>
      </dialog>
      <App />
    </div>
  );
}
