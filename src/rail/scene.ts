// The rail scene (docs/ARCHITECTURE.md): the steel rail, a hanger for each panel, and the
// panel's cloth, drawn in WebGL over the drawing. The panels stay where they are in the
// page, as links that can be focused and read; the scene reads where each one is painted
// and puts its metal and cloth exactly there. It draws only while something moves.
import {
  ACESFilmicToneMapping,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  SphereGeometry,
  CanvasTexture,
  LinearFilter,
  Vector2,
  Vector3,
  WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { DURATION, gsap, LIFT, LIGHT_REACH, PANEL_LAG } from "../motion";
import { resting, step, SWING, type Spring } from "../motion/spring";
import { drawAfter, halt } from "../motion/swing";
import { bendFor } from "./cloth";
import { governor } from "./governor";
import { roomLight } from "./light";
import { clothMaterial, clothUniforms, shadowMaterial, steel, turn } from "./materials";
import { hangerGeometry } from "./metal";
import { compose, toWorld, type Box } from "./mirror";
import { paintFace, type Face } from "./paint";
import { onRail, rail } from "./state";

export type SceneOptions = {
  /**
   * Where the visitor's first movement was, from the left of the window: the drawing
   * turns into metal from there. Without it the metal is there at once.
   */
  from?: number;
  /** A blow to a panel's hanger, as the metal reaches it. */
  push(item: Element, velocity: number): void;
  /** The device cannot hold its frame rate: the drawing stays from here on. */
  onGiveUp(): void;
};

/** Hangers and rails the scene has room for: every theme, and those being taken away. */
const HANGERS = 64;
const RAILS = 24;
/** The colours of the lamp that follows the pointer, and of the light that fills the drawing. */
type Rgb = [number, number, number];
const LIGHT: Record<"day" | "evening", { lamp: Rgb; cloth: Rgb; glow: Rgb; power: number; onCloth: number }> = {
  day: { lamp: [1, 0.95, 0.86], cloth: [1, 0.96, 0.9], glow: [0.9, 0.78, 0.5], power: 1.6, onCloth: 0.07 },
  evening: { lamp: [1, 0.76, 0.52], cloth: [1, 0.72, 0.44], glow: [0.95, 0.66, 0.34], power: 3.6, onCloth: 0.2 },
};
/** Seconds a ripple lasts in the cloth. */
const RIPPLE = 1.6;
/** How high above the wall's window the canvas reaches, as a share of the window. */
const OVERSCAN = 0.4;

/** A rail: how far down the gallery, from where to where, and how thick. */
type RailRow = { y: number; left: number; right: number; radius: number };

type Panel = {
  element: HTMLElement;
  cloth: HTMLElement;
  shadow: HTMLElement | null;
  image: HTMLImageElement | null;
  mesh: Mesh;
  under: Mesh;
  uniforms: ReturnType<typeof clothUniforms>;
  under_uniforms: ReturnType<typeof clothUniforms>;
  bend: Spring;
  held: Spring;
  holding: boolean;
  ripple: { x: number; y: number; age: number; strength: number };
  /** Where its top was last frame, and how fast it has been going. */
  last?: { x: number; y: number };
  history: { at: number; speed: number }[];
  pushed: boolean;
  /** Its place in the window's cloth, as CSS painted it: for the pointer. */
  placed: Matrix4;
  size: { width: number; height: number };
};

export function startScene(gallery: HTMLElement, options: SceneOptions): () => void {
  const canvas = document.createElement("canvas");
  canvas.className = "rail-scene";
  canvas.setAttribute("aria-hidden", "true");
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch {
    return () => {};
  }
  renderer.toneMapping = ACESFilmicToneMapping;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const fullRatio = Math.min(window.devicePixelRatio || 1, touch ? 1.75 : 2);
  let ratio = fullRatio;
  renderer.setPixelRatio(ratio);

  const probe = document.createElement("span");
  probe.hidden = true;
  gallery.append(probe);
  gallery.prepend(canvas);

  const camera = new OrthographicCamera(0, 1, 0, -1, 1, 4000);
  camera.position.z = 2000;
  const scene = new Scene();
  const lamp = new PointLight(0xffffff, 0, LIGHT_REACH, 0);
  scene.add(lamp);

  const shared = turn();
  const lampOnCloth = { colour: { value: new Vector3() }, strength: { value: 0 }, pointer: { value: new Vector2(-1e4, -1e4) } };
  const ink = { value: new Vector3() };
  let room: WebGLRenderTarget | undefined;
  let lampPower = 1;
  let clothLamp = 0;

  // The hangers, all drawn at once, and the rails with the rounded ends of the wall's rows.
  const hangerShape = hangerGeometry();
  const hangerFade = new InstancedBufferAttribute(new Float32Array(HANGERS), 1);
  hangerShape.setAttribute("fade", hangerFade);
  const hangerSteel = steel("hanger", shared);
  const hangers = new InstancedMesh(hangerShape, hangerSteel, HANGERS);

  const railShape = new CylinderGeometry(1, 1, 1, 24, 1, true).rotateZ(-Math.PI / 2);
  const railFade = new InstancedBufferAttribute(new Float32Array(RAILS), 1);
  const railGrow = new InstancedBufferAttribute(new Float32Array(RAILS), 1);
  railShape.setAttribute("fade", railFade);
  railShape.setAttribute("grow", railGrow);
  const railSteel = steel("rail", shared);
  const rails = new InstancedMesh(railShape, railSteel, RAILS);

  const capShape = new SphereGeometry(1, 16, 12);
  const capFade = new InstancedBufferAttribute(new Float32Array(RAILS * 2), 1);
  const capGrow = new InstancedBufferAttribute(new Float32Array(RAILS * 2), 1);
  capShape.setAttribute("fade", capFade);
  capShape.setAttribute("grow", capGrow);
  const caps = new InstancedMesh(capShape, railSteel, RAILS * 2);

  for (const mesh of [hangers, rails, caps]) {
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
  }

  let sheetShape = new PlaneGeometry(1, 1, 24, 32);
  const panels = new Map<HTMLElement, Panel>();
  const faces = new Map<string, Face & { texture: CanvasTexture; loaded: boolean }>();

  const gone = new AbortController();
  const listen = { signal: gone.signal, passive: true } as const;
  let lost = false;
  let disposed = false;
  let awake = false;
  let still = 0;
  let clock = 0;
  let signature = 0;
  const judge = governor();
  let quality = 0;

  // ---- colour and light ----------------------------------------------------------

  const pixel = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const colour = (name: string) => {
    probe.style.color = `var(--color-${name})`;
    return getComputedStyle(probe).color;
  };
  /** A token as the three numbers the screen shows. */
  const shown = (name: string) => {
    pixel.fillStyle = colour(name);
    pixel.fillRect(0, 0, 1, 1);
    const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
    return new Vector3(r / 255, g / 255, b / 255);
  };

  function relight() {
    const ground = shown("ground");
    const evening = ground.x + ground.y + ground.z < 1.5;
    ink.value.copy(shown("ink"));
    shared.ink.value.copy(ink.value);
    shared.paper.value.copy(ground);
    const light = LIGHT[evening ? "evening" : "day"];
    shared.glow.value.set(...light.glow);
    room?.dispose();
    room = roomLight(renderer, evening);
    scene.environment = room.texture;
    lamp.color.setRGB(...light.lamp);
    lampPower = light.power;
    clothLamp = light.onCloth;
    lampOnCloth.colour.value.set(...light.cloth);
    repaint();
  }

  function repaint() {
    for (const face of faces.values()) face.texture.dispose();
    faces.clear();
  }

  function face(panel: Panel) {
    const { element, cloth, image } = panel;
    const loaded = !image || (image.complete && image.naturalWidth > 0);
    // A copy being taken away has the same face as the panel it was made from.
    const key = [element.dataset.slug, cloth.offsetWidth, cloth.offsetHeight, !!cloth.querySelector(".altered")].join();
    let found = faces.get(key);
    if (!found || (loaded && !found.loaded)) {
      found?.texture.dispose();
      const painted = paintFace(cloth, ratio, colour);
      const texture = new CanvasTexture(painted.canvas);
      texture.generateMipmaps = false;
      texture.minFilter = LinearFilter;
      found = { ...painted, texture, loaded };
      faces.set(key, found);
    }
    return found;
  }

  // ---- the panels ------------------------------------------------------------------

  function panelOf(element: HTMLElement) {
    let found = panels.get(element);
    if (!found) {
      const cloth = element.querySelector<HTMLElement>(".cloth")!;
      const uniforms = clothUniforms(ink, lampOnCloth);
      const under_uniforms = clothUniforms(ink, lampOnCloth);
      // The same theme always hangs with the same creases.
      const seed = [...(element.dataset.slug ?? "")].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7) / 100;
      uniforms.uSeed.value = under_uniforms.uSeed.value = seed;
      const mesh = new Mesh(sheetShape, clothMaterial(uniforms));
      const under = new Mesh(sheetShape, shadowMaterial(under_uniforms));
      for (const each of [mesh, under]) {
        each.matrixAutoUpdate = false;
        each.frustumCulled = false;
        scene.add(each);
      }
      found = {
        element,
        cloth,
        shadow: element.querySelector(".cloth-shadow"),
        image: cloth.querySelector("img"),
        mesh,
        under,
        uniforms,
        under_uniforms,
        bend: { value: 0, velocity: 0 },
        held: { value: 0, velocity: 0 },
        holding: false,
        ripple: { x: 0, y: 0, age: RIPPLE, strength: 0 },
        history: [],
        pushed: false,
        placed: new Matrix4(),
        size: { width: 0, height: 0 },
      };
      panels.set(element, found);
    }
    return found;
  }

  function drop(panel: Panel) {
    for (const mesh of [panel.mesh, panel.under]) {
      scene.remove(mesh);
      (mesh.material as { dispose(): void }).dispose();
    }
    panels.delete(panel.element);
  }

  // ---- where the page has things ---------------------------------------------------

  /** Every box from the gallery down to an element, as one matrix; kept for a frame. */
  const places = new Map<HTMLElement, Matrix4>();
  function placeOf(element: HTMLElement): Matrix4 {
    if (element === gallery) return new Matrix4();
    let found = places.get(element);
    if (!found) {
      const parent = element.offsetParent as HTMLElement | null;
      const style = getComputedStyle(element);
      const box: Box = {
        left: element.offsetLeft,
        top: element.offsetTop,
        origin: style.transformOrigin,
        translate: style.translate,
        rotate: style.rotate,
        scale: style.scale,
        transform: style.transform,
      };
      found = compose(parent ? placeOf(parent).clone() : new Matrix4(), box);
      places.set(element, found);
    }
    return found;
  }

  /**
   * The canvas: the band the rail hangs in, or for a wall the window and a little more. A
   * panel carried from the wall may start above the rail's band, so a carry has the wall's.
   */
  const view = { top: 0, width: 0, height: 0 };
  const railView = () => gallery.querySelector<HTMLElement>(".rail-view")!;
  function layout() {
    const wall = gallery.dataset.arrangement === "wall" || !!gallery.querySelector("[data-carried]");
    const around = railView();
    const all = gallery.offsetHeight;
    const width = gallery.clientWidth;
    let top: number;
    let height: number;
    if (wall) {
      const seen = window.innerHeight;
      const from = -gallery.getBoundingClientRect().top;
      height = Math.min(all, Math.round(seen * (1 + 2 * OVERSCAN)));
      // Left where it is while the window stays inside it, so that it scrolls with the page.
      const holds = view.height === height && from >= view.top && from + seen <= view.top + view.height;
      top = holds ? view.top : Math.round(Math.min(Math.max(from - seen * OVERSCAN, 0), all - height));
    } else {
      // With room above for a panel lifted off the rail or let down onto it.
      top = Math.max(placeOf(around).elements[13] - 16 - LIFT, 0);
      const panel = gallery.querySelector<HTMLElement>(".hung:not([data-off]) .cloth, .empty-hanger");
      const reach = Math.max(around.offsetHeight + 72, (panel?.offsetWidth ?? 240) * 1.9);
      height = Math.min(reach + LIFT, all - top);
    }
    if (top !== view.top || width !== view.width || height !== view.height) {
      const sized = width !== view.width || height !== view.height;
      Object.assign(view, { top, width, height });
      canvas.style.top = `${top}px`;
      if (sized) {
        renderer.setSize(width, height);
        camera.right = width;
        camera.bottom = -height;
        camera.updateProjectionMatrix();
      }
    }
  }
  const down = new Matrix4();
  /** A place in the gallery, as a matrix of the scene. */
  const inScene = (place: Matrix4) => toWorld(down.makeTranslation(0, -view.top, 0).multiply(place).clone());

  // ---- the pointer's light and touch ------------------------------------------------

  const pointer = { x: 0, y: 0, lit: false, strength: 0, at: { x: 0, y: 0 } };
  const local = new Vector3();
  const back = new Matrix4();
  /** Where on a panel's cloth a point of the window is. */
  function onCloth(panel: Panel, clientX: number, clientY: number) {
    const bounds = gallery.getBoundingClientRect();
    back.copy(panel.placed).invert();
    return local.set(clientX - bounds.left, clientY - bounds.top, 0).applyMatrix4(back);
  }
  const under = (target: EventTarget | null) => {
    const element = (target as Element | null)?.closest?.<HTMLElement>(".hung");
    return element ? panels.get(element) : undefined;
  };

  let held: Panel | undefined;
  let brushed = { panel: undefined as Panel | undefined, x: 0, y: 0, at: 0 };
  window.addEventListener(
    "pointermove",
    (event) => {
      const bounds = gallery.getBoundingClientRect();
      pointer.x = event.clientX - bounds.left;
      pointer.y = event.clientY - bounds.top;
      if (!pointer.lit) Object.assign(pointer.at, { x: pointer.x, y: pointer.y });
      pointer.lit = true;
      const panel = under(event.target);
      // A pointer brushing the cloth sends a ripple out from where it is.
      if (panel && event.pointerType === "mouse" && !held && quality === 0) {
        const moved = Math.hypot(event.clientX - brushed.x, event.clientY - brushed.y);
        const fresh = panel !== brushed.panel || (panel.ripple.age > 0.34 && moved > 40);
        if (fresh) {
          const { x, y } = onCloth(panel, event.clientX, event.clientY);
          const pace = moved / Math.max(event.timeStamp - brushed.at, 16);
          Object.assign(panel.ripple, { x, y, age: 0, strength: Math.min(5 + pace * 6, 14) });
          brushed = { panel, x: event.clientX, y: event.clientY, at: event.timeStamp };
        }
      }
      wake();
    },
    { ...listen, capture: true },
  );
  window.addEventListener(
    "pointerdown",
    (event) => {
      const panel = under(event.target);
      if (!panel) return;
      held = panel;
      panel.holding = true;
      const { x, y } = onCloth(panel, event.clientX, event.clientY);
      panel.uniforms.uHeld.value.set(x, y, 0);
      wake();
    },
    { ...listen, capture: true },
  );
  const release = (event: PointerEvent) => {
    if (held) held.holding = false;
    held = undefined;
    // A finger that has left the screen takes its light with it.
    if (event.pointerType !== "mouse") pointer.lit = false;
    wake();
  };
  window.addEventListener("pointerup", release, { ...listen, capture: true });
  window.addEventListener("pointercancel", release, { ...listen, capture: true });
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      pointer.lit = false;
      wake();
    },
    listen,
  );

  // ---- the turn from drawing to metal ----------------------------------------------

  const reveal = { running: options.from !== undefined };
  let revealing: gsap.core.Tween | undefined;
  function begin() {
    if (options.from === undefined) return;
    const from = Math.min(Math.max(options.from - gallery.getBoundingClientRect().left, 0), view.width);
    shared.from.value = from;
    shared.front.value = 0;
    revealing = gsap.to(shared.front, {
      value: Math.max(from, view.width - from) + 80,
      duration: DURATION.scene,
      ease: "shears",
      onComplete: () => {
        reveal.running = false;
        shared.front.value = 1e6;
      },
    });
  }
  /** How much of what is at a place across the canvas has turned to metal. */
  const realAt = (x: number) => Math.min(Math.max((shared.front.value - Math.abs(x - shared.from.value)) / 120, 0), 1);

  // ---- one frame -------------------------------------------------------------------

  const hanger = new Matrix4();
  const offset = new Matrix4();
  const scaled = new Matrix4();
  const top = new Vector3();

  /**
   * A hanger on the rail, hung about the point of a box that its hook rests on, and
   * turned about it by the degrees it swings on its own.
   */
  function hang(box: HTMLElement, fade: number, swung = 0, forward = 0) {
    if (hangers.count >= HANGERS) return;
    const unit = box.offsetWidth / 100;
    hanger.copy(inScene(placeOf(box))).multiply(offset.makeTranslation(50 * unit, -6 * unit, 0));
    hanger.elements[14] += forward;
    if (swung) hanger.multiply(offset.makeRotationZ((-swung * Math.PI) / 180));
    hanger.multiply(scaled.makeScale(unit, unit, unit));
    hangers.setMatrixAt(hangers.count, hanger);
    hangerFade.setX(hangers.count++, fade);
  }

  /** How much of a panel is there, as it is hung up or taken away. */
  const opacityOf = (element: HTMLElement) => Number(getComputedStyle(element).opacity);

  /** Seconds since the rows of the wall, or the one rail, were last put up anew. */
  let railsFor = "";
  let railsAge = 10;
  /**
   * The first rail stays one rail through a rearranging: it goes to where it is wanted,
   * and draws in or runs out, while the rows below it are put up. In gallery measures.
   */
  let lead: RailRow | undefined;
  function follow(want: RailRow, seconds: number) {
    lead ??= { ...want };
    const ease = 1 - Math.exp(-seconds * 16);
    let going = false;
    for (const part of ["y", "left", "right", "radius"] as const) {
      lead[part] += (want[part] - lead[part]) * ease;
      if (Math.abs(want[part] - lead[part]) < 0.5) lead[part] = want[part];
      else going = true;
    }
    return going;
  }
  function putRails(rows: RailRow[], seconds: number) {
    const key = rows.map((row) => Math.round(row.y)).join();
    if (key !== railsFor) {
      // The rails of new rows sweep in whole, one row after another.
      if (railsFor) railsAge = 0;
      railsFor = key;
    } else railsAge += seconds;
    const going = rows.length > 0 && follow(rows[0], seconds);
    const wall = gallery.dataset.arrangement === "wall";
    rails.count = 0;
    caps.count = 0;
    rows.slice(0, RAILS).forEach((row, i) => {
      const { y, left, right, radius } = i === 0 ? lead! : row;
      const grown = i === 0 ? 1 : Math.min(Math.max((railsAge - i * 0.05) / DURATION.sheet, 0), 1);
      const eased = 1 - (1 - grown) ** 3;
      const down = y - view.top;
      hanger.makeScale(right - left, radius, radius).setPosition((left + right) / 2, -down, 0);
      rails.setMatrixAt(rails.count, hanger);
      railFade.setX(rails.count, 1);
      railGrow.setX(rails.count++, eased);
      if (!wall) return;
      for (const [x, there] of [[left, eased > 0.02], [right, eased > 0.98]] as const) {
        caps.setMatrixAt(caps.count, hanger.makeScale(radius, radius, radius).setPosition(x, -down, 0));
        capFade.setX(caps.count, there ? 1 : 0);
        capGrow.setX(caps.count++, 2);
      }
    });
    return going || railsAge < DURATION.sheet + rows.length * 0.05;
  }

  function frame(seconds: number) {
    if (lost || disposed) return (awake = false);
    clock += seconds;
    places.clear();
    layout();
    // Scrolled out of sight, nothing it could draw is seen; the next scroll wakes it.
    const seen = canvas.getBoundingClientRect();
    if (seen.bottom <= 0 || seen.top >= window.innerHeight) return (awake = false);
    let busy = reveal.running;
    let moving = 0;

    // The light follows the pointer, and fades when it leaves.
    const ease = 1 - Math.exp(-seconds * 14);
    pointer.at.x += (pointer.x - pointer.at.x) * ease;
    pointer.at.y += (pointer.y - pointer.at.y) * ease;
    pointer.strength += ((pointer.lit ? 1 : 0) - pointer.strength) * (1 - Math.exp(-seconds * 6));
    busy ||= Math.abs(pointer.x - pointer.at.x) + Math.abs(pointer.y - pointer.at.y) > 0.5 && pointer.lit;
    busy ||= Math.abs((pointer.lit ? 1 : 0) - pointer.strength) > 0.02;
    lamp.position.set(pointer.at.x, -(pointer.at.y - view.top), 90);
    lamp.intensity = lampPower * pointer.strength;
    lampOnCloth.pointer.value.set(pointer.at.x, -(pointer.at.y - view.top));
    lampOnCloth.strength.value = quality === 0 ? clothLamp * pointer.strength : 0;
    shared.travel.value = gallery.dataset.arrangement === "wall" ? 0 : rail.position;

    hangers.count = 0;
    const present = new Set<HTMLElement>();
    const rows = new Map<number, { left: number; right: number; width: number }>();
    let order = 0;
    let track: number[] | undefined;
    for (const element of gallery.querySelectorAll<HTMLElement>(".hung")) {
      // A panel filtered away has no box.
      const width = element.offsetWidth;
      if (!width) continue;
      present.add(element);
      const ghost = !!element.closest(".ghosts");
      if (!ghost) {
        const row = rows.get(element.offsetTop);
        const x = element.offsetLeft;
        if (!row) rows.set(element.offsetTop, { left: x, right: x + width, width });
        else Object.assign(row, { left: Math.min(row.left, x), right: Math.max(row.right, x + width) });
      }

      const panel = panelOf(element);
      // Far off the screen, and not on its way anywhere: where it is to the pixel is not
      // worth asking.
      if (!ghost && !element.style.transform) {
        track ??= placeOf(element.offsetParent as HTMLElement).elements;
        const x = track[12] + element.offsetLeft;
        const y = track[13] + element.offsetTop - view.top;
        if (x > view.width + width || x < -2 * width || y > view.height + 100 || y < -element.offsetHeight - 100) {
          panel.mesh.visible = panel.under.visible = false;
          panel.bend.value = panel.bend.velocity = 0;
          panel.last = undefined;
          panel.history.length = 0;
          continue;
        }
      }
      const { cloth } = panel;
      panel.placed.copy(placeOf(cloth));
      const size = { width: cloth.offsetWidth, height: cloth.offsetHeight };
      top.set(size.width / 2, 0, 0).applyMatrix4(panel.placed);
      const inWindow =
        top.x > -width && top.x < view.width + width && top.y - view.top < view.height + 40 && top.y - view.top > -size.height - 40;

      // How fast this panel is going, whoever is moving it; its cloth answers a little
      // after its neighbour's.
      const dx = panel.last ? top.x - panel.last.x : 0;
      panel.last = { x: top.x, y: top.y };
      const pace = seconds > 0 && Math.abs(dx) < 400 ? -dx / seconds : 0;
      panel.history.push({ at: clock, speed: pace });
      while (panel.history[0].at < clock - 0.6) panel.history.shift();

      // Taken off the rail for the fitting room, the cloth is the page's own again, and
      // its hanger swings empty.
      const lifted = element.dataset.lifted !== undefined;
      panel.mesh.visible = panel.under.visible = inWindow && !lifted;
      if (!inWindow) {
        panel.bend.value = panel.bend.velocity = 0;
        continue;
      }
      const rank = order++;
      const lag = Math.min(rank, 6) * PANEL_LAG;
      const then = panel.history.findLast((sample) => sample.at <= clock - lag)?.speed ?? 0;
      const lean = bendFor(then, size.width);
      step(panel.bend, lean, seconds, { ...SWING, most: undefined });
      step(panel.held, panel.holding ? 1 : 0, seconds, { stiffness: 220, damping: 20, mass: 1 });
      if (resting(panel.bend, lean) && !lean) panel.bend.value = panel.bend.velocity = 0;
      if (resting(panel.held, panel.holding ? 1 : 0)) Object.assign(panel.held, { value: panel.holding ? 1 : 0, velocity: 0 });
      panel.ripple.age = Math.min(panel.ripple.age + seconds, RIPPLE);
      busy ||= panel.bend.velocity !== 0 || panel.held.velocity !== 0 || panel.ripple.age < RIPPLE || pace !== 0;

      const fade = opacityOf(element);
      const sway = element.querySelector<HTMLElement>(".sway")!;
      const middle = top.x;
      const real = realAt(middle);
      // As the metal reaches it, everything on the rail swings once.
      if (reveal.running && !panel.pushed && real > 0.5) {
        panel.pushed = true;
        options.push(element, rank % 2 ? 46 : -46);
      }

      const painted = face(panel);
      const bend = panel.bend.value;
      for (const [uniforms, mesh] of [[panel.uniforms, panel.mesh], [panel.under_uniforms, panel.under]] as const) {
        uniforms.uMap.value = painted.texture;
        uniforms.uCloth.value.set(size.width, size.height);
        uniforms.uPad.value = painted.pad;
        uniforms.uBend.value = bend;
        uniforms.uSag.value = size.width * 0.012 * real;
        uniforms.uFold.value = real * (1 + Math.abs(bend) / size.width / 0.06);
        uniforms.uFlutter.value = Math.min(Math.abs(panel.bend.velocity) / (size.width * 2.2), 1) * 0.7;
        uniforms.uTime.value = clock;
        uniforms.uStill.value.set(...painted.still);
        uniforms.uOpacity.value = fade;
        const { x, y, age, strength } = panel.ripple;
        uniforms.uRipple.value.set(x, y, age, age < RIPPLE ? strength : 0);
        uniforms.uHeld.value.set(panel.uniforms.uHeld.value.x, panel.uniforms.uHeld.value.y, panel.held.value);
        mesh.renderOrder = mesh === panel.under ? 1 : 100 + (element.dataset.picked !== undefined ? 100 : rank);
      }
      panel.uniforms.uZoom.value = panel.image ? parseFloat(getComputedStyle(panel.image).scale) || 1 : 1;

      panel.mesh.matrix.copy(inScene(panel.placed));
      // On whole pixels of the screen, so that the still and the words stay sharp.
      const placed = panel.mesh.matrix.elements;
      placed[12] = Math.round(placed[12] * ratio) / ratio;
      placed[13] = Math.round(placed[13] * ratio) / ratio;
      // Carried between rail and wall, it is off its rail, and in front of every rail.
      const forward = element.dataset.carried === undefined ? 0 : width * 0.05;
      placed[14] += forward - width * 0.012;
      panel.mesh.matrixWorldNeedsUpdate = true;
      panel.under.matrix.copy(inScene(panel.shadow ? placeOf(panel.shadow) : panel.placed));
      panel.under.matrix.elements[14] -= width * 0.05;
      panel.under.matrixWorldNeedsUpdate = true;

      hang(sway, fade, Number(element.dataset.swing) || 0, forward);
      moving += top.x * 7 + top.y * 13 + bend + panel.held.value * 100 + fade * 1000 + panel.uniforms.uZoom.value * 500;
      const turned = placeOf(sway).elements;
      moving += turned[0] * 3100 + turned[1] * 1700 + turned[2] * 900;
      moving += panel.mesh.matrix.elements[0] * 2300 + panel.mesh.matrix.elements[1] * 1100;
    }
    for (const panel of panels.values()) if (!present.has(panel.element)) drop(panel);

    // Nothing matches: the bare hanger is in metal too.
    const bare = gallery.querySelector<HTMLElement>(".empty-hanger");
    if (bare) {
      hang(bare, 1);
      const turned = placeOf(bare).elements;
      moving += turned[0] * 3100 + turned[1] * 1700 + turned[12] * 7;
    }

    // The rail runs past both edges; a wall has a rail to each row.
    let railRows: RailRow[];
    const origin = placeOf(railView());
    if (gallery.dataset.arrangement === "wall") {
      const gap = parseFloat(getComputedStyle(gallery.querySelector(".track")!).columnGap) || 0;
      const track = placeOf(gallery.querySelector<HTMLElement>(".track")!).elements;
      railRows = [...rows].map(([rowTop, row]) => ({
        y: track[13] + rowTop + row.width * 0.06,
        left: track[12] + row.left - gap / 2,
        right: track[12] + row.right + gap / 2,
        radius: row.width * 0.022,
      }));
    } else {
      // Where the chalk rail is drawn.
      const line = gallery.querySelector(".rail-line")!.getBoundingClientRect();
      const bounds = gallery.getBoundingClientRect();
      const y = line.height ? line.top + line.height / 2 - bounds.top : origin.elements[13];
      railRows = [{ y, left: -20, right: view.width + 20, radius: line.height / 2 }];
    }
    busy = putRails(railRows, seconds) || busy;

    for (const mesh of [hangers, rails, caps]) mesh.instanceMatrix.needsUpdate = true;
    for (const attribute of [hangerFade, railFade, railGrow, capFade, capGrow]) attribute.needsUpdate = true;

    moving += shared.travel.value + view.top * 3 + view.width + pointer.strength * 100;
    busy ||= Math.abs(moving - signature) > 0.05;
    signature = moving;
    renderer.render(scene, camera);
    gallery.dataset.scene = "on";

    // CSS still has it moving: the breath before the first touch, a hover, a pick.
    busy ||= gallery.getAnimations({ subtree: true }).some((animation) => animation.playState === "running");
    still = busy ? 0 : still + 1;
    awake = still < 3;
    return awake;
  }

  // ---- the frame rate ----------------------------------------------------------------

  function lower(to: number) {
    quality = to;
    if (to === 2) {
      options.onGiveUp();
      return dispose();
    }
    // Fewer pixels and fewer folds, and no ripple or lamp on the cloth.
    ratio = 1;
    renderer.setPixelRatio(ratio);
    renderer.setSize(view.width, view.height);
    const coarse = new PlaneGeometry(1, 1, 10, 14);
    for (const panel of panels.values()) panel.mesh.geometry = panel.under.geometry = coarse;
    sheetShape.dispose();
    sheetShape = coarse;
    repaint();
  }

  let stamp: number | undefined;
  let timing = 0;
  function time(now: number) {
    timing = 0;
    if (!awake || disposed) return void (stamp = undefined);
    if (stamp !== undefined) {
      const next = judge.frame(now - stamp);
      if (next !== quality) lower(next);
    }
    stamp = now;
    if (!disposed) timing = requestAnimationFrame(time);
  }

  function wake() {
    still = 0;
    if (awake || lost || disposed) return;
    awake = true;
    drawAfter(frame);
    if (!timing) timing = requestAnimationFrame(time);
  }

  // ---- what wakes it ---------------------------------------------------------------

  const stopHearing = onRail(wake);
  const sized = new ResizeObserver(wake);
  sized.observe(gallery);
  const changed = new MutationObserver(wake);
  changed.observe(gallery, {
    subtree: true,
    childList: true,
    attributeFilter: ["data-off", "data-picked", "data-arrangement", "data-touched", "data-lifted", "data-swing", "data-carried"],
  });
  for (const type of ["transitionrun", "animationstart", "load", "focusin", "focusout"]) {
    gallery.addEventListener(type, wake, { ...listen, capture: true });
  }
  window.addEventListener("scroll", wake, listen);
  document.addEventListener("visibilitychange", wake, listen);
  void document.fonts.ready.then(() => {
    repaint();
    wake();
  });

  /** A new light: painted at once, so that the circle opening from the cord shows it. */
  function mode() {
    if (lost || disposed) return;
    relight();
    frame(0);
    wake();
  }
  const moded = new MutationObserver(mode);
  moded.observe(document.documentElement, { attributeFilter: ["data-mode"] });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", mode, { signal: gone.signal });

  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      lost = true;
      awake = false;
      halt(frame);
      delete gallery.dataset.scene;
    },
    { signal: gone.signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      lost = false;
      relight();
      wake();
    },
    { signal: gone.signal },
  );

  function dispose() {
    if (disposed) return;
    disposed = true;
    awake = false;
    halt(frame);
    cancelAnimationFrame(timing);
    revealing?.kill();
    gone.abort();
    stopHearing();
    sized.disconnect();
    changed.disconnect();
    moded.disconnect();
    delete gallery.dataset.scene;
    for (const panel of panels.values()) drop(panel);
    repaint();
    for (const shape of [hangerShape, railShape, capShape, sheetShape]) shape.dispose();
    hangerSteel.dispose();
    railSteel.dispose();
    room?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    probe.remove();
  }

  layout();
  relight();
  begin();
  wake();
  return dispose;
}
