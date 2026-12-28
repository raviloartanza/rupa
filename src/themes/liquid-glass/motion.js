// What moves and what answers. mount(root) wires the controls, and the drop: one body of glass that
// parts into its controls and runs together again, and that can be pulled and thrown.
//
// The controls. A .button lights up from where it is touched (--touch-x and --touch-y). In .segments with a .segments-mark, the mark is a drop that flows to the chosen
// .segment, its leading side first (data-way). A range fills to its value (--value), its thumb is
// drawn out while it moves (--stretch), and an <output> in the same .dial says the value, with
// data-unit after it. An .input is called wrong (aria-invalid) once it is left wrong.
//
// The drop's markup. [data-drop] holds the body and the parts that come out of it. The style sheet draws two
// layouts of it, data-state="closed" and data-state="open", and the script only goes between them:
// every size is the style sheet's. data-morph="box" is a part whose place and size travel, "place"
// one whose height stays its own, "type" a line of words whose size travels, and whose start does
// where one layout centres it. data-beside marks the two that go from one above the other to side by
// side (a cover and its title, in that order): the cover shrinks and moves across ahead of its way
// down, and the title stays by it, going across under it and only then up beside it, so that they
// travel as one and neither crosses the other. [data-later] stands only in the open drop, [data-rest]
// only in the closed one, [data-drop-open] is the button the whole closed drop is, [data-first] the
// control the keyboard goes to once it is open, and [data-tail] a pane with nothing in it: the finger,
// to the glass.
// data-open="0..1", written from outside, holds the drop at that point of its way.
//
// The opening waits for light: a scene writes data-lit on [data-scene] once its liquid has risen
// (data-stilled says none will come). The words stand from the first frame; the glass gathers round
// them. data-gathering on [data-drop], in the markup from the start, keeps the styles' own glass
// back until then.

const RATE = 6; // how fast the liquid takes its new form, per second, never passing it
const FOLLOW = 9; // how fast the body follows the finger
const SLOWS = 2.4; // how fast a thrown body loses its speed
const GATHER = 1.5; // seconds of the opening, in which small drops run together
const WAIT = 3; // seconds the opening waits for light before it goes on without it
const LIFT = 0.2; // how much of its width a body that fills the window gathers in once lifted
const GIVE = 14; // pixels a thrown body may pass a wall on its way
const PULL = 8; // pixels a press moves before it is a pull
const STRETCH = 14; // pixels a slider's drop is drawn out, at the most
const DRAWN = 220; // pixels of stretch for the whole run of a slider, moved at once
const BACK = 9; // how fast it comes round again, per second
const FASTEST = 2200; // pixels a second, the hardest throw

const CSS = { left: "left", top: "top", width: "width", height: "height", radius: "borderRadius", type: "fontSize", indent: "translate" };
const TRAVELS = { box: ["left", "top", "width", "height", "radius"], place: ["left", "top", "width"], type: ["type", "indent"] };

const clamp = (value, least = 0, most = 1) => Math.min(most, Math.max(least, value));
const mix = (from, to, share) => from + (to - from) * share;
const soft = (share) => share * share * (3 - 2 * share);

/** The opening: how far it is, a step on. It waits for light to rise in the liquid, not for ever. */
export function gathering({ gathered, waited, lit, passed }) {
  if (gathered >= 1) return 1;
  if (!gathered && !lit && waited < WAIT) return 0;
  return Math.min(1, gathered + passed / GATHER);
}

const ahead = (p) => 1 - (1 - p) ** 3; // the way across, of two parts that change sides
const shrunk = (p) => 1 - (1 - p) ** 2.4; // and the way their sizes go

/** Where one of two parts that change sides stands at p of the way: across and in size ahead of its
    way down. */
export function between(from, to, p) {
  const across = ahead(p), size = shrunk(p);
  const share = { left: across, top: p, indent: across };
  return Object.fromEntries(Object.keys(from).map((name) => [name, mix(from[name], to[name], share[name] ?? size)]));
}

/** Where the second of the two stands at p: held to the first as the first stands now, so that they
    travel as one and arrive together. One that starts under the first goes across and only then up
    beside it, round the first and not through it; one already beside it is held by its middle, and
    draws in toward it as the first grows smaller. */
export function beside([began, ends], from, to, p) {
  const first = between(began, ends, p);
  const middle = (box) => box.left + box.width / 2, under = from.top >= began.top + began.height;
  const hold = (box) => box.top + box.height * (under ? 1 : 0.5); // the first's foot, or its middle
  const down = under ? soft(clamp((p - 0.35) / 0.55)) : shrunk(p);
  return {
    ...between(from, to, p),
    left: middle(first) + mix(from.left - middle(began), to.left - middle(ends), ahead(p)),
    top: hold(first) + mix(from.top - hold(began), to.top - hold(ends), down),
  };
}

/** How far a body may be put, from where it stands, before it leaves the window less the page's
    margin and whatever floats over its lower edge. */
export function bounds({ body, window: room, margin, under, at }) {
  return {
    left: Math.min(0, at.x - (body.left - room.left - margin)),
    right: Math.max(0, at.x + (room.right - margin - body.right)),
    top: Math.min(0, at.y - (body.top - room.top - margin)),
    bottom: Math.max(0, at.y + (room.bottom - margin - under - body.bottom)),
  };
}

/** A place held inside its walls, but for a little give. */
export const walled = (value, least, most) => clamp(value, least - GIVE, most + GIVE);

/** A slider's drop, a step on: drawn out by how far it was moved (a share of its run), and back. */
export function gel(stretch, moved, passed) {
  const next = Math.min(STRETCH, stretch * Math.exp(-BACK * passed) + Math.abs(moved) * DRAWN);
  return next < 0.05 ? 0 : next;
}

/** Whether a field is called wrong: not before it is left, and no longer once it is right. */
export const judged = ({ marked, valid, leaving }) => !valid && (marked || leaving);

/** The controls' answers to a hand. Returns what undoes what no signal does. */
function answer(root, signal) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const at = (event, selector) => (event.target instanceof Element ? event.target.closest(selector) : null);

  // The light rises where a control is touched.
  const light = (event) => {
    const control = at(event, ".button");
    if (!control) return;
    const box = control.getBoundingClientRect();
    control.style.setProperty("--touch-x", `${event.clientX - box.left}px`);
    control.style.setProperty("--touch-y", `${event.clientY - box.top}px`);
  };
  for (const type of ["pointermove", "pointerdown"]) root.addEventListener(type, light, { passive: true, signal });

  /** Lays the mark of a row of segments under the chosen one. */
  const mark = (rail) => {
    const chosen = rail.querySelector('.segment[aria-pressed="true"]');
    if (!chosen?.offsetWidth) return;
    const from = chosen.offsetLeft, held = parseFloat(rail.style.getPropertyValue("--from"));
    if (Number.isFinite(held) && held !== from) rail.dataset.way = from > held ? "on" : "back";
    rail.style.setProperty("--from", `${from}px`);
    rail.style.setProperty("--to", `${rail.clientWidth - from - chosen.offsetWidth}px`);
    rail.setAttribute("data-marked", "");
  };
  const sized = new ResizeObserver((entries) => entries.forEach(({ target }) => mark(target)));
  for (const rail of root.querySelectorAll(".segments")) if (rail.querySelector(".segments-mark")) sized.observe(rail);

  root.addEventListener(
    "click",
    (event) => {
      const segment = at(event, ".segment");
      if (!segment || segment.disabled) return;
      const rail = segment.closest(".segments");
      for (const other of rail.querySelectorAll(".segment")) other.setAttribute("aria-pressed", String(other === segment));
      if (rail.querySelector(".segments-mark")) mark(rail);
    },
    { signal },
  );

  const share = (range) => (range.value - (range.min || 0)) / ((range.max || 100) - (range.min || 0));
  for (const range of root.querySelectorAll('input[type="range"]')) if (!range.style.getPropertyValue("--value")) range.style.setProperty("--value", String(share(range)));

  // Each moved slider's drop comes round again after the hand.
  const drawn = new Map();
  let frame = 0, last;
  const settle = (now) => {
    const passed = last === undefined ? 1 / 60 : Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const [range, stretch] of drawn) {
      const next = gel(stretch, 0, passed);
      range.style.setProperty("--stretch", `${next.toFixed(2)}px`);
      if (next) drawn.set(range, next);
      else drawn.delete(range);
    }
    frame = drawn.size ? requestAnimationFrame(settle) : 0;
    if (!frame) last = undefined;
  };

  const judge = (input, leaving) => {
    const wrong = judged({ marked: input.getAttribute("aria-invalid") === "true", valid: input.checkValidity(), leaving });
    if (wrong) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  };

  root.addEventListener(
    "input",
    (event) => {
      const field = event.target;
      if (field.matches?.(".input")) judge(field, false);
      if (!field.matches?.('input[type="range"]')) return;
      const value = share(field), held = parseFloat(field.style.getPropertyValue("--value"));
      field.style.setProperty("--value", String(value));
      const said = field.closest(".dial")?.querySelector("output");
      if (said) said.textContent = field.value + (said.dataset.unit ?? "");
      if (calm.matches) return;
      drawn.set(field, gel(drawn.get(field) ?? 0, value - (Number.isFinite(held) ? held : value), 0));
      frame ||= requestAnimationFrame(settle);
    },
    { signal },
  );
  root.addEventListener("focusout", (event) => event.target.matches?.(".input") && judge(event.target, true), { signal });

  return () => {
    sized.disconnect();
    cancelAnimationFrame(frame);
  };
}

/** One moment of a spring that comes to `goal` and never passes it: [where, how fast]. */
function spring(at, speed, goal, rate, passed) {
  const off = at - goal, push = (speed + rate * off) * passed, fade = Math.exp(-rate * passed);
  return [goal + (off + push) * fade, (speed - rate * push) * fade];
}

export function mount(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const listening = new AbortController(), { signal } = listening;
  const unanswer = answer(root, signal);
  const done = () => {
    listening.abort();
    unanswer();
  };
  const drop = root.querySelector("[data-drop]");
  if (!drop) return { start() {}, stop() {}, seek() {}, dispose: done };

  const body = drop.querySelector('[data-morph="box"]:not([data-later])');
  const sides = [...drop.querySelectorAll('[data-morph="box"][data-later]')];
  const parts = [...drop.querySelectorAll("[data-morph]")];
  const [lead, held] = drop.querySelectorAll("[data-beside]"); // the cover, and the title that stays by it
  const tail = drop.querySelector("[data-tail]");
  const opener = drop.querySelector("[data-drop-open]");
  const travellers = [body, ...sides];

  let running = false, frame = 0, last, plan;
  let to = 0, aim = 0, p = 0, speed = 0; // where the drop is going, and how far it is on the way
  let x = 0, y = 0, vx = 0, vy = 0, homing = false; // where it has been put
  let press, finger, walls, dragged = false;
  const sea = root.querySelector("[data-scene]");
  let gathered = calm.matches || !sea ? 1 : 0, waited = 0, idle = 0, over = false, driven = 0;
  let lift = 0, rise = 0; // how far a body that fills the window has gathered itself in, and how fast

  /** The closed place of a part that comes out of the body: inside it, on the side it will leave by. */
  const seed = (part, whole) => {
    const size = Math.min(part.width, part.height, whole.height * 0.8, whole.width * 0.6);
    const middle = (from, length, least, span) => clamp(from + length / 2, least + size / 2, least + span - size / 2);
    return {
      left: middle(part.left, part.width, whole.left, whole.width) - size / 2,
      top: middle(part.top, part.height, whole.top, whole.height) - size / 2,
      width: size,
      height: size,
      radius: size / 2,
    };
  };

  /** A part as the style sheet draws it: its box, its corner, its letters, and where they begin. */
  const read = (part) => {
    const look = getComputedStyle(part), { offsetWidth: width, offsetHeight: height } = part;
    const round = look.borderTopLeftRadius;
    const radius = round.endsWith("%") ? (parseFloat(round) / 100) * Math.min(width, height) : parseFloat(round) || 0;
    let indent = 0;
    if (part.dataset.morph === "type") {
      const words = document.createRange();
      words.selectNodeContents(part);
      indent = Math.max(0, words.getBoundingClientRect().left - part.getBoundingClientRect().left);
    }
    return { left: part.offsetLeft, top: part.offsetTop, width, height, radius: Math.min(radius, width / 2, height / 2), type: parseFloat(look.fontSize), indent };
  };

  const bare = (part) => {
    for (const name of TRAVELS[part.dataset.morph]) part.style[CSS[name]] = "";
  };

  /** Both layouts as the style sheet draws them now. */
  const measure = () => {
    const state = drop.dataset.state, moving = drop.hasAttribute("data-moving");
    drop.removeAttribute("data-moving");
    parts.forEach(bare);
    const look = (name) => {
      drop.dataset.state = name;
      return new Map(parts.map((part) => [part, read(part)]));
    };
    const closed = look("closed"), open = look("open");
    drop.dataset.state = state;
    drop.toggleAttribute("data-moving", moving);
    for (const side of sides) closed.set(side, seed(open.get(side), closed.get(body)));
    plan = { closed, open };
  };

  const place = (part, box) => {
    for (const name of TRAVELS[part.dataset.morph]) part.style[CSS[name]] = name === "indent" ? `${box[name]}px 0` : `${box[name]}px`;
  };

  /** How wide the body is at rest, also while it is gathered in. */
  const full = () => plan?.closed.get(body).width ?? body.offsetWidth;
  /** A body as wide as the window has nowhere to go: that is when it gathers itself in. */
  const filling = () => full() > document.documentElement.clientWidth * 0.75;

  /** Draws the drop as it stands: p of the way, gathered or not, and where it has been put. */
  const lay = () => {
    const moving = p > 0.001 && p < 0.999;
    drop.toggleAttribute("data-moving", moving);
    drop.dataset.state = p > 0.5 ? "open" : "closed";
    drop.toggleAttribute("data-gathering", gathered < 1);
    drop.style.setProperty("--come", soft(clamp((gathered - 0.55) / 0.45)).toFixed(3));
    drop.style.setProperty("--rest", clamp(1 - p * 3).toFixed(3));
    drop.style.setProperty("--later", clamp((p - 0.55) / 0.45).toFixed(3));
    // A part's own content comes as soon as the part has a form of its own: the list first, and the
    // one mark in the middle once nothing of the body crosses it.
    drop.style.setProperty("--out", clamp((p - 0.62) / 0.3).toFixed(3));
    drop.style.setProperty("--mark", clamp((p - 0.8) / 0.2).toFixed(3));

    if (moving) {
      if (!plan) measure();
      const { closed, open } = plan;
      for (const part of parts) {
        const from = closed.get(part), towards = open.get(part);
        const share = sides.includes(part) ? soft(clamp(p * 1.06 - 0.03)) * 0.35 + p * 0.65 : p;
        if (part === held) place(part, beside([closed.get(lead), open.get(lead)], from, towards, p));
        else if (part.closest("[data-beside]")) place(part, between(from, towards, p));
        else place(part, Object.fromEntries(TRAVELS[part.dataset.morph].map((name) => [name, mix(from[name], towards[name], share)])));
      }
    } else {
      parts.forEach(bare);
      // Lifted, a body that fills the window draws in at its sides and rounds; what it carries
      // stays as its own styles lay it, in the narrower body.
      if (lift > 0.002 && p < 0.001) {
        if (!plan) measure();
        const whole = plan.closed.get(body), less = whole.width * LIFT * lift;
        place(body, { ...whole, left: whole.left + less / 2, width: whole.width - less, radius: mix(whole.radius, Math.min(whole.height, whole.width - less) / 2, lift) });
      }
    }

    // The opening: the glass swells from a bead round the words, and the parts fly in to it as drops.
    if (gathered < 1) {
      if (!plan) measure();
      const whole = plan.closed.get(body), in_ = soft(gathered);
      body.dataset.grow = mix(0.42, 1, in_).toFixed(3);
      sides.forEach((side, i) => {
        const from = plan.closed.get(side), size = from.width * mix(0.3, 0.7, in_);
        const angle = i * 2.6 + 2.4, far = (1 - in_) * whole.width * 0.62;
        place(side, {
          left: from.left + from.width / 2 - size / 2 + Math.cos(angle) * far,
          top: from.top + from.height / 2 - size / 2 + Math.sin(angle) * far * 0.7,
          width: size,
          height: size,
          radius: size / 2,
        });
      });
    } else delete body.dataset.grow;

    // Before the light there is no glass; at rest the closed drop is one pane.
    const out = (p > 0.02 || gathered < 1) && gathered > 0;
    for (const side of sides) {
      if (out) side.style.removeProperty("--glass");
      else side.style.setProperty("--glass", "0");
    }
    if (gathered) body.style.removeProperty("--glass");
    else body.style.setProperty("--glass", "0");
    // How readily the shapes run into one another: thick while they move, thin at rest.
    body.dataset.melt = String(Math.round(finger || gathered < 1 ? 120 : 12 + 76 * Math.sin(Math.PI * clamp(p * 1.12))));

    // A body in motion gives along its way, as gel does.
    const give = clamp((Math.abs(vx) - Math.abs(vy)) / 9000, -0.05, 0.05);
    for (const part of travellers) part.style.translate = x || y ? `${x.toFixed(2)}px ${y.toFixed(2)}px` : "";
    body.style.scale = Math.abs(give) > 0.002 ? `${1 + give} ${1 - give * 0.7}` : "";

    if (!tail) return;
    if (finger) {
      Object.assign(tail.style, { left: `${finger.x - finger.r}px`, top: `${finger.y - finger.r}px`, width: `${finger.r * 2}px`, height: `${finger.r * 2}px` });
      tail.style.removeProperty("--glass");
    } else tail.style.setProperty("--glass", "0");
  };

  const centre = () => ({ x: body.offsetLeft + body.offsetWidth / 2 + x, y: body.offsetTop + body.offsetHeight / 2 + y });

  /** The walls, for the body as it is or as it will be once gathered in: the window and its own
      section, less the page's margin and whatever floats over the lower edge (--room-below). */
  const wall = (lifted) => {
    const box = body.getBoundingClientRect(), section = drop.closest("section") ?? drop, within = section.getBoundingClientRect();
    const margin = parseFloat(getComputedStyle(section).paddingLeft) || 8;
    const under = parseFloat(getComputedStyle(drop).getPropertyValue("--room-below")) || 0;
    const wide = full() * (lifted && filling() ? 1 - LIFT : 1), middle = box.left + box.width / 2;
    const room = { left: 0, right: document.documentElement.clientWidth, top: Math.max(0, within.top), bottom: Math.max(within.bottom, window.innerHeight) };
    return bounds({ body: { left: middle - wide / 2, right: middle + wide / 2, top: box.top, bottom: box.bottom }, window: room, margin, under, at: { x, y } });
  };

  /** A thrown body slows by itself, and what carried it past a wall brings it softly back. */
  const coast = (at, v, least, most, passed) => {
    v *= Math.exp(-SLOWS * passed);
    if (at < least || at > most) {
      v += (clamp(at, least, most) - at) * 50 * passed;
      v *= Math.exp(-6 * passed);
    }
    return [at + v * passed, v];
  };

  const hold = () => {
    const value = getComputedStyle(drop).getPropertyValue("--duration-hold").trim();
    return value ? parseFloat(value) / (value.endsWith("ms") ? 1000 : 1) : 6;
  };

  const step = (passed) => {
    if (running && gathered < 1) {
      waited += passed;
      gathered = sea.hasAttribute("data-stilled") ? 1 : gathering({ gathered, waited, lit: sea.hasAttribute("data-lit"), passed });
    }
    aim += (to - aim) * (1 - Math.exp(-14 * passed));
    [p, speed] = spring(p, speed, aim, RATE, passed);
    if (Math.abs(p - to) < 0.001 && Math.abs(speed) < 0.01) [p, speed, aim] = [to, 0, to];

    if (press?.pulling) {
      // The body comes after the finger, further behind the nearer it started.
      const share = Math.hypot(press.dx, press.dy) / (Math.hypot(press.dx, press.dy) + 220);
      [x, vx] = spring(x, vx, walled(press.x + press.dx * share, press.walls.left, press.walls.right), FOLLOW, passed);
      [y, vy] = spring(y, vy, walled(press.y + press.dy * share, press.walls.top, press.walls.bottom), FOLLOW, passed);
      // The side toward the finger is drawn out after it, the further the more the body lags behind.
      const lagX = press.dx - (x - press.x), lagY = press.dy - (y - press.y), lag = Math.hypot(lagX, lagY);
      if (lag > 1) {
        const at = centre(), r = clamp(body.offsetHeight * 0.2, 36, 72);
        const edge = Math.min(body.offsetWidth / 2 / Math.abs(lagX / lag), body.offsetHeight / 2 / Math.abs(lagY / lag));
        const out = edge - r + (lag * 200) / (lag + 90);
        finger = { x: at.x + (lagX / lag) * out, y: at.y + (lagY / lag) * out, r, vx: 0, vy: 0 };
      }
    } else {
      if (to === 1 || homing) {
        [x, vx] = spring(x, vx, 0, 3.6, passed);
        [y, vy] = spring(y, vy, 0, 3.6, passed);
        if (Math.hypot(x, y) < 0.4) [x, y, vx, vy, homing] = [0, 0, 0, 0, false];
      } else if (walls) {
        [x, vx] = coast(x, vx, walls.left, walls.right, passed);
        [y, vy] = coast(y, vy, walls.top, walls.bottom, passed);
        x = walled(x, walls.left, walls.right);
        y = walled(y, walls.top, walls.bottom);
        const slow = Math.hypot(vx, vy) < 60;
        // Settling, it widens again, and what rests has the page's margin on every side.
        if (slow && walls.lifted) walls = { ...wall(false), lifted: false };
        if (Math.hypot(vx, vy) < 3 && x >= walls.left - 1 && x <= walls.right + 1 && y >= walls.top - 1 && y <= walls.bottom + 1) [vx, vy, walls] = [0, 0, undefined];
      }
      if (finger) {
        // Let go, what was under the finger runs back into the body.
        const home = centre();
        [finger.x, finger.vx] = spring(finger.x, finger.vx, home.x, 8, passed);
        [finger.y, finger.vy] = spring(finger.y, finger.vy, home.y, 8, passed);
        if (Math.hypot(finger.x - home.x, finger.y - home.y) < 6) finger = undefined;
      }
    }

    const lifted = filling() && p === 0 && (press?.pulling || Boolean(walls?.lifted));
    [lift, rise] = spring(lift, rise, lifted ? 1 : 0, 9, passed);
    if (!lifted && lift < 0.002 && Math.abs(rise) < 0.02) [lift, rise] = [0, 0];

    // Left alone, an open drop flows together again, and a thrown one comes home.
    const waits = running && !press && !over && (to === 1 ? p === 1 : Boolean(x || y)) && !drop.querySelector(":focus-visible, :active");
    idle = waits ? idle + passed : 0;
    if (idle > hold()) {
      if (to === 1) set(false);
      else homing = true;
      idle = 0;
    }
  };

  const busy = () => p !== to || (running && (gathered < 1 || to === 1 || x !== 0 || y !== 0)) || press?.pulling || finger || homing || walls || vx !== 0 || vy !== 0 || lift !== 0;

  // While the page runs, the frame is kept: asked for first, it is answered first, so that the drop
  // is laid before whatever draws glass over it reads where it stands.
  const tick = (now) => {
    frame = 0;
    if (busy()) {
      step(last === undefined ? 1 / 60 : Math.min(1 / 20, (now - last) / 1000));
      lay();
      last = now;
    } else last = undefined;
    if (running || busy()) wake();
  };
  const wake = () => {
    frame ||= requestAnimationFrame(tick);
  };

  /** What can be reached follows where the drop is going, not where it is. */
  const reach = () => {
    for (const later of drop.querySelectorAll("[data-later]")) later.inert = to !== 1;
    opener.inert = to === 1;
    opener.setAttribute("aria-expanded", String(to === 1));
  };

  /** Parts the drop, or lets it run together, from wherever it is. */
  function set(open) {
    if (p === to && gathered === 1) plan = undefined;
    const within = drop.contains(document.activeElement);
    to = open ? 1 : 0;
    idle = 0;
    gathered = 1;
    walls = undefined;
    [lift, rise] = [0, 0];
    reach();
    if (calm.matches) {
      [p, aim, speed, x, y, vx, vy] = [to, to, 0, 0, 0, 0, 0];
      lay();
      drop.animate({ opacity: [0.3, 1] }, { duration: 240, easing: "ease" });
      if (to === 1) wake();
    } else {
      // Shown at once, so that the keyboard can be put on it.
      drop.setAttribute("data-moving", "");
      wake();
    }
    if (within) (open ? drop.querySelector("[data-first]") : opener)?.focus({ preventScroll: true });
  }

  /** The drop held where something outside has put it (data-open). */
  const drive = () => {
    const value = clamp(Number(drop.dataset.open) || 0);
    if (value === driven) return;
    if (driven === 0) plan = undefined;
    driven = value;
    [p, aim, speed, x, y, vx, vy, gathered, finger, walls, lift, rise] = [value, value, 0, 0, 0, 0, 0, 1, undefined, undefined, 0, 0];
    to = value > 0.5 ? 1 : 0;
    reach();
    lay();
  };
  const outside = new MutationObserver(drive);
  outside.observe(drop, { attributeFilter: ["data-open"] });

  opener.addEventListener(
    "pointerdown",
    (event) => {
      dragged = false;
      if (event.button || p > 0.01) return;
      press = { id: event.pointerId, fromX: event.clientX, fromY: event.clientY, x, y, dx: 0, dy: 0, trail: [] };
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "mouse") over = drop.contains(event.target);
      if (press?.id !== event.pointerId) return;
      const dx = event.clientX - press.fromX, dy = event.clientY - press.fromY;
      if (!press.pulling && Math.hypot(dx, dy) < PULL) return;
      if (!press.pulling) {
        opener.setPointerCapture?.(event.pointerId);
        drop.setAttribute("data-pulling", "");
        press.walls = wall(true);
        [press.pulling, homing, walls, gathered] = [true, false, undefined, 1];
      }
      Object.assign(press, { dx, dy });
      press.trail.push([event.timeStamp, dx, dy]);
      if (press.trail.length > 8) press.trail.shift();
      wake();
    },
    { passive: true, signal },
  );
  const release = (event) => {
    if (press?.id !== event.pointerId) return;
    if (press.pulling) {
      dragged = true;
      drop.removeAttribute("data-pulling");
      const since = press.trail.find(([at]) => event.timeStamp - at < 100);
      // A scroll that takes the finger over throws nothing.
      if (since && event.type === "pointerup" && !calm.matches) {
        const seconds = Math.max(0.016, (event.timeStamp - since[0]) / 1000);
        vx = clamp((press.dx - since[1]) / seconds, -FASTEST, FASTEST);
        vy = clamp((press.dy - since[2]) / seconds, -FASTEST, FASTEST);
      }
      walls = { ...wall(true), lifted: filling() };
      wake();
    }
    press = undefined;
  };
  for (const name of ["pointerup", "pointercancel"]) window.addEventListener(name, release, { signal });

  window.addEventListener(
    "click",
    (event) => {
      if (event.target === opener) {
        if (!dragged) {
          opener.focus({ preventScroll: true });
          set(true);
        }
        dragged = false;
      } else if (to === 1 && !drop.contains(event.target) && !event.target.closest("[data-keeps], dialog, [popover]")) set(false);
      else idle = 0;
    },
    { signal },
  );
  drop.addEventListener(
    "keydown",
    (event) => {
      idle = 0;
      if (event.key === "Escape" && to === 1) {
        set(false);
        return event.preventDefault();
      }
      if (event.target !== opener) return;
      // The arrow keys push the drop, and Home brings it back.
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (event.key === "Home") homing = true;
      else if (way && !calm.matches) {
        walls = { ...wall(false), lifted: false };
        vx += way[0] * 520;
        vy += way[1] * 520;
        homing = false;
      } else return;
      event.preventDefault();
      wake();
    },
    { signal },
  );
  window.addEventListener(
    "resize",
    () => {
      [plan, x, y, vx, vy, walls, finger, lift, rise] = [undefined, 0, 0, 0, 0, undefined, undefined, 0, 0];
      lay();
    },
    { passive: true, signal },
  );

  reach();
  lay();

  return {
    start() {
      running = true;
      wake();
    },
    stop() {
      running = false;
      // Held still by the visitor, the drop stands whole.
      if (gathered < 1 && document.documentElement.hasAttribute("data-paused")) {
        gathered = 1;
        lay();
      }
    },
    seek() {
      gathered = 1;
      drive();
      lay();
    },
    dispose() {
      done();
      outside.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
