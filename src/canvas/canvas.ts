// The endless canvas: what stands where, how it moves under a hand, and when it is drawn.
// The DOM page under it stays the source of truth; this is its second drawing
// (docs/ARCHITECTURE.md, The canvas).

import gsap from "gsap";
import { createJudge } from "../frame-rate";
import { createFlightClock, curveOf, shapeOf, type Box, type FlightClock } from "../motion/flight";
import { measuring, meter } from "../meter";
import { createVideoJudge } from "./video-judge";
import styles from "./canvas.module.css";
import { gather, type Gathering } from "./gather";
import { approach, rubber, RUN, settleAt, soften, spring, velocityOf, type Sample } from "./glide";
import { createLabel } from "./labels";
import { lattice } from "./lattice";
import { cellAt, cellsAround, layoutFor, placeOf, ASPECT, type Layout, type Point } from "./layout";
import { createMedia, type Media } from "./media";
import { toHold } from "./hold";
import { CURVE, DRIFT, DURATION, EASE, FLARE, GATHER, OPENING, PULL, SHEEN, SPRING, registerEases } from "./motion";
import { bend, focalOf, inside, quadOf, radiusOf, type Camera, type Pose, type Quad } from "./projection";
import { createRoom, RADIUS, type Lamp, type Rgb, type Slab } from "./room";
import { boxOf, clamp, lampsOf, lerp, poseSlabs, shownOf, smooth, spillOnto, type Standing } from "./slabs";
import { canvasRefusal } from "./support";
import type { CanvasHandle, CanvasOptions, Direction, Face, Mode, Place, Trial } from "./types";

/** The steps of quality, from the highest: each gives up something for the frame rate. */
const QUALITY = [
  { ratio: 2, videos: { laptop: 6, tablet: 3, phone: 1 }, field: 6, mirrored: true },
  { ratio: 1.5, videos: { laptop: 5, tablet: 3, phone: 1 }, field: 6, mirrored: true },
  { ratio: 1.25, videos: { laptop: 4, tablet: 2, phone: 1 }, field: 10, mirrored: true },
  { ratio: 1, videos: { laptop: 4, tablet: 2, phone: 1 }, field: 14, mirrored: false },
];

const flat: Pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0 };
const noQuad = (): Quad => [
  { x: 0, y: 0 },
  { x: 0, y: 0 },
  { x: 0, y: 0 },
  { x: 0, y: 0 },
];

/** How far the panel flown into is lifted out of its place, in the room's pixels. */
const LIFT_Z = 24;
const travelling = curveOf(CURVE.travel);
/** The clock of a flight nobody else follows. */
const ownClock = (towards: 1 | -1) => createFlightClock({ now: performance.now(), lift: DURATION.press * 1000, grow: DURATION.fly * 1000, curve: travelling, towards });

/** The flight into a panel or out of it, kept while the panel is flown into. */
type Way = {
  slab: Standing;
  /** Where the canvas stood as the panel was pressed: where it comes back to. */
  home: Point;
  /** The panel's face as it is lifted out of its place, on the screen. */
  face: Box;
  /** Screen pixels for each pixel of the room, at the face. */
  scale: number;
  /** What the bend of the room makes of the panel's place, given up along the way. */
  err: Point;
  shape: ReturnType<typeof shapeOf>;
  clock: FlightClock;
  /** How far along the clock the canvas is drawn. */
  shown: number;
  /** Another takes the panel's face along: the canvas draws the room without it. */
  carried: boolean;
  lifted: number;
  flat: Pose;
  distance: number;
  /** Told once the flight has landed; unset once it has. */
  done?: (arrived: boolean) => void;
};

let swatch: CanvasRenderingContext2D | undefined;

/** Any CSS colour as the values a page shows. */
function rgbOf(colour: string): Rgb {
  const context = (swatch ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })!);
  context.fillStyle = "#808080";
  context.fillStyle = colour;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

/**
 * Builds the canvas inside `container`, which has a size and a position of its own.
 * Null where it cannot run (see `canvasRefusal`): the owner's grid stays.
 */
export function createCanvas(container: HTMLElement, options: CanvasOptions): CanvasHandle | null {
  if (!options.panels.length || canvasRefusal()) return null;
  registerEases();

  /** The panels as they were given, and with what the visitor has changed (setChanged). */
  const panels = options.panels;
  let named = panels;
  const accents = panels.map((panel) => rgbOf(panel.accent));

  const root = document.createElement("div");
  root.className = styles.root;
  root.setAttribute("aria-hidden", "true");
  const holder = document.createElement("div");
  holder.className = styles.media;
  const stage = document.createElement("canvas");
  stage.className = styles.stage;
  root.append(holder, stage);
  container.append(root);
  const frontLabel = createLabel(root);
  const pointedLabel = createLabel(root);
  const ring = document.createElement("div");
  ring.className = styles.ring;
  ring.dataset.ring = "";
  root.append(ring);
  let ringed = false;

  let room: ReturnType<typeof createRoom>;
  try {
    room = createRoom(stage, panels.length);
  } catch {
    root.remove();
    return null;
  }

  // A container not yet given a size is laid out as a small window until it has one.
  const size = () => ({ width: Math.max(240, root.clientWidth), height: Math.max(240, root.clientHeight) });
  let layout: Layout = layoutFor(size().width, size().height);
  let media: Media[] = [];

  /* ---------------------------------------------------------------- state */

  const place: Point = { x: 0, y: 0 };
  const last: Point = { x: 0, y: 0 };
  const velocity: Point = { x: 0, y: 0 };
  /** A throw or a step on its way, as a spring. */
  let run: { from: Point; speed: Point; to: Point; omega: number; start: number } | null = null;
  /** Where a wheel is taking the room. */
  let chase: Point | null = null;
  let wheelFrom: Point | null = null;
  let wheelRest = 0;
  let travel: { tween: gsap.core.Tween; to: Point; done(arrived: boolean): void } | null = null;
  let drag: {
    id: number;
    x: number;
    y: number;
    place: Point;
    at: number;
    moved: boolean;
    samples: Sample[];
    under: Standing | null;
  } | null = null;
  let pointer: { x: number; y: number; kind: string } | null = null;
  let pointed: Standing | null = null;
  const tilt = { x: 0, y: 0 };

  let gathered: (Gathering & { slugs: string[]; centre: Point; left: Point }) | null = null;
  const zoom = { value: 1 };
  /** 0 on the endless canvas, 1 where matches stand gathered. */
  const calm = { value: 0 };
  let pull = 0;
  /** How far a flight into a panel has come: 0 on the canvas, 1 when it covers the window. */
  const dive = { e: 0 };
  let way: Way | null = null;
  let target: Standing | null = null;

  const slabs = new Map<string, Standing>();
  const spare: Slab[] = [];
  let front: Standing | null = null;
  let frontSlug: string | null | undefined;
  const accent = [0, 0, 0] as [number, number, number];
  const accentAim = [0, 0, 0] as [number, number, number];
  const accentShown = { value: 0, aim: 0 };

  const light = { value: options.mode === "light" ? 1 : 0 };
  /** The ground as the page has it now, and until when it may still be changing. */
  let ground = rgbOf(getComputedStyle(root).backgroundColor);
  let changing = 0;
  /** The ground of the theme flown into, which the room turns to. */
  let into = options.into ? rgbOf(options.into) : null;
  let paused = options.paused ?? options.reducedMotion ?? false;
  let reduced = options.reducedMotion ?? false;
  let asleep = false;
  let gone = false;
  let dirty = true;
  let listening = false;
  let touched = performance.now();
  let drifting = false;
  let moved = false;
  let opened = !options.opening;
  let holding = typeof options.opening === "function" ? options.opening : null;
  let step = 0;
  /** What the measuring page has changed, never set for a visitor (`__rupaBench`). */
  let trial: Trial | undefined;
  let judge: ReturnType<typeof createJudge> | null = null;
  let readout: ReturnType<typeof meter>;
  /** The previews have a judge of their own: they fall behind while the canvas holds its rate. */
  const videos = options.governor === false ? null : createVideoJudge(() => choose());
  let tallied = 0;
  /** When the frame before was judged; 0 after a rest. */
  let judged = 0;
  let scheduled = 0;
  let started = performance.now();
  let frames = 0;
  let ready = false;
  let scripts: number[] = [];
  const sampled: number[] = [];
  const tweened = new Set<object>();

  const invalidate = () => {
    dirty = true;
  };

  function tween(target_: object, vars: gsap.TweenVars) {
    tweened.add(target_);
    const update = vars.onUpdate;
    return gsap.to(target_, {
      overwrite: "auto",
      ...vars,
      onUpdate: () => {
        update?.();
        invalidate();
      },
    });
  }

  /* -------------------------------------------------------------- places */

  const themeAt = (column: number, row: number) => lattice(column, row, panels.length);

  const placeInCells = (): Place => {
    // In flight, the place it will come back to.
    const at = gathered ? gathered.left : (way?.home ?? place);
    const row = at.y / layout.pitch.y;
    return { column: at.x / layout.pitch.x - layout.shift * row, row };
  };

  const fromCells = ({ column, row }: Place): Point => ({
    x: (column + layout.shift * row) * layout.pitch.x,
    y: row * layout.pitch.y,
  });

  /** The nearest place of a theme to a point, at least `clear` places away. */
  function placeOfTheme(theme: number, from: Point, clear = 0): Point {
    const here = cellAt(layout, from.x, from.y);
    let best: Point = from;
    let nearest = Infinity;
    for (let row = here.row - 4; row <= here.row + 4; row++) {
      for (let column = here.column - panels.length - 2; column <= here.column + panels.length + 2; column++) {
        if (themeAt(column, row) !== theme) continue;
        const at = placeOf(layout, column, row);
        const distance = Math.hypot((at.x - from.x) / layout.pitch.x, (at.y - from.y) / layout.pitch.y);
        if (distance >= clear && distance < nearest) [nearest, best] = [distance, at];
      }
    }
    return best;
  }

  /* --------------------------------------------------------------- slabs */

  function mediaOf(theme: number) {
    let made = media[theme];
    if (!made) {
      const panel = panels[theme];
      made = createMedia(panel[layout.view], theme, ASPECT[layout.view], holder, {
        changed: invalidate,
        refused: () => {
          setPaused(true);
          options.onPlayRefused?.();
        },
      });
      media[theme] = made;
    }
    return made;
  }

  function stand(key: string, theme: number, at: Point): Standing {
    const made = spare.pop() ?? room.slab();
    made.show(true);
    const slab: Standing = {
      key,
      theme,
      room: made,
      at: { ...at },
      depth: 0,
      dim: 1,
      from: { x: at.x, y: at.y, depth: 0, dim: 1 },
      t: 1,
      ghost: false,
      lit: 1,
      answer: 0,
      press: 0,
      flare: 0,
      sheen: -1,
      throwing: 0,
      aim: 0,
      now: { x: at.x, y: at.y, depth: 0, dim: 1 },
      pose: { ...flat },
      quad: noQuad(),
      middle: 0,
      far: 0,
      light: 0,
      seen: false,
    };
    slabs.set(key, slab);
    if (pictured(slab)) mediaOf(theme).load();
    return slab;
  }

  function remove(slab: Standing) {
    gsap.killTweensOf(slab);
    tweened.delete(slab);
    slab.room.show(false);
    spare.push(slab.room);
    slabs.delete(slab.key);
    if (pointed === slab) pointed = null;
    if (front === slab) front = null;
    if (target === slab) target = null;
  }

  /** How far from the middle a slab can stand and still be seen. */
  const reach = () => ({
    x: (layout.width / 2) * zoom.value + layout.pitch.x * 0.75,
    y: (layout.height / 2) * zoom.value + layout.pitch.y * 0.75,
  });

  /** Whether a slab's still is held. On the endless canvas every slab that stands is near
      the view; a gathering stands every match, however far, and holds only those that are. */
  function pictured(slab: Standing) {
    if (!gathered || slab.seen) return true;
    const { x, y } = reach();
    return Math.abs(slab.now.x - place.x) < x && Math.abs(slab.now.y - place.y) < y;
  }

  /** The endless canvas holds only the slabs in view and a ring around them. */
  function fill() {
    if (gathered || dive.e > 0) return;
    const { x, y } = reach();
    // A little ahead of where it is going, and never more than a place: a long flight
    // passes what lies further on too fast for it to be missed.
    const lead = {
      x: clamp(velocity.x * 0.12, -layout.pitch.x, layout.pitch.x),
      y: clamp(velocity.y * 0.12, -layout.pitch.y, layout.pitch.y),
    };
    const cells = cellsAround(layout, place.x + lead.x, place.y + lead.y, x + Math.abs(lead.x), y + Math.abs(lead.y));
    const wanted = new Set<string>();
    for (const { column, row } of cells) {
      const key = `${column},${row}`;
      wanted.add(key);
      if (!slabs.has(key)) stand(key, themeAt(column, row), placeOf(layout, column, row));
    }
    const left: number[] = [];
    for (const slab of [...slabs.values()]) {
      if (wanted.has(slab.key)) continue;
      // One still on its way stays until it has arrived or left the view.
      if (slab.t < 1 && Math.abs(slab.now.x - place.x) < x && Math.abs(slab.now.y - place.y) < y) continue;
      remove(slab);
      left.push(slab.theme);
    }
    // A still's texture is held only for the slabs that stand.
    if (!left.length) return;
    const standing = new Set([...slabs.values()].map((slab) => slab.theme));
    for (const theme of left) if (!standing.has(theme)) media[theme]?.unload();
  }

  /** Sends a slab from where it is now to where it now belongs. */
  function send(slab: Standing, at: Point, depth: number, dim: number, duration: number, delay: number) {
    slab.from = { ...slab.now };
    slab.at = { ...at };
    slab.depth = depth;
    slab.dim = dim;
    gsap.killTweensOf(slab, "t");
    if (!duration) {
      slab.t = 1;
      invalidate();
      return;
    }
    slab.t = 0;
    tween(slab, { t: 1, duration, delay, ease: EASE.travel, overwrite: false });
  }

  /* ------------------------------------------------------------ movement */

  function stop() {
    run = null;
    chase = null;
    window.clearTimeout(wheelRest);
    wheelFrom = null;
    if (travel) {
      const { tween: flight, done } = travel;
      travel = null;
      flight.kill();
      done(false);
    }
  }

  /** The visitor did something: drifting stops and the opening is over. */
  function touch() {
    touched = performance.now();
    drifting = false;
    invalidate();
    if (moved) return;
    moved = true;
    release();
    options.onMove?.();
  }

  const bounds = () =>
    gathered && {
      minX: gathered.centre.x - gathered.reach.x,
      maxX: gathered.centre.x + gathered.reach.x,
      minY: gathered.centre.y - gathered.reach.y,
      maxY: gathered.centre.y + gathered.reach.y,
    };

  /** Where a hand has taken the room, with the resistance of a gathering's edges. */
  function held(x: number, y: number): Point {
    const edge = bounds();
    if (!edge) return { x, y };
    const give = layout.width * 0.16;
    return { x: rubber(x, edge.minX, edge.maxX, give), y: rubber(y, edge.minY, edge.maxY, give) };
  }

  const within = (at: Point): Point => {
    const edge = bounds();
    if (!edge) return at;
    return { x: clamp(at.x, edge.minX, edge.maxX), y: clamp(at.y, edge.minY, edge.maxY) };
  };

  function springTo(to: Point, speed: Point, omega: number) {
    if (reduced) {
      place.x = to.x;
      place.y = to.y;
      run = null;
    } else {
      run = { from: { ...place }, speed, to, omega, start: performance.now() };
    }
    invalidate();
  }

  /** Lets go of the room at a speed. */
  function throwFrom(speed: Point, start: Point) {
    const rate = Math.hypot(speed.x, speed.y);
    const projected = { x: place.x + speed.x * RUN, y: place.y + speed.y * RUN };
    const still = reduced ? { x: place.x, y: place.y } : projected;
    if (gathered) {
      const to = within(still);
      const out = to.x !== still.x || to.y !== still.y;
      springTo(to, speed, out ? 9 : 1 / RUN);
    } else if (layout.device !== "laptop") {
      springTo(settleAt(layout, start, reduced ? place : projected), speed, rate > 350 ? 1 / RUN : 8);
    } else if (rate > 30) {
      springTo(still, speed, 1 / RUN);
    }
  }

  /** The flight of the camera along one curve to a place. */
  function travelTo(to: Point, duration: number, ease: string): Promise<boolean> {
    stop();
    return new Promise((resolve) => {
      if (reduced) {
        fade(() => {
          place.x = last.x = to.x;
          place.y = last.y = to.y;
        });
        resolve(true);
        return;
      }
      const from = { ...place };
      const way = { p: 0 };
      const flight = tween(way, {
        p: 1,
        duration,
        ease,
        onUpdate: () => {
          place.x = lerp(from.x, to.x, way.p);
          place.y = lerp(from.y, to.y, way.p);
        },
        onComplete: () => {
          travel = null;
          resolve(true);
        },
      });
      travel = { tween: flight, to, done: resolve };
    });
  }

  /** Under reduced motion a flight is a short fade: the change happens while unseen. */
  function fade(change: () => void) {
    gsap.killTweensOf(stage);
    tweened.add(stage);
    gsap.set(stage, { opacity: 0 });
    change();
    invalidate();
    gsap.to(stage, { opacity: 1, duration: DURATION.fade, ease: "none" });
  }

  /* -------------------------------------------------------------- frames */

  const isMoving = () =>
    !!(drag?.moved || run || chase || travel || way?.done) || Math.hypot(velocity.x, velocity.y) > 40;

  /** `seconds` smooths; `elapsed` is the time that in truth has passed, for speeds. */
  function advance(seconds: number, elapsed: number, now: number) {
    const hand = trial?.hand?.();
    if (hand) {
      Object.assign(place, fromCells(hand));
      invalidate();
    }
    if (run) {
      const t = (now - run.start) / 1000;
      const x = spring(run.from.x, run.speed.x, run.to.x, run.omega, t);
      const y = spring(run.from.y, run.speed.y, run.to.y, run.omega, t);
      place.x = x.x;
      place.y = y.x;
      if (Math.hypot(x.x - run.to.x, y.x - run.to.y) < 0.4 && Math.hypot(x.v, y.v) < 6) {
        place.x = run.to.x;
        place.y = run.to.y;
        run = null;
      }
      invalidate();
    }
    if (chase) {
      place.x = approach(place.x, chase.x, seconds, 0.075);
      place.y = approach(place.y, chase.y, seconds, 0.075);
      if (Math.hypot(chase.x - place.x, chase.y - place.y) < 0.4) {
        place.x = chase.x;
        place.y = chase.y;
        chase = null;
      }
      invalidate();
    }

    drifting =
      (trial ? trial.drift : !paused && now - touched > DRIFT.after * 1000) && !reduced && !gathered && !way && !drag && !run && !chase && !travel;
    if (drifting) {
      // It gathers its speed over two seconds, along a gentle slant.
      const speed = DRIFT.speed * (trial ? 1 : smooth(0, 2000, now - touched - DRIFT.after * 1000));
      place.x += speed * 0.93 * seconds;
      place.y += speed * 0.37 * seconds;
      invalidate();
    }

    // Nor is a flight, in which the camera moves and the slabs do not lag behind it.
    if (way) velocity.x = velocity.y = pull = 0;
    else if (seconds > 0) {
      // A drift is not a movement to lag behind.
      const x = drifting ? 0 : (place.x - last.x) / elapsed;
      const y = drifting ? 0 : (place.y - last.y) / elapsed;
      velocity.x = approach(velocity.x, x, seconds, 0.06);
      velocity.y = approach(velocity.y, y, seconds, 0.06);
      if (Math.abs(velocity.x) < 1) velocity.x = 0;
      if (Math.abs(velocity.y) < 1) velocity.y = 0;
      const wanted = reduced ? 0 : Math.min(1, Math.hypot(velocity.x, velocity.y) / 2600);
      pull = approach(pull, wanted, seconds, 0.2);
      if (pull < 0.002) pull = 0;
      if (velocity.x || velocity.y || pull) invalidate();
    }
    last.x = place.x;
    last.y = place.y;
  }

  function camera(): Camera {
    const focal = focalOf(layout);
    const distance = way ? way.distance : focal * zoom.value * (1 + PULL * pull);
    return { focal, distance, width: layout.width, centre: layout.centre };
  }

  function arrange(view: Camera, seconds: number) {
    // The slab under the pointer turns a little towards it.
    const towards = { x: 0, y: 0 };
    if (pointed && pointer && !reduced) {
      const [a, b, c] = pointed.quad;
      towards.x = clamp((pointer.x - (a.x + b.x) / 2) / Math.max(1, (b.x - a.x) / 2), -1, 1);
      towards.y = clamp((pointer.y - (b.y + c.y) / 2) / Math.max(1, (c.y - b.y) / 2), -1, 1);
    }
    const lean = 4 * (Math.PI / 180);
    const tiltX = approach(tilt.x, towards.y * lean, seconds, 0.09);
    const tiltY = approach(tilt.y, towards.x * lean, seconds, 0.09);
    if (Math.abs(tiltX - tilt.x) + Math.abs(tiltY - tilt.y) > 0.00005) invalidate();
    tilt.x = tiltX;
    tilt.y = tiltY;

    front = poseSlabs(slabs.values(), {
      layout,
      view,
      place,
      velocity,
      zoom: zoom.value,
      gathered: calm.value,
      reduced,
      target,
      lift: way?.lifted ?? 0,
      flat: way?.flat ?? null,
      lightFrom: way?.home ?? place,
      pointed,
      tilt,
    });
  }

  /** The uniforms of each slab, and the lamps they throw. */
  function dress(seconds: number): Lamp[] {
    const standing = [...slabs.values()];
    const alone = layout.device !== "laptop";
    for (const slab of standing) {
      const uniforms = slab.room.uniforms;
      const own = mediaOf(slab.theme);
      const texture = own.texture();
      uniforms.uMap.value = texture;
      uniforms.uHasMap.value = texture ? 1 : 0;
      uniforms.uCrop.value.copy(own.crop);
      uniforms.uMiddle.value = slab.far;
      // Flown into, it loses its rim: it is the theme's page soon.
      const flatness = slab === target ? (way?.lifted ?? 0) : 0;
      uniforms.uFlat.value = flatness;
      // The corners keep their 12 px on screen, whatever size the slab is drawn at.
      uniforms.uRadius.value = RADIUS / (slab.pose.scale ?? 1);
      uniforms.uShown.value = shownOf(slab);
      // Once lifted, a carried panel is drawn over the canvas and not by it: the two overlap
      // for two pictures, so that neither way shows a hole between them.
      const carried = slab === target && !!way?.carried && way.shown > way.clock.lift + 32;
      uniforms.uOpacity.value = carried ? 0 : 1;
      uniforms.uAnswer.value = Math.min(1, slab.answer + slab.flare);
      uniforms.uSheen.value = slab.sheen;
      if (!texture && slab.seen) invalidate();
      spillOnto(
        slab,
        standing,
        layout,
        (other) => (sampled[other.theme] ? Math.min(1, other.light + other.flare) * (1 - flatness) : 0),
        uniforms.uNear.value,
      );

      // On a laptop every slab is a lamp; on a smaller screen only the one in front.
      const throwing = !alone || slab === front ? 1 : 0;
      [slab.throwing, slab.aim] = alone ? soften(slab.throwing, slab.aim, throwing, seconds, DURATION.light) : [1, 1];
      if (alone && Math.abs(slab.throwing - throwing) > 0.01) invalidate();
      slab.room.show(slab.seen);
      slab.room.place(slab.pose, carried ? 0 : slab.light);
    }
    return lampsOf(standing, turned(), (theme) => !!sampled[theme]);
  }

  /** How far the room has turned from the shell's ground to the theme's: early in a flight,
      before anything of the room is left beside the panel that is not yet the theme's. */
  const turned = () => (way ? smooth(0, 0.8, way.lifted) : 0);

  /** Which previews play: those in view, nearest the middle first, as many as are held. */
  function choose() {
    const quality = QUALITY[step];
    const most = Math.min(quality.videos[layout.device], videos?.most ?? Infinity);
    const wanted = new Set<number>();
    if (!paused && !asleep && !document.hidden && opened && trial?.videos !== false) {
      if (dive.e >= 1 && target) wanted.add(target.theme);
      else {
        const near = [...slabs.values()].filter((slab) => slab.seen && !slab.ghost).sort((a, b) => a.middle - b.middle);
        for (const slab of near) {
          if (wanted.size >= most) break;
          wanted.add(slab.theme);
        }
      }
    }
    media.forEach((own, theme) => own.play(wanted.has(theme)));
    trim(wanted, most);
  }

  /** When each preview last played or stood. */
  const used: number[] = [];

  /** Only the nearest are held: as many videos as may play, and as many again. */
  function trim(wanted: ReadonlySet<number>, most: number) {
    const standing = new Map<number, { distance: number; inView: boolean; pictured: boolean }>();
    for (const slab of slabs.values()) {
      const at = standing.get(slab.theme);
      standing.set(slab.theme, {
        distance: Math.min(at?.distance ?? Infinity, slab.middle),
        inView: !!at?.inView || slab.seen,
        pictured: !!at?.pictured || pictured(slab),
      });
    }
    const now = performance.now();
    const videos = media.flatMap((own, id) => {
      if (!own.video) return [];
      const here = standing.get(id);
      if (here || wanted.has(id)) used[id] = now;
      return [{ id, playing: wanted.has(id), inView: !!here?.inView, distance: here?.distance ?? Infinity, used: used[id] ?? 0 }];
    });
    const kept = toHold(videos, 2 * most);
    for (const { id } of videos) if (!kept.has(id)) media[id].letGo();
    // What stands near shows its still until its video has a picture.
    for (const [theme, at] of standing) {
      if (at.pictured) mediaOf(theme).load();
      else media[theme]?.unload();
    }
  }

  function colours(now: number) {
    media.forEach((own, theme) => {
      const texture = own.texture();
      if (!texture) return;
      const read = sampled[theme];
      // Twenty readings a second are more than light needs.
      if (read && (read === own.version + 1 || now - readAt[theme] < 50)) return;
      room.sample(own.row, texture, own.crop);
      sampled[theme] = own.version + 1;
      readAt[theme] = now;
    });
  }
  /** When each preview's colours were last read. */
  const readAt: number[] = [];

  function render(seconds: number, now: number) {
    const before = performance.now();
    fill();
    const view = camera();
    arrange(view, seconds);
    if (trial?.light !== false) colours(now);
    const lamps = dress(seconds);

    const wanted = front ? accents[front.theme] : null;
    for (let i = 0; i < 3; i++) {
      const to = wanted ? wanted[i] : accent[i];
      const [next, aim] = soften(accent[i], accentAim[i], to, seconds, DURATION.light);
      const there = Math.abs(to - next) <= 0.004 && Math.abs(to - aim) <= 0.004;
      if (!there) invalidate();
      accent[i] = there ? to : next;
      accentAim[i] = there ? to : aim;
    }
    const shownTo = wanted ? 1 : 0;
    [accentShown.value, accentShown.aim] = soften(accentShown.value, accentShown.aim, shownTo, seconds, DURATION.light);
    if (Math.abs(accentShown.value - shownTo) > 0.01) invalidate();

    const mix = light.value;
    // Read until the window has passed, and once after it: a slow frame may be the only one.
    if (changing) {
      ground = rgbOf(getComputedStyle(root).backgroundColor);
      if (now >= changing) changing = 0;
      invalidate();
    }
    const turn = turned();
    const scenery = {
      distance: view.distance,
      focal: view.focal,
      centre: layout.centre,
      floorTop: layout.floorTop,
      // The ground, the mist, and the floor turn to the ground of the theme flown into.
      ground: (into ? ground.map((value, i) => lerp(value, into![i], turn)) : ground) as Rgb,
      accent,
      accentShown: accentShown.value * (1 - turn),
      light: mix,
      floor: 1 - turn,
      mirrored: QUALITY[step].mirrored,
      shade: 1 - turn,
      time: (now - started) / 1000,
      fog: { x: layout.pitch.x * zoom.value, y: layout.pitch.y * zoom.value },
      lamps,
    };
    for (let draws = trial?.draws ?? 1; draws > 0; draws--) room.draw(scenery, trial);
    frames++;
    name(now);
    const slug = front ? panels[front.theme].slug : null;
    if (slug !== frontSlug) {
      frontSlug = slug;
      options.onFront?.(slug);
    }
    // The first picture: the theme in front is drawn, or nothing matches and the room is dark.
    if (!ready && (front ? mediaOf(front.theme).texture() : gathered?.slugs.length === 0)) {
      ready = true;
      options.onReady?.();
    }
    scripts.push(performance.now() - before);
    if (scripts.length > 600) scripts = scripts.slice(-300);
  }

  function name(now: number) {
    const speed = Math.hypot(velocity.x, velocity.y);
    const window_ = { width: layout.width, height: layout.height };
    const quiet = !way && speed < 500 && opened && (!holding || moved) && now - started > 300;
    frontLabel.show(quiet && front && front.lit > 0.9 ? named[front.theme] : null, front?.quad, window_);
    const other = pointed && pointed !== front && !pointed.ghost ? pointed : null;
    pointedLabel.show(quiet && other ? named[other.theme] : null, other?.quad, window_);
    const around = ringed && front && !front.ghost && !way ? boxOf(front.quad) : null;
    ring.toggleAttribute("data-shown", !!around);
    if (around) {
      ring.style.width = `${around.right - around.left + 12}px`;
      ring.style.height = `${around.bottom - around.top + 12}px`;
      ring.style.transform = `translate3d(${around.left - 6}px, ${around.top - 6}px, 0)`;
    }
  }

  /** Twice a second, what the playing previews have dropped goes to their judge. */
  function watch(now: number) {
    if (!videos || now - tallied < 500) return;
    const counts = media.flatMap((own) => own?.tally() ?? []);
    // A long silence is a page that was away.
    if (now - tallied > 2000) videos.rest();
    else {
      const frames = counts.reduce((sum, one) => sum + one.frames, 0);
      videos.count(now - tallied, counts.length, frames, counts.reduce((sum, one) => sum + one.dropped, 0));
    }
    tallied = now;
  }

  function tick(_time: number, delta: number) {
    const now = performance.now();
    const seconds = Math.min(0.05, delta / 1000);
    // While something is being tried, neither judge takes a step of its own.
    if (judged && !trial) judge?.frame(now - judged);
    judged = now;
    if (!trial) watch(now);
    advance(seconds, delta / 1000, now);
    if (way?.done) fly_on(way, now, delta);
    if (pointer && !drag && isMoving()) point();
    // Where nothing can be pointed at, the slab that rests in the middle is the one that answers;
    // in flight, the one flown into.
    if (!hovers.matches) answer(way ? target : opened && !isMoving() && !drag ? front : null);
    if (now - scheduled > 200 && Math.hypot(velocity.x, velocity.y) < 900) {
      scheduled = now;
      choose();
    }
    if (!dirty && !awaitingDrift(now)) return;
    dirty = false;
    render(seconds, now);
  }

  /**
   * The seconds before the drift, on a phone or a tablet, while a preview plays: every frame
   * is drawn, though only every second one holds a new picture. Left idle every other frame,
   * a phone's graphics card lowers its clock until the drawing no longer fits its frame, and
   * nearly every one is late (docs/research/frame-times.md). The drift draws every frame from
   * then on, so this costs no more than it does, for no longer than it waits.
   */
  const awaitingDrift = (now: number) =>
    layout.device !== "laptop" && !reduced && !paused && !gathered && now - touched <= DRIFT.after * 1000 && media.some((own) => own?.playing);

  function listen(on: boolean) {
    if (on === listening) return;
    listening = on;
    if (on) gsap.ticker.add(tick);
    else {
      gsap.ticker.remove(tick);
      judge?.rest();
      videos?.rest();
      judged = 0;
    }
  }

  /* ------------------------------------------------------------- pointer */

  const local = (event: { clientX: number; clientY: number }) => {
    const box = stage.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  /** The slab at a point of the window: of those there, the one that stands nearest. */
  function slabAt(x: number, y: number): Standing | null {
    if (y > layout.floorTop) return null;
    let best: Standing | null = null;
    for (const slab of slabs.values()) {
      // One still dark takes no press; one held behind the sentence does.
      if (!slab.seen || slab.ghost || slab.lit < 0.1) continue;
      if (inside(slab.quad, { x, y }) && (!best || slab.pose.z > best.pose.z)) best = slab;
    }
    return best;
  }

  function answer(slab: Standing | null) {
    if (slab === pointed) return;
    if (pointed) tween(pointed, { answer: 0, duration: DURATION.small, ease: EASE.settle, overwrite: false });
    pointed = slab;
    if (slab) {
      gsap.killTweensOf(slab, "answer,sheen");
      tween(slab, { answer: 1, duration: DURATION.small, ease: EASE.settle, overwrite: false });
      if (!reduced) {
        slab.sheen = 0;
        tween(slab, {
          sheen: 1,
          duration: SHEEN.duration,
          ease: SHEEN.ease,
          overwrite: false,
          onComplete: () => {
            slab.sheen = -1;
            invalidate();
          },
        });
      }
    }
    root.toggleAttribute("data-pointing", !!slab);
    invalidate();
  }

  const hovers = window.matchMedia("(hover: hover) and (pointer: fine)");

  function point() {
    if (!pointer || pointer.kind === "touch" || !hovers.matches || way) return;
    answer(slabAt(pointer.x, pointer.y));
  }

  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button > 0 || way) return;
    const at = local(event);
    stop();
    touched = performance.now();
    drifting = false;
    const under = slabAt(at.x, at.y);
    drag = { id: event.pointerId, x: at.x, y: at.y, place: { ...place }, at: event.timeStamp, moved: false, samples: [], under };
    stage.setPointerCapture(event.pointerId);
    if (under) tween(under, { press: 1, duration: DURATION.press, ease: EASE.settle, overwrite: false });
    invalidate();
  }

  function move(event: PointerEvent) {
    const at = local(event);
    pointer = { ...at, kind: event.pointerType };
    if (!drag || drag.id !== event.pointerId) {
      // A hand over the canvas has not left it alone.
      touched = performance.now();
      drifting = false;
      point();
      invalidate();
      return;
    }
    const dx = at.x - drag.x;
    const dy = at.y - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      root.dataset.dragging = "";
      options.onDrag?.();
      if (drag.under) tween(drag.under, { press: 0, duration: DURATION.small, overwrite: false });
      answer(null);
      touch();
    }
    // The room follows the hand one for one at the plane of the slab in front.
    const view = camera();
    const scale = view.distance / view.focal;
    const next = held(drag.place.x - dx * scale, drag.place.y - dy * scale);
    place.x = next.x;
    place.y = next.y;
    drag.samples.push({ t: event.timeStamp, x: place.x, y: place.y });
    if (drag.samples.length > 12) drag.samples.shift();
    touched = performance.now();
    invalidate();
  }

  function up(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    const ended = drag;
    drag = null;
    delete root.dataset.dragging;
    if (ended.under) tween(ended.under, { press: 0, duration: DURATION.small, ease: EASE.settle, overwrite: false });
    if (ended.moved) {
      throwFrom(velocityOf(ended.samples, event.timeStamp), ended.place);
    } else if (event.type === "pointerup" && ended.under && event.timeStamp - ended.at < 800) {
      options.onPress?.(panels[ended.under.theme].slug);
    } else if (layout.device !== "laptop" && !gathered) {
      // A touch that stopped a throw between two places leaves it on one.
      springTo(settleAt(layout, place, place), { x: 0, y: 0 }, SPRING.snap);
    }
    invalidate();
  }

  function leave(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    pointer = null;
    if (!drag && !way) answer(null);
  }

  function wheel(event: WheelEvent) {
    // A pinch on a trackpad arrives as a wheel with Control: the page's own zoom keeps it.
    if (event.ctrlKey) return;
    event.preventDefault();
    if (way || drag) return;
    const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? layout.height : 1;
    const view = camera();
    const scale = (unit * view.distance) / view.focal;
    if (!wheelFrom) {
      stop();
      wheelFrom = { ...place };
      options.onDrag?.();
    }
    const aim = chase ?? place;
    const next = held(aim.x + event.deltaX * scale, aim.y + event.deltaY * scale);
    if (reduced) {
      place.x = next.x;
      place.y = next.y;
    } else {
      chase = next;
    }
    touch();
    window.clearTimeout(wheelRest);
    wheelRest = window.setTimeout(() => {
      const from = wheelFrom ?? place;
      const aimed = chase ?? place;
      wheelFrom = null;
      chase = null;
      if (gathered) springTo(within(aimed), { x: 0, y: 0 }, SPRING.free);
      else if (layout.device !== "laptop") springTo(settleAt(layout, from, aimed), { x: 0, y: 0 }, SPRING.snap);
      else springTo(aimed, { x: 0, y: 0 }, SPRING.free);
    }, 160);
  }

  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("pointerleave", leave);
  stage.addEventListener("wheel", wheel, { passive: false });
  const lost = (event: Event) => {
    event.preventDefault();
    listen(false);
    options.onLost?.();
  };
  stage.addEventListener("webglcontextlost", lost);

  /* -------------------------------------------------------------- opening */

  /** The lights come on, one slab after another from the middle outward. */
  function open() {
    if (opened || gone) return;
    opened = true;
    const box = holding?.();
    const own = root.getBoundingClientRect();
    render(0, performance.now());
    const order = [...slabs.values()].sort((a, b) => a.middle - b.middle);
    const centre = box && { x: (box.left + box.right) / 2 - own.left, y: (box.top + box.bottom) / 2 - own.top };
    const under = centre && !moved ? order.find((slab) => inside(slab.quad, centre)) : undefined;
    order.forEach((slab, i) => {
      const [a, b, c, d] = slab.quad;
      const behind =
        !!box &&
        !moved &&
        Math.max(b.x, c.x) > box.left - own.left &&
        Math.min(a.x, d.x) < box.right - own.left &&
        Math.max(c.y, d.y) > box.top - own.top &&
        Math.min(a.y, b.y) < box.bottom - own.top;
      tween(slab, {
        lit: slab === under ? OPENING.under : behind ? OPENING.held : 1,
        duration: reduced ? 0 : DURATION.light,
        delay: reduced ? 0 : Math.min(i * OPENING.each, OPENING.whole - DURATION.light),
        ease: EASE.settle,
        overwrite: false,
      });
    });
    choose();
  }

  function release() {
    holding = null;
    if (!opened) return;
    for (const slab of slabs.values()) {
      if (slab.lit >= 1) continue;
      gsap.killTweensOf(slab, "lit");
      tween(slab, { lit: 1, duration: reduced ? 0 : DURATION.light, ease: EASE.settle, overwrite: false });
    }
    invalidate();
  }

  /* -------------------------------------------------------------- gather */

  function setMatches(slugs: readonly string[] | null) {
    stop();
    touched = performance.now();
    drifting = false;
    const duration = reduced ? 0 : DURATION.fly;
    const apply = () => (slugs === null ? clear(duration) : collect(slugs, duration));
    if (reduced) fade(apply);
    else apply();
    invalidate();
  }

  function collect(slugs: readonly string[], duration: number) {
    const themes = slugs.map((slug) => panels.findIndex((panel) => panel.slug === slug)).filter((theme) => theme >= 0);
    if (!gathered && !themes.length) {
      // Nothing matches: the room goes dark where it stands.
      gathered = { offsets: [], zoom: 1, reach: { x: 0, y: 0 }, slugs: [], centre: { ...place }, left: { ...place } };
    }
    const left = gathered?.left ?? { ...place };
    const centre = gathered?.centre ?? { ...place };
    const group = themes.length ? gather(themes.length, layout) : { offsets: [], zoom: 1, reach: { x: 0, y: 0 } };
    gathered = { ...group, slugs: themes.map((theme) => panels[theme].slug), centre, left };

    // Each match comes from the slab of its theme nearest the middle, or out of the mist.
    const free = new Set(slabs.values());
    themes.forEach((theme, i) => {
      const at = { x: centre.x + group.offsets[i].x, y: centre.y + group.offsets[i].y };
      let slab: Standing | null = null;
      for (const one of free) {
        if (one.theme === theme && (!slab || (one.ghost ? 1 : 0) - (slab.ghost ? 1 : 0) || one.middle < slab.middle)) slab = one;
      }
      if (!slab) {
        slab = stand(`g${theme}:${performance.now()}`, theme, at);
        slab.now = { x: at.x, y: at.y, depth: -900, dim: 0 };
      }
      free.delete(slab);
      slab.ghost = false;
      send(slab, at, 0, 1, duration, Math.min(i * GATHER.each, GATHER.most));
    });
    // The rest go dark and fall back into the mist, where they stood.
    for (const slab of free) {
      if (slab.ghost) continue;
      slab.ghost = true;
      send(slab, { x: slab.now.x, y: slab.now.y }, -620, 0.07, duration, 0);
    }
    answer(null);
    tween(zoom, { value: group.zoom, duration, ease: EASE.travel });
    tween(calm, { value: 1, duration, ease: EASE.travel });
    // Seen from the top of the group, which is the middle where the whole of it stands.
    const start = { x: centre.x, y: centre.y - group.reach.y };
    if (Math.hypot(place.x - start.x, place.y - start.y) > 1) void travelTo(start, DURATION.fly, EASE.travel);
  }

  /** The endless canvas comes back, at the place it was left. */
  function clear(duration: number) {
    if (!gathered) return;
    const { left } = gathered;
    gathered = null;
    const before = [...slabs.values()];
    const free = new Set(before);
    for (const slab of before) {
      slabs.delete(slab.key);
      slab.key = `old:${slab.key}`;
      slabs.set(slab.key, slab);
    }
    const x = layout.width / 2 + layout.pitch.x * 0.75;
    const y = layout.height / 2 + layout.pitch.y * 0.75;
    const cells = cellsAround(layout, left.x, left.y, x, y)
      .map((cell) => ({ ...cell, ...placeOf(layout, cell.column, cell.row) }))
      .sort((a, b) => Math.hypot(a.x - left.x, a.y - left.y) - Math.hypot(b.x - left.x, b.y - left.y));
    cells.forEach(({ column, row, x: cx, y: cy }, i) => {
      const theme = themeAt(column, row);
      const at = { x: cx, y: cy };
      // A slab that was gathered flies back to a place of its theme; others come out of the mist.
      let slab: Standing | null = null;
      for (const one of free) if (one.theme === theme && (!slab || (slab.ghost && !one.ghost))) slab = one;
      if (slab) {
        free.delete(slab);
        slabs.delete(slab.key);
        slab.key = `${column},${row}`;
        slabs.set(slab.key, slab);
      } else {
        slab = stand(`${column},${row}`, theme, at);
        slab.now = { x: at.x, y: at.y, depth: -900, dim: 0 };
      }
      slab.ghost = false;
      send(slab, at, 0, 1, duration, Math.min(i * GATHER.each, GATHER.most));
    });
    for (const slab of free) {
      slab.ghost = true;
      send(slab, { x: slab.now.x, y: slab.now.y }, -900, 0, duration, 0);
    }
    tween(zoom, { value: 1, duration, ease: EASE.travel });
    tween(calm, { value: 0, duration, ease: EASE.travel });
    void travelTo(left, DURATION.fly, EASE.travel);
  }

  /* -------------------------------------------------------------- flights */

  const indexOf = (slug: string) => panels.findIndex((panel) => panel.slug === slug);

  /** The slab of a theme nearest the middle, among those that stand. */
  function standingOf(theme: number) {
    let best: Standing | null = null;
    for (const slab of slabs.values()) {
      if (slab.theme === theme && !slab.ghost && (!best || slab.middle < best.middle)) best = slab;
    }
    return best;
  }

  function flyTo(slug: string, duration: number = DURATION.fly, ease: string = EASE.travel): Promise<boolean> {
    const theme = indexOf(slug);
    if (theme < 0 || way) return Promise.resolve(false);
    touch();
    if (gathered) {
      const slab = standingOf(theme);
      return slab ? travelTo(within(slab.at), duration, ease) : Promise.resolve(false);
    }
    return travelTo(placeOfTheme(theme, travel?.to ?? place), duration, ease);
  }

  async function pick(): Promise<string | null> {
    if (way || !panels.length) return null;
    const all = gathered ? gathered.slugs : panels.map((panel) => panel.slug);
    const current = front ? panels[front.theme].slug : null;
    const candidates = all.length > 1 ? all.filter((slug) => slug !== current) : all;
    const slug = candidates[Math.floor(Math.random() * candidates.length)];
    if (!slug) return null;
    touch();
    let arrived: boolean;
    if (gathered) {
      arrived = await flyTo(slug, DURATION.pick, EASE.spin);
    } else {
      // Far enough that the room rushes past: a place of the theme several places off.
      const theme = indexOf(slug);
      const angle = Math.random() * Math.PI * 2;
      const far = {
        x: place.x + Math.cos(angle) * layout.pitch.x * 5,
        y: place.y + Math.sin(angle) * layout.pitch.y * 5,
      };
      arrived = await travelTo(placeOfTheme(theme, far), DURATION.pick, EASE.spin);
    }
    if (!arrived) return null;
    const landed = standingOf(indexOf(slug));
    if (landed && !reduced) {
      // It stops in front and lights the room.
      tween(landed, { flare: FLARE.strength, duration: DURATION.small, ease: EASE.settle, overwrite: false });
      tween(landed, { flare: 0, duration: DURATION.light * 2, delay: DURATION.small, ease: FLARE.ease, overwrite: false });
    }
    return slug;
  }

  /** The face of `slab` as a flight lifts it, with the canvas at `home`, and what follows from it. */
  function wayOf(slab: Standing, home: Point, clock: FlightClock, carried: boolean): Way {
    const focal = focalOf(layout);
    const distance = focal * zoom.value;
    const bent = bend(slab.at.x - home.x, slab.at.y - home.y, radiusOf(layout), 1, 1 - calm.value);
    const flat: Pose = { x: bent.x, y: bent.y, z: LIFT_Z, rx: 0, ry: 0 };
    const box = boxOf(quadOf(flat, layout.slab, { focal, distance, width: layout.width, centre: layout.centre }));
    const face = { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
    return {
      slab,
      home: { ...home },
      face,
      scale: focal / (distance - LIFT_Z),
      err: { x: home.x - (slab.at.x - bent.x), y: home.y - (slab.at.y + bent.y) },
      shape: shapeOf(face, { width: layout.width, height: layout.height }, RADIUS),
      clock,
      shown: 0,
      carried,
      lifted: 0,
      flat,
      distance,
    };
  }

  /** Where the flight has the room at `flight.shown`: the panel, the camera, and the place,
      which goes to the panel's while the camera comes nearer, one movement. */
  function steer(flight: Way) {
    const { lift, grow, curve } = flight.clock;
    flight.lifted = lift ? Math.min(1, flight.shown / lift) : 1;
    const p = curve(Math.max(0, flight.shown - lift) / grow);
    dive.e = p;
    const { film } = flight.shape(p);
    const scale = flight.scale * film.scale;
    const x = (film.x + (flight.face.width * film.scale) / 2 - layout.width / 2) / scale;
    const y = (layout.centre - film.y - (flight.face.height * film.scale) / 2) / scale;
    flight.flat = { x, y, z: LIFT_Z, rx: 0, ry: 0 };
    flight.distance = LIFT_Z + focalOf(layout) / scale;
    place.x = last.x = flight.slab.at.x - x + (1 - p) * flight.err.x;
    place.y = last.y = flight.slab.at.y + y + (1 - p) * flight.err.y;
    invalidate();
  }

  /** The most of the flight that one frame goes through, in ms, after the frame before it. */
  let before = 16;
  /** One frame of a flight. What a halt of the thread has left behind is caught up over the
      frames after it, at no more than two and a half times the pace, and not in one jump. On the
      way back out of the carrier, which halts for nothing, the canvas is at once where that is:
      the place it leaves empty under the carrier would be seen beside it. */
  function fly_on(flight: Way, now: number, delta: number) {
    const most = flight.carried && flight.clock.towards === -1 ? Infinity : Math.max(40, 2.5 * Math.min(before, delta));
    before = delta;
    const want = flight.clock.state(now).at;
    flight.shown += clamp(want - flight.shown, -most, most);
    steer(flight);
    const end = flight.clock.towards === 1 ? flight.clock.lift + flight.clock.grow : 0;
    if (flight.shown === end && want === end) arrive(flight);
  }

  /** The flight is over, in the panel or out of it. */
  function arrive(flight: Way) {
    const { done } = flight;
    flight.done = undefined;
    if (flight.clock.towards === 1) {
      root.dataset.inside = "";
      choose();
    } else {
      // Exactly where it was left: of two panels as near the middle, the same one stays in front.
      Object.assign(place, flight.home);
      Object.assign(last, flight.home);
      way = null;
      target = null;
      dive.e = 0;
      delete root.dataset.inside;
      scheduled = 0;
      answer(null);
      options.onLeft?.();
    }
    invalidate();
    done?.(true);
  }

  /** A flight under way is over without having arrived. */
  function land() {
    const done = way?.done;
    if (way) way.done = undefined;
    done?.(false);
  }

  /** Flies on into the panel of `way`, or out of it, along `clock`, else along its own. */
  function fly(towards: 0 | 1, clock?: FlightClock): Promise<boolean> {
    const flight = way!;
    const under = !!flight.done;
    land();
    if (clock) {
      flight.clock = clock;
      flight.carried = true;
    } else if (under) flight.clock.turn(towards ? 1 : -1, performance.now());
    else flight.clock = ownClock(towards ? 1 : -1);
    return new Promise((resolve) => {
      flight.done = resolve;
      if (!reduced) return invalidate();
      fade(() => {
        flight.shown = towards ? flight.clock.lift + flight.clock.grow : 0;
        steer(flight);
      });
      arrive(flight);
    });
  }

  function enter(slug?: string, clock?: FlightClock): Promise<boolean> {
    const theme = slug === undefined ? front?.theme : indexOf(slug);
    if (theme === undefined || theme < 0) return Promise.resolve(false);
    // Into one panel at a time: another is entered from the canvas, after the way back.
    if (way) {
      if (way.slab.theme !== theme) return Promise.resolve(false);
      return way.clock.towards === 1 && !way.done ? Promise.resolve(true) : fly(1, clock);
    }
    stop();
    drag = null;
    touch();
    const slab = bring(theme);
    if (!slab) return Promise.resolve(false);
    target = slab;
    // It answers at once: it lifts and lights up.
    answer(slab);
    way = wayOf(slab, place, clock ?? ownClock(1), !!clock);
    scheduled = 0;
    return fly(1, clock ?? way.clock);
  }

  /** The slab of a theme that stands, the canvas brought to it where none is in sight. */
  function bring(theme: number): Standing | null {
    let slab = standingOf(theme);
    if ((!slab || !slab.seen) && !gathered) {
      const at = placeOfTheme(theme, place);
      place.x = last.x = at.x;
      place.y = last.y = at.y;
      fill();
      arrange(camera(), 0);
      slab = standingOf(theme);
    }
    return slab;
  }

  /** The face of a panel as a flight lifts it, and its picture: of the one flown into, where
      it was pressed. */
  function face(slug?: string): Face | null {
    let at = way;
    if (!at) {
      const theme = slug === undefined ? front?.theme : indexOf(slug);
      const slab = theme === undefined || theme < 0 ? null : bring(theme);
      if (!slab) return null;
      stop();
      at = wayOf(slab, place, ownClock(1), false);
    }
    const theme = at.slab.theme;
    return { slug: panels[theme].slug, box: at.face, radius: RADIUS, still: panels[theme][layout.view].still, video: mediaOf(theme).video };
  }

  function resurface(atOnce = false): Promise<void> {
    wake();
    gsap.killTweensOf(root);
    tweened.add(root);
    root.style.pointerEvents = "";
    if (atOnce) root.style.opacity = "1";
    if (root.style.opacity === "" || root.style.opacity === "1") return Promise.resolve();
    return new Promise((resolve) => {
      gsap.to(root, { opacity: 1, duration: reduced ? DURATION.fade : DURATION.small, ease: "none", onComplete: () => resolve(), onInterrupt: () => resolve() });
    });
  }

  /** The flight out, once one is under way: asked for again, it keeps its pace. */
  let outbound: Promise<boolean> = Promise.resolve(false);
  function back(clock?: FlightClock): Promise<boolean> {
    void resurface();
    touched = performance.now();
    if (!clock && way?.done && way.clock.towards === -1) return outbound;
    if (!way) return Promise.resolve(false);
    scheduled = 0;
    return (outbound = fly(0, clock));
  }

  function rest() {
    void resurface(true);
    if (!way) return;
    land();
    Object.assign(place, way.home);
    Object.assign(last, way.home);
    way = null;
    target = null;
    dive.e = 0;
    delete root.dataset.inside;
    answer(null);
    invalidate();
  }

  function reveal(): Promise<void> {
    // The page covers the window by now: what a slow device has yet to draw of the way in is
    // over, not left wherever sleep finds it.
    if (way?.done && way.clock.towards === 1) {
      way.shown = way.clock.lift + way.clock.grow;
      steer(way);
      // No frame may come before the sleep: the panels are set where the end has them.
      arrange(camera(), 0);
      arrive(way);
    }
    return new Promise((resolve) => {
      tweened.add(root);
      root.style.pointerEvents = "none";
      gsap.to(root, {
        opacity: 0,
        duration: reduced ? DURATION.fade : DURATION.small,
        ease: "none",
        overwrite: true,
        onComplete: () => {
          sleep();
          resolve();
        },
        // Turned back before it was gone: the promise still settles.
        onInterrupt: () => resolve(),
      });
    });
  }

  /* -------------------------------------------------------------- the rest */

  function setPaused(next: boolean) {
    paused = next;
    drifting = false;
    touched = performance.now();
    // Called from a press, the videos start within it, which a phone may ask for.
    choose();
    invalidate();
  }

  function sleep() {
    asleep = true;
    readout?.hide(true);
    listen(false);
    choose();
  }

  function wake() {
    if (gone) return;
    asleep = false;
    readout?.hide(false);
    if (!document.hidden) listen(true);
    scheduled = 0;
    invalidate();
  }

  function visibility() {
    if (document.hidden) {
      listen(false);
      choose();
    } else if (!asleep) wake();
  }
  document.addEventListener("visibilitychange", visibility);

  function fit() {
    const ratio = Math.min(window.devicePixelRatio || 1, trial?.ratio ?? QUALITY[step].ratio);
    room.resize(layout.width, layout.height, ratio, QUALITY[step].field, layout.centre);
    invalidate();
  }

  const watcher = new ResizeObserver(() => {
    const { width, height } = size();
    if (width === layout.width && height === layout.height) return;
    const cells = placeInCells();
    const matches = gathered?.slugs ?? null;
    // A flight under way lands at once: in the panel on the way in, out of it on the way out.
    const flight = way;
    const inside_ = flight && flight.clock.towards === 1 ? flight.slab.theme : null;
    land();
    way = null;
    target = null;
    dive.e = 0;
    if (flight && inside_ === null) {
      delete root.dataset.inside;
      options.onLeft?.();
    }
    const view = layout.view;
    layout = layoutFor(width, height);
    stop();
    drag = null;
    for (const slab of [...slabs.values()]) remove(slab);
    if (view !== layout.view) {
      for (const own of media) own?.dispose();
      media = [];
      sampled.length = 0;
    }
    room.setSlabSize(layout.slab.width, layout.slab.height);
    const at = fromCells(cells);
    place.x = last.x = at.x;
    place.y = last.y = at.y;
    gathered = null;
    gsap.killTweensOf([zoom, calm]);
    zoom.value = 1;
    calm.value = 0;
    fit();
    fill();
    if (matches) collect(matches, 0);
    if (inside_ !== null) settle(inside_, flight!.carried);
    scheduled = 0;
  });

  /** The canvas stands in the panel of `theme`, as after a flight into it. */
  function settle(theme: number, carried: boolean) {
    arrange(camera(), 0);
    target = standingOf(theme);
    if (!target) return;
    way = wayOf(target, place, ownClock(1), carried);
    way.shown = way.clock.lift + way.clock.grow;
    steer(way);
    arrange(camera(), 0);
    root.dataset.inside = "";
  }

  room.setSlabSize(layout.slab.width, layout.slab.height);
  fit();
  if (options.place) Object.assign(place, fromCells(options.place));
  if (options.entered) {
    const theme = indexOf(options.entered);
    if (theme >= 0) Object.assign(place, placeOfTheme(theme, place));
  }
  Object.assign(last, place);
  fill();
  if (options.matches) collect(options.matches, 0);
  // The slab is the canvas's own to draw until a flight with a carrier takes it.
  if (options.entered) settle(indexOf(options.entered), false);
  watcher.observe(root);

  /** The room opens with its pictures in place, or after a moment without them. */
  async function begin() {
    await room.compile();
    if (gone) return;
    listen(!document.hidden && !asleep);
    if (opened) return;
    const since = performance.now();
    const wait = window.setInterval(() => {
      const loaded = [...slabs.values()].every((slab) => !slab.seen || mediaOf(slab.theme).texture());
      if (gone) window.clearInterval(wait);
      else if (loaded || performance.now() - since > 900) {
        window.clearInterval(wait);
        started = performance.now();
        open();
      }
    }, 40);
  }

  function govern(refresh: number) {
    readout = meter(window.location.hostname);
    readout?.hide(asleep);
    judge = createJudge({
      // A second's rate comes before the step it may bring, so the corner names the step it was drawn at.
      onRate: (rate) => readout?.show(rate, step),
      steps: QUALITY.length - 1,
      refresh,
      grace: 1500,
      // The slowest of frames are still frames: only a sleep of the machine is not one.
      gap: 5000,
      onStep: (next) => {
        step = next;
        fit();
        choose();
        options.onQuality?.(step);
      },
      onGiveUp: () => options.onTooSlow?.(),
    });
  }

  if (!opened) for (const slab of slabs.values()) slab.lit = 0;
  if (options.governor === false) void begin();
  else {
    // Before anything is drawn: a screen held to 30 frames a second (a phone saving
    // power) is told from a device that is slow to draw.
    const stamps: number[] = [];
    const count = (time: number) => {
      if (gone) return;
      stamps.push(time);
      if (stamps.length < 10) return void requestAnimationFrame(count);
      const gaps = stamps.slice(1).map((t, i) => t - stamps[i]).sort((a, b) => a - b);
      const gap = gaps[Math.floor(gaps.length / 2)];
      govern(gap > 31 && gap < 36 ? 30 : 60);
      void begin();
    };
    requestAnimationFrame(count);
  }

  const handle: CanvasHandle = {
    glide(dx, dy) {
      if (way) return;
      stop();
      touch();
      springTo(within({ x: place.x + dx, y: place.y + dy }), { x: velocity.x, y: velocity.y }, SPRING.snap);
    },
    step(direction: Direction) {
      if (way) return;
      const move_ = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[direction];
      const aim = run?.to ?? travel?.to ?? place;
      const speed = { x: velocity.x, y: velocity.y };
      if (travel) stop();
      touch();
      if (gathered) {
        let best: Point | null = null;
        let nearest = Infinity;
        for (const slab of slabs.values()) {
          if (slab.ghost) continue;
          const x = slab.at.x - aim.x;
          const y = slab.at.y - aim.y;
          const along = x * move_[0] + y * move_[1];
          if (along < 1) continue;
          const distance = along + Math.abs(x * move_[1] + y * move_[0]) * 2;
          if (distance < nearest) [nearest, best] = [distance, slab.at];
        }
        if (best) springTo(within(best), speed, SPRING.free);
        return;
      }
      const cell = cellAt(layout, aim.x, aim.y);
      springTo(placeOf(layout, cell.column + move_[0], cell.row + move_[1]), speed, SPRING.free);
    },
    flyTo: (slug) => flyTo(slug),
    pick,
    face,
    enter,
    back,
    rest,
    setInto(colour) {
      into = rgbOf(colour);
      invalidate();
    },
    reveal,
    resurface,
    setChanged(slugs) {
      const changed = new Set(slugs);
      named = panels.map((panel) => ({ ...panel, changed: changed.has(panel.slug) }));
      invalidate();
    },
    setRing(shown) {
      ringed = shown;
      invalidate();
    },
    setMatches,
    setPaused,
    setMode(mode: Mode, atOnce = false) {
      // The page may be a moment late with its own colours, and changes them over time, unless
      // the change is shown from outside: then they are there, and so is the canvas.
      changing = performance.now() + (atOnce ? 0 : DURATION.light * 1500);
      if (atOnce) ground = rgbOf(getComputedStyle(root).backgroundColor);
      tween(light, { value: mode === "light" ? 1 : 0, duration: atOnce ? 0 : reduced ? DURATION.fade : DURATION.light, ease: EASE.settle });
      invalidate();
    },
    setReducedMotion(next) {
      reduced = next;
      if (next) stop();
      invalidate();
    },
    setPlace(next: Place) {
      if (gathered) {
        gathered.left = fromCells(next);
        return;
      }
      stop();
      const at = fromCells(next);
      place.x = last.x = at.x;
      place.y = last.y = at.y;
      invalidate();
    },
    getPlace: placeInCells,
    front: () => (front ? panels[front.theme].slug : null),
    release,
    sleep,
    wake,
    inspect() {
      const report = room.report();
      const mean = scripts.reduce((sum, value) => sum + value, 0) / Math.max(1, scripts.length);
      const max = Math.max(0, ...scripts);
      scripts = [];
      return {
        front: front ? panels[front.theme].slug : null,
        place: placeInCells(),
        matches: gathered ? gathered.slugs : null,
        paused,
        asleep,
        inside: dive.e,
        moving: isMoving(),
        drifting,
        quality: step,
        playing: media.flatMap((own, theme) => (own?.playing ? [panels[theme].slug] : [])),
        held: {
          videos: media.filter((own) => own?.video).length,
          textures: media.reduce((sum, own) => sum + (own?.textures ?? 0), 0),
        },
        slabs: [...slabs.values()]
          .filter((slab) => slab.seen)
          .map((slab) => ({ slug: panels[slab.theme].slug, quad: slab.quad, ghost: slab.ghost, light: slab.light, opacity: slab.room.uniforms.uOpacity.value })),
        draws: report.draws,
        triangles: report.triangles,
        frames,
        uploads: media.reduce((sum, own) => sum + (own?.uploads ?? 0), 0),
        bytes: report.frame + report.targets + media.reduce((sum, own) => sum + (own?.bytes() ?? 0), 0),
        script: { mean, max },
      };
    },
    dispose() {
      if (gone) return;
      gone = true;
      stop();
      land();
      listen(false);
      window.clearTimeout(wheelRest);
      watcher.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      stage.removeEventListener("webglcontextlost", lost);
      for (const object of tweened) gsap.killTweensOf(object);
      for (const own of media) own?.dispose();
      room.dispose();
      readout?.remove();
      root.remove();
      delete window.__rupaBench;
    },
  };

  // The measuring page's hold on this canvas (src/measure/gallery.ts): there on a staging
  // address that asks for it, and nowhere else.
  if (measuring(window.location.hostname, window.location.search)) {
    window.__rupaBench = {
      canvas: handle,
      ticker: gsap.ticker,
      set(next) {
        trial = next;
        fit();
        choose();
        invalidate();
      },
    };
  }
  return handle;
}
