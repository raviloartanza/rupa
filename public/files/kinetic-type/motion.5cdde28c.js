// move(change) makes change at once (React: in flushSync) and shows it, turning back midway: a box
// with a face grows or shrinks, what goes fades where it stood. Returns [element, x, y] of what slid.
export function move(change) {
	if (matchMedia("(prefers-reduced-motion)").matches) return change(), [];
	const css = getComputedStyle, token = (name) => css(document.body).getPropertyValue(name).trim();
	const timed = (name, curve) => ({ duration: parseFloat(token(name)) * (/ms$/.test(token(name)) ? 1 : 1000), easing: token(curve) || token("--ease-out") });
	const slow = timed("--duration-move", "--ease-move"), soft = timed("--duration-quick");
	const seen = (box) => box.bottom > 0 && box.top < innerHeight;
	const look = () =>
		new Map(
			[...document.body.querySelectorAll("*")]
				.filter((one) => one instanceof HTMLElement && !one.closest("[data-gone]") && one.checkVisibility({ contentVisibilityAuto: 1 }))
				.map((one) => [one, { box: one.getBoundingClientRect(), under: one.parentElement, says: one.childElementCount ? "" : one.textContent, faded: css(one).opacity }]),
		);
	// A copy fades where it was; a second radio of one name would take the tick.
	const leave = (one, { box, under, says, faded }) => {
		const copy = one.cloneNode(true);
		if (!copy.childElementCount) copy.textContent = says;
		copy.id = "";
		for (const each of [copy, ...copy.querySelectorAll("*")]) {
			each.removeAttribute("name");
			each.style.transition = "none"; // or it travels there
		}
		copy.inert = !(copy.hidden = false);
		copy.dataset.gone = "";
		copy.style.cssText += `;position:absolute;inset:0 auto auto 0;margin:0;translate:none;box-sizing:border-box;width:${box.width}px;height:${box.height}px`;
		under.append(copy);
		// A lone row keeps its cells' widths, unless it is folded.
		if (css(copy.cells?.[0] || copy).display == "table-cell") {
			copy.style.display = "table";
			[...copy.cells].forEach((cell, i) => (cell.style.width = `${was.get(one.cells[i])?.box.width}px`));
		}
		const at = copy.getBoundingClientRect();
		copy.style.translate = `${box.x - at.x}px ${box.y - at.y}px`;
		copy.animate({ opacity: [faded, 0] }, soft).onfinish = () => copy.remove();
	};
	const was = look();
	for (const one of document.getAnimations()) if (one.id === "move") one.cancel();
	change();
	move.settle?.(); // a look sizes first
	// Sizes first, so what follows is measured where the box ends.
	for (const [one, { box }] of look()) {
		const high = was.get(one)?.box.height, face = css(one);
		if (high === undefined || Math.abs(high - box.height) < 1 || /^table/.test(face.display)) continue;
		if (face.borderTopStyle === "none" && face.backgroundColor === "rgba(0, 0, 0, 0)" && face.boxShadow === "none") continue;
		one.animate({ height: [`${high}px`, `${box.height}px`], boxSizing: ["border-box", "border-box"], overflow: one.options ? [] : ["clip", "clip"] }, { ...slow, id: "move" }); // a select's clip kills Chromium
	}
	const now = look(), carried = new Map(), moved = [];
	for (const [one, { box, says }] of now) {
		let up = one.parentElement;
		while (up && !carried.has(up)) up = up.parentElement;
		const [byX, byY, grown] = carried.get(up) ?? [0, 0], old = was.get(one);
		// Far out of sight, it fades and grows instead.
		const far = old && !(seen(old.box) && seen(box)) && Math.abs(old.box.y - box.y) > innerHeight / 2;
		if (grown || !old || far) {
			if (!grown && far && seen(old.box)) leave(one, old);
			// Unless the style sheet brings it in.
			if (!grown && seen(box) && !one.getAnimations().length) one.animate([{ opacity: 0, scale: .96, offset: 0 }], soft);
			carried.set(one, [byX, byY, true]);
			continue;
		}
		if (says !== old.says) {
			leave(one, old);
			one.animate([{ opacity: 0, offset: 0 }], soft);
		}
		const x = old.box.x - box.x - byX, y = old.box.y - box.y - byY;
		// A row slides by its cells, a word in a line by its line.
		const slides = Math.abs(x) + Math.abs(y) > 0.5 && (seen(box) || seen(old.box)) && !/^inline$|^table-(?!cell)/.test(css(one).display);
		if (slides) {
			one.animate({ translate: [`${x}px ${y}px`, "0px"] }, { ...slow, composite: "add", id: "move" });
			moved.push([one, x, y]);
		}
		carried.set(one, slides ? [byX + x, byY + y] : [byX, byY]);
	}
	for (const [one, old] of was) if (!now.has(one) && (old.under === document.body || now.has(old.under)) && seen(old.box)) leave(one, old);
	return moved;
}

// A poster made of one word. mount(root) fits each [data-word] into its box letter by letter, so
// the line is always full. seek(seconds) draws that moment; nothing here reads a clock.


const COLUMNS = 12; // the most columns a field runs in by; --cols of a sheet says how many
const SIZE = 144; // px: a letter is measured and set at this size, then scaled to its place
// Where along the width axis each letter's ink is measured (closer at the narrow end), and at how
// many weights.
const WIDTHS = [0, 1 / 12, 1 / 6, 1 / 3, 1 / 2, 2 / 3, 5 / 6, 1], WEIGHTS = 4;
const EVERY = 2; // a letter is moved every frame and set anew, which costs a layout, every other one

// The look. A side of 1 is a straight stem and keeps the whole gap; round and open sides keep less.
const GAP = 0.045; // of a letter's height, between two stems
const SIDES = { A: [0.3, 0.3], C: [0.6, 0.8], D: [1, 0.6], E: [1, 0.75], F: [1, 0.6], G: [0.6, 0.85], J: [0.55, 1], K: [1, 0.4], L: [1, 0.3], O: [0.55, 0.55], P: [1, 0.5], Q: [0.55, 0.55], R: [1, 0.6], S: [0.75, 0.75], T: [0.55, 0.55], V: [0.3, 0.3], W: [0.35, 0.35], X: [0.4, 0.4], Y: [0.3, 0.3] };
const ROUND = "OQ0"; // pressed narrow these read as a figure, so they breathe half as deep
const SWELL = 0.55; // how far the wave widens and narrows a letter
const PUSH = 2.6; // how much more of the line the letter under the pointer takes

// The way to another word: each letter in turn (LAG apart) is a hairline by CLOSE, travels from
// SET_OUT to ARRIVE, is the new one from CHANGE, unseen, and opens from OPEN. Past MELT closed,
// its line stands for it.
const LAG = 0.045, CLOSE = 0.4, CHANGE = 0.5, OPEN = 0.58, SET_OUT = 0.2, ARRIVE = 0.82, MELT = 0.72;
const TYPED = 0.5; // a word typed (data-typed) is set this fast, without the hairline
// A line of text sets over SETTING seconds, after LINES of the turn; old ones leave by OUT.
const OUT = 0.18, LINES = 0.5, SETTING = 0.5;

const POSTERS = "[data-poster], [data-proof]"; // views over one another: a poster, or a card
const MARKED = '.segments, .places, [role="tablist"]'; // the rows whose bar travels to the chosen word
// A place: centre, width, height, weight, degrees, how far closed, how far its line shows.
const KEYS = ["cx", "cy", "w", "h", "g", "turn", "c", "p"], MOVES = ["cx", "cy", "h", "turn", "c", "p"];
const STILL = Object.fromEntries(KEYS.map((key) => [key, 0]));

// --- The arithmetic, which needs no page.

const clamp = (value, least = 0, most = 1) => Math.min(most, Math.max(least, value));
const mix = (a, b, share) => a + (b - a) * share;
const smooth = (u) => u * u * (3 - 2 * u);
/** Slow at both ends. */
export const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);

/** From `from` to `to`, setting out at `velocity` (in units of the whole way), arriving at rest. */
export const travel = (from, to, velocity, u) => from * (2 * u ** 3 - 3 * u ** 2 + 1) + velocity * (u ** 3 - 2 * u ** 2 + u) + to * (3 * u ** 2 - 2 * u ** 3);
/** Each letter's place and width: gaps first, the rest shared out, so the line is always full. */
export function fill(shares, gaps, length) {
  const free = length - gaps.reduce((sum, gap) => sum + gap, 0), all = shares.reduce((sum, share) => sum + share, 0);
  let at = 0;
  return shares.map((share, i) => {
    const wide = (free * share) / all, from = at;
    at += wide + (gaps[i] ?? 0);
    return [from, wide];
  });
}

/**
 * The wave at `turn` for letter `index` of `count`: its share of the line and its weight (0
 * lightest, 1 boldest), spread so that a light letter always stands beside a heavy one.
 */
export function breath(turn, index, count) {
  return {
    share: 1 + SWELL * Math.sin(Math.PI * turn + 2.4 * index),
    weight: smooth(clamp(0.58 + 0.75 * Math.sin(2 * Math.PI * (turn - index / count)))),
  };
}

const meet = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** The share of a way after which no letter lies on `area`. `samples`: `{ u, boxes }` along it. */
export function clearedAt(samples, area) {
  return samples.reduce((cleared, { boxes }, k) => (boxes.some((box) => meet(box, area)) ? (samples[k + 1]?.u ?? 1) : cleared), 0);
}

/** Whether `box` shows of a sheet run down its columns to `reached`, under `covered` (shares). */
export function shows(box, reached, covered, size) {
  const wide = size.width / reached.length, column = (x) => clamp(Math.floor(x / wide), 0, reached.length - 1);
  for (let k = column(box.x); k <= column(box.x + box.w); k++) {
    if (box.y < reached[k] * size.height && box.y + box.h > covered[k] * size.height) return true;
  }
  return false;
}

/** The box round a letter's place, turned as it is. */
function boundsOf({ cx, cy, w, h, turn }) {
  const angle = (turn * Math.PI) / 180, cos = Math.abs(Math.cos(angle)), sin = Math.abs(Math.sin(angle));
  const wide = cos * w + sin * h, tall = sin * w + cos * h;
  return { x: cx - wide / 2, y: cy - tall / 2, w: wide, h: tall };
}

/** A letter closed by `c` towards its hairline: most of the width goes first. */
const squeezed = (w, hair, c) => hair + (w - hair) * (1 - c) ** 2;

/** A letter pressed flat on its own baseline, a rule of the grid: where the opening rises from. */
function flat(place) {
  const angle = (place.turn * Math.PI) / 180;
  return { ...place, cx: place.cx - (Math.sin(angle) * place.h) / 2, cy: place.cy + (Math.cos(angle) * place.h) / 2, h: 0 };
}

/**
 * A letter at the share `u` of its way from `from`, at `velocity`, to `to`. `via` the line it
 * closes, changes at CHANGE (`old` before), travels from `lead`, and opens.
 */
export function wayAt({ from, velocity, via, lead }, to, u) {
  const place = { cx: 0, cy: 0, w: 0, h: 0, g: 0, turn: 0, c: 0, p: 0, old: false };
  const go = (keys, share, long) => keys.forEach((key) => (place[key] = travel(from[key], to[key], velocity[key] * long, share)));
  if (!via) go(KEYS, u, 1);
  else {
    go(MOVES, clamp((u - lead) / (ARRIVE - lead)), ARRIVE - lead);
    place.old = u < CHANGE;
    const { w, g } = place.old ? from : to;
    Object.assign(place, { w, g, c: u < CLOSE ? travel(from.c, 1, velocity.c * CLOSE, u / CLOSE) : mix(1, to.c, ease(clamp((u - OPEN) / (1 - OPEN)))) });
  }
  return Object.assign(place, { w: Math.max(0, place.w), h: Math.max(0, place.h), c: clamp(place.c) });
}

// --- The face: how wide and how heavy it goes, and what each letter's ink measures there.

/** The files of a family, as the page's own stylesheets declare them. */
function filesOf(family, letters) {
  const holds = (range, letter) => !range || range.split(",").some((part) => {
    const [from, to] = part.trim().replace(/^u\+/i, "").split("-"), code = letter.codePointAt(0);
    return code >= parseInt(from.replace(/\?/g, "0"), 16) && code <= parseInt(to ?? from.replace(/\?/g, "f"), 16);
  });
  const found = [];
  for (const sheet of document.styleSheets) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // a stylesheet of another origin, unless its link says crossorigin
    }
    for (const rule of rules) {
      if (rule.constructor.name !== "CSSFontFaceRule" || rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim() !== family) continue;
      const range = rule.style.getPropertyValue("unicode-range");
      if (!letters.some((letter) => holds(range, letter))) continue;
      const source = rule.style.getPropertyValue("src").replace(/url\("?([^")]+)"?\)/g, (_, path) => `url("${new URL(path, sheet.href || location.href)}")`);
      found.push({ source, range: range || "U+0-10FFFF" });
    }
  }
  return found;
}

/**
 * The display face: --kinetic-type-widths and -weights end its axes, -fixed holds the others. A
 * canvas reads letters' ink, half a letter a task; its stand-in serves until the face arrives.
 */
function typeface(changed) {
  const canvas = Object.assign(document.createElement("canvas"), { width: SIZE * 2.6, height: SIZE * 1.4 });
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  const inks = new Map(); // letter to its [left, right] of ink, in ems, at each instance
  const ORIGIN = SIZE * 0.6, GUARD = 4; // where the canvas puts the pen, and how far a box may miss
  let face = null, named = 0, waiting = null, chain = Promise.resolve();

  const described = () => {
    const style = getComputedStyle(document.documentElement), of = (name) => style.getPropertyValue(name).trim();
    const two = (name, otherwise) => (of(name) || otherwise).split(/\s+/).map(Number);
    const stack = of("--font-display");
    return {
      stack, family: stack.split(",")[0].replace(/["']/g, "").trim(),
      widths: two("--kinetic-type-widths", "75 125"), weights: two("--kinetic-type-weights", "200 900"),
      fixed: of("--kinetic-type-fixed").replace(/^normal$/, ""),
    };
  };
  const step = (ends, share) => Math.round(mix(ends[0], ends[1], share));
  // Until the face is here, the stack's generic family: canvas and page draw that alike.
  const familyOf = (of) => (of.names || of.whole ? of.stack : of.stack.split(",").at(-1).trim());
  const fontOf = (on, w, g) => (on.names ? `${step(on.weights, g / (WEIGHTS - 1))} ${SIZE}px "${on.names[w][g]}"` : `400 ${SIZE}px ${familyOf(on)}`);

  /** Where ink ends near column `x`, to part of a pixel: a strip about it, read from outside in. */
  const edge = (x, right) => {
    const from = x - GUARD, { data } = pen.getImageData(from, 0, 2 * GUARD, canvas.height);
    for (let i = 0; i < 2 * GUARD; i++) {
      const column = right ? 2 * GUARD - 1 - i : i;
      let darkest = 0;
      for (let y = 0; y < canvas.height; y++) darkest = Math.max(darkest, data[(y * 2 * GUARD + column) * 4 + 3]);
      if (darkest) return from + column + (right ? darkest / 255 : 1 - darkest / 255);
    }
    return x;
  };

  /** Where the ink of a letter begins and ends, from the pen's place, in ems, at each weight of
      the width `w` of `on`. */
  const inksAt = (on, letter, w) =>
    Array.from({ length: WEIGHTS }, (_, g) => {
      pen.font = fontOf(on, w, g);
      const box = pen.measureText(letter);
      const about = [ORIGIN - box.actualBoundingBoxLeft, ORIGIN + box.actualBoundingBoxRight];
      // The stand-in is there for a moment: the box the canvas gives is near enough.
      if (!on.names) return about.map((x) => (x - ORIGIN) / SIZE);
      // The box may miss by a pixel or two, so the ink itself is read.
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.fillText(letter, ORIGIN, SIZE);
      return about.map((x, right) => (edge(Math.round(x), right) - ORIGIN) / SIZE);
    });
  const inksOf = (on, letter) => WIDTHS.map((_, w) => inksAt(on, letter, w));

  const of = (letter) => {
    if (!inks.has(letter)) inks.set(letter, inksOf(face, letter));
    return inks.get(letter);
  };

  /** Takes a face as measured from here on: its capitals' height, its baseline, its inks. */
  const take = (next, measured) => {
    const same = next.key && next.key === face?.key; // the same face: letters are added to it
    if (!same) inks.clear();
    for (const [letter, table] of measured) inks.set(letter, table);
    face = next;
    pen.font = fontOf(face, WIDTHS.length >> 1, 2);
    face.cap = pen.measureText("H").actualBoundingBoxAscent / SIZE || 0.71;
    const probe = document.createElement("span");
    probe.style.cssText = `position:absolute;visibility:hidden;display:block;font:${SIZE}px/1 ${familyOf(face)}`;
    // An empty box of no height sits on the baseline.
    const foot = document.createElement("span");
    foot.style.cssText = "display:inline-block;height:0";
    probe.append(foot, "H");
    document.body.append(probe);
    face.base = (foot.getBoundingClientRect().bottom - probe.getBoundingClientRect().top) / SIZE;
    probe.remove();
    if (!same) changed();
  };

  /** Measures a face half a letter at each step, then takes it. */
  function* measuring(next, letters, done) {
    const measured = new Map();
    for (const letter of letters) {
      const table = [];
      for (let w = 0; w < WIDTHS.length; w++) {
        table.push(inksAt(next, letter, w));
        if (w % (WIDTHS.length / 2) === WIDTHS.length / 2 - 1) yield;
      }
      measured.set(letter, table);
    }
    take(next, measured);
    done();
  }
  // A step is a task of its own, sent by message: the page answers between two.
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    if (waiting && !waiting.next().done) port2.postMessage(null);
    else waiting = null;
  };

  const load = async (letters) => {
    const next = described(), key = `${next.family} ${next.widths} ${next.weights}`;
    if (face?.key === key && letters.every((letter) => inks.has(letter))) return;
    if (!face) {
      const standIn = { ...next, key: "", names: null };
      take(standIn, new Map(letters.map((letter) => [letter, inksOf(standIn, letter)])));
    }
    // Of a face already measured only the letters that are new: a word being typed waits for one.
    const same = face.key === key;
    const wanted = same ? letters.filter((letter) => !inks.has(letter)) : [...new Set([...inks.keys(), ...letters])];
    const files = filesOf(next.family, wanted);
    let names = same ? face.names : null;
    if (!names && files.length) {
      const stem = `ink-${++named}`;
      names = WIDTHS.map((_, w) => Array.from({ length: WEIGHTS }, (_, g) => `${stem}-${w}-${g}`));
      names.files = new Set();
    }
    if (names) {
      // A letter may bring a file of its own, one of another range.
      const fresh = files.filter(({ source }) => !names.files.has(source));
      for (const { source } of fresh) names.files.add(source);
      const loaded = await Promise.all(
        names.flatMap((row, w) =>
          row.flatMap((name, g) =>
            fresh.map(({ source, range }) => {
              const one = new FontFace(name, source, { stretch: `${step(next.widths, WIDTHS[w])}%`, weight: `${step(next.weights, g / (WEIGHTS - 1))}`, unicodeRange: range });
              document.fonts.add(one);
              return one.load().then(() => true, () => false);
            }),
          ),
        ),
      );
      if (!loaded.every(Boolean)) names = null; // it did not come: the generic family stays
    } else {
      // The stylesheet cannot be read: the face is measured as the page draws it, in one instance.
      next.whole = (await document.fonts.load(`400 ${SIZE}px ${next.stack}`, letters.join("")).catch(() => [])).length > 0;
    }
    // The face in use stays until the new one is measured whole.
    await new Promise((done) => {
      waiting = measuring({ ...next, key, names }, wanted, done);
      port2.postMessage(null);
    });
  };

  return {
    /** Measures `letters`, one call after another: with the stand-in at once, then with the face. */
    load: (letters) => (chain = chain.then(() => load(letters)).catch(() => {})),
    /** Measures at once what still waits: a held clock wants the whole word now. */
    finish() {
      while (waiting && !waiting.next().done);
      waiting = null;
    },
    /** Leaves off measuring. */
    drop() {
      waiting = null;
      port1.close();
    },

    /** The instance that sets a letter nearest to an ink `wide` (ems) at a weight (0 to 1), and where its ink then lies. */
    set(letter, wide, weight) {
      const table = of(letter);
      const g = clamp(weight) * (WEIGHTS - 1), low = Math.min(Math.floor(g), WEIGHTS - 2);
      const edge = (w, side) => mix(table[w][low][side], table[w][low + 1][side], g - low);
      const inkAt = (w) => edge(w, 1) - edge(w, 0);
      const last = WIDTHS.length - 2;
      let w = 0;
      while (w < last && inkAt(w + 1) < wide) w++;
      const along = clamp((wide - inkAt(w)) / (inkAt(w + 1) - inkAt(w) || 1));
      const [narrowest, widest] = face.widths, [thinnest, boldest] = face.weights;
      // In steps, so that an instance seen before is drawn from what the browser already holds.
      const stretch = Math.round(mix(narrowest, widest, mix(WIDTHS[w], WIDTHS[w + 1], along)) / 4) * 4;
      const heavy = Math.round(mix(thinnest, boldest, clamp(weight)) / 20) * 20;
      const at = clamp((stretch - narrowest) / (widest - narrowest));
      let k = 0;
      while (k < last && WIDTHS[k + 1] <= at) k++;
      const part = (at - WIDTHS[k]) / (WIDTHS[k + 1] - WIDTHS[k]);
      const left = mix(edge(k, 0), edge(k + 1, 0), part), right = mix(edge(k, 1), edge(k + 1, 1), part);
      return { left, ink: right - left || 1, axes: `"wdth" ${stretch}, "wght" ${heavy}${face.fixed ? `, ${face.fixed}` : ""}` };
    },

    /** How far a letter goes over and under a capital, in capitals: an accent, a tail. */
    reach(letter) {
      pen.font = fontOf(face, WIDTHS.length >> 1, 2);
      const box = pen.measureText(letter), cap = face.cap * SIZE;
      return [box.actualBoundingBoxAscent / cap - 1, box.actualBoundingBoxDescent / cap].map((by) => (by > 0.06 ? by : 0));
    },

    /** A letter's ink at a middle width and a heavy weight: its natural share of a line. */
    natural: (letter) => of(letter)[WIDTHS.length >> 1][2][1] - of(letter)[WIDTHS.length >> 1][2][0],
    get family() {
      return familyOf(face);
    },
    get cap() {
      return face.cap;
    },
    get base() {
      return face.base;
    },
    get ready() {
      return face !== null;
    },
  };
}

/** Where a key stands once its row's words have widened: a still copy of the row says. */
function settled(group, chosen) {
  const twin = group.cloneNode(true);
  twin.dataset.gone = ""; // no part of the page, to move() and to this script
  for (const each of [twin, ...twin.querySelectorAll("*")]) each.style.transition = "none";
  twin.style.cssText += `;position:absolute;margin:0;visibility:hidden;width:${group.offsetWidth}px`;
  group.after(twin);
  const key = twin.querySelectorAll("*")[[...group.querySelectorAll("*")].indexOf(chosen)];
  const place = { translate: `${key.offsetLeft}px ${key.offsetTop}px`, width: `${key.offsetWidth}px`, height: `${key.offsetHeight}px` };
  twin.remove();
  return place;
}

/** Lays a group's mark under its chosen key; it travels there by its own transition. */
function lay(group) {
  // The row's own keys: what a menu in a bar calls current is not the bar's.
  const chosen = [...group.querySelectorAll('[aria-pressed="true"], [aria-selected="true"], [aria-current="page"]')].find((key) => !key.closest(".menu-list"));
  let mark = group.querySelector(":scope > .mark");
  const fresh = !mark;
  if (fresh) group.append((mark = Object.assign(document.createElement("i"), { className: "mark", ariaHidden: "true" })));
  group.dataset.marked = "";
  if (fresh) mark.style.transition = "none";
  mark.style.opacity = chosen ? "" : "0";
  if (chosen) Object.assign(mark.style, settled(group, chosen));
  if (fresh) {
    void mark.offsetWidth; // the first place stands before the way is set
    mark.style.transition = "";
  }
}

/** How far a screen has come up the window: 0 while its top is at the window's foot, 1 once its
    own foot is there. */
export const passed = (top, height, window) => clamp((window - top) / height);

export function mount(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const listening = new AbortController(), { signal } = listening;
  const on = (target, type, run, options) => target.addEventListener(type, run, { signal, ...options });
  const stages = new Map(), groups = new Set(), watching = [];
  let running = false, held = false, moment = 0, wave = 0, before = 0, asked = 0, lean = 0, opened = false;
  const face = typeface(() => {
    for (const one of stages.values()) one.refit();
    ask();
  });
  // Two beats a second, and what a press or the opening sets off lands on one.
  const beat = () => Math.ceil((moment + 0.9) * 2) / 2 - moment;

  // --- A stage is a poster, or a word by itself. The letters are the stage's own: every sheet in
  // sight draws them at the same places, in its own colours.
  function stage(element) {
    const views = () => (element.matches(POSTERS) ? [...element.querySelectorAll("[data-view]")].filter((view) => view.querySelector("[data-word]")) : [element]);
    const sheets = views(), ends = new AbortController(), watched = [];
    const hear = (type, run, options) => element.addEventListener(type, run, { signal: ends.signal, ...options });
    const wordOf = (sheet) => (sheet.matches("[data-word]") ? sheet : sheet.querySelector("[data-word]"));
    const lettersOf = (sheet) => [...(wordOf(sheet).dataset.word || "").toUpperCase()];
    const linesOf = (sheet) => [...sheet.querySelectorAll("[data-set]")];
    let at = sheets.length > 1 ? clamp(Math.round(Number(element.dataset.at) || 0), 0, sheets.length - 1) : 0;
    const full = (sheet) => ({ sheet, from: Array(COLUMNS).fill(1), to: 1, start: -1e9, length: 1 });
    let stack = [full(sheets[at])]; // the sheets in sight, the lowest first
    // A word by itself is measured once it is near, and waits empty for its face.
    let particles = [], leaving = [], flight = null, box = null, seen = sheets.length > 1, unset = true, scrolled = 0, turns = 0, shown = false;
    const lines = new Map(); // a line of text to how far it has set itself, and where it is going
    const pointer = { x: 0, y: 0, on: 0, force: 0 };
    const layers = new Map(sheets.map((sheet) => {
      const layer = Object.assign(document.createElement("span"), { className: "letters", ariaHidden: "true" });
      sheet.append(layer);
      return [sheet, layer];
    }));

    // A line that has not begun to set is not painted, and the keyboard does not find it.
    const setLine = (line, value) => {
      line.style.visibility = value > 0 ? "" : "hidden";
      if (value >= 1) line.style.removeProperty("--set");
      else line.style.setProperty("--set", value.toFixed(3));
    };
    for (const sheet of sheets) {
      // Of a poster one view shows, and the keyboard finds no other.
      if (sheets.length > 1) sheet.toggleAttribute("data-off", (sheet.inert = sheet !== sheets[at]));
      for (const line of linesOf(sheet)) {
        const value = sheet === sheets[at] ? 1 : 0;
        lines.set(line, { from: value, to: value, value, t0: 0, span: 1 });
        setLine(line, value);
      }
    }

    /** A sheet's word box and how it is laid: --word-lines, --word-turn (1: runs up), --word-climb
        (height at the left, and gain to the right). Read once: reading in a frame lays out twice. */
    const read = (sheet) => {
      const word = wordOf(sheet), style = getComputedStyle(word);
      const outer = sheet.getBoundingClientRect(), inner = word.getBoundingClientRect(), whole = element.getBoundingClientRect();
      // A page that move() is still growing into place is measured as it will stand.
      const scale = sheet.offsetWidth ? outer.width / sheet.offsetWidth : 1, grown = Math.abs(scale - 1) > 0.005 ? scale : 1;
      return {
        top: whole.top + scrollY, tall: whole.height,
        size: { width: outer.width / grown, height: outer.height / grown },
        x: (inner.left - outer.left) / grown, y: (inner.top - outer.top) / grown, width: inner.width / grown, height: inner.height / grown,
        lines: Math.max(1, Number(style.getPropertyValue("--word-lines")) || 1),
        hair: parseFloat(style.getPropertyValue("--kinetic-type-rule")) || 3,
        turn: Number(style.getPropertyValue("--word-turn")) || 0,
        climb: style.getPropertyValue("--word-climb").split(" ").filter(Boolean).map(Number),
        period: parseFloat(style.getPropertyValue("--kinetic-type-wave")) || 4,
        columns: clamp(Number(getComputedStyle(sheet).getPropertyValue("--cols")) || COLUMNS, 1, COLUMNS),
      };
    };

    /** Each letter's place at this moment: in the word's box, with the wave, the pointer, and the scroll. */
    const compose = (letters) => {
      const { x, y, width, height, turn, climb } = box;
      const along = turn ? height : width, across = turn ? width : height;
      // Where the box has more than one line, each word of a name or group of a sum takes its own.
      const parts = box.lines > 1 ? letters.join("").split(/[ \u2009]/) : [], names = parts.length > 1 ? parts : null;
      const count = names?.length ?? box.lines, per = Math.ceil(letters.length / count), between = count > 1 ? across * GAP : 0;
      const tall = (across - between * (count - 1)) / count;
      const places = letters.map(() => ({ w: 0, h: 0, g: 0, turn: turn ? -90 : 0, cx: x, cy: y, c: 0, p: 0 }));
      for (let row = 0, first = 0; row < count; row++) {
        const set = names ? [...names[row]] : letters.slice(row * per, (row + 1) * per);
        const begin = names ? first : row * per;
        first += set.length + 1;
        const gaps = set.slice(1).map((letter, i) => tall * GAP * (((SIDES[set[i]]?.[1] ?? 1) + (SIDES[letter]?.[0] ?? 1)) / 2));
        const natural = set.map((letter) => (letter === " " ? 0.3 : face.natural(letter)));
        const rest = fill(natural, gaps, along);
        const middle = (turn ? x : y) + row * (tall + between) + tall / 2;
        const spans = set.map((letter, i) => {
          const index = begin + i;
          let { share, weight } = calm.matches ? { share: 1, weight: 1 } : breath(wave / box.period + scrolled * 1.5, index, letters.length);
          if (ROUND.includes(letter)) share = 1 + (share - 1) / 2;
          if (pointer.force > 0.001) {
            // How near the pointer is to the letter's place at rest: further where a line has few letters.
            const reach = turn ? y + height - pointer.y : pointer.x - x, aside = Math.abs((turn ? pointer.x : pointer.y) - middle);
            const near = Math.exp(-(((reach - rest[i][0] - rest[i][1] / 2) / (along * Math.max(0.13, 0.65 / per))) ** 2)) * Math.exp(-((aside / (tall * 1.4)) ** 4));
            share *= 1 + pointer.force * PUSH * near;
            weight = mix(weight, 0.16 + 0.84 * near, pointer.force);
          }
          return { share: natural[i] * share, weight: clamp(weight * (1 - 0.7 * scrolled)) };
        });
        fill(spans.map((each) => each.share), gaps, along).forEach(([start, wide], i) => {
          // A climbing word is as tall, letter by letter, as the slope is where the letter begins.
          const high = climb.length === 2 && !turn ? tall * clamp(climb[0] + (climb[1] * start) / along) : tall;
          // With an accent or a tail a letter is the shorter, so that all of it stays in its line.
          const [over, under] = face.reach(set[i]), own = high / (1 + over + under), drop = ((over - under) * own) / 2;
          places[begin + i] = {
            w: wide, h: own, g: spans[i].weight, turn: turn ? -90 : 0,
            cx: turn ? middle + drop : x + start + wide / 2,
            cy: turn ? y + height - start - wide / 2 : middle + (tall - high) / 2 + drop,
            c: 0, p: set[i] === " " ? 0 : 1,
          };
        });
      }
      return places;
    };

    const unmade = (node) => (node?.line?.remove(), node?.remove());
    const drop = (particle) => particle.nodes.forEach(unmade);
    /** Draws one letter in every sheet where it can be seen; `due`: set anew, not only moved. */
    const paint = (particle, due) => {
      const { cx, cy, h, g, turn, c, p } = particle.now;
      const w = squeezed(particle.now.w, box.hair, c);
      if (due || !particle.set) particle.set = face.set(particle.letter, (w * face.cap) / Math.max(h, 1), g * (1 - c));
      const { left, ink, axes } = particle.set;
      const tall = h / (face.cap * SIZE), wide = w / (ink * SIZE);
      const place = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px) rotate(${turn.toFixed(2)}deg)`;
      const transform = `${place} translate(${(-w / 2 - left * SIZE * wide).toFixed(2)}px, ${(-h / 2 - (face.base - face.cap) * SIZE * tall).toFixed(2)}px) scale(${wide.toFixed(4)}, ${tall.toFixed(4)})`;
      const rule = `${place} translate(${-box.hair / 2}px, ${(-h / 2).toFixed(2)}px) scale(${box.hair}, ${h.toFixed(2)})`;
      // Nearly closed, the letter gives way to its line: two letters are the same line there.
      const given = smooth(clamp((c - MELT) / (1 - MELT)));
      const area = boundsOf({ ...particle.now, w });
      for (const entry of stack) {
        const layer = layers.get(entry.sheet);
        let node = particle.nodes.get(layer);
        // Drawn once where one sheet is all that shows there: twice only where the front crosses it.
        if (!shows(area, entry.columns, entry.covered, box.size)) {
          if (node) node.style.visibility = "hidden";
          if (node?.line) node.line.style.opacity = 0;
          continue;
        }
        if (!node) {
          node = Object.assign(document.createElement("span"), { textContent: particle.letter });
          node.style.fontSize = `${SIZE}px`;
          particle.nodes.set(layer, node);
          layer.append(node);
        }
        node.style.visibility = "";
        if (node.family !== face.family) node.style.fontFamily = node.family = face.family;
        // A letter whose axes have not changed is only moved: it is not laid out anew.
        if (node.axes !== axes) node.style.fontVariationSettings = node.axes = axes;
        node.style.transform = transform;
        node.style.opacity = given ? (1 - given).toFixed(3) : "";
        if (given && !node.line) node.line = layer.appendChild(document.createElement("i"));
        if (node.line) node.line.style.cssText = `opacity:${(given * p).toFixed(3)};transform:${rule}`;
      }
    };

    /** Runs each sheet down the columns to this moment, and puts away what is covered whole. */
    const run = () => {
      for (const entry of stack) {
        const stagger = (entry.length * 0.36) / Math.max(1, box.columns - 1), each = entry.length - stagger * (box.columns - 1);
        entry.columns = entry.from.map((from, k) => mix(from, entry.to, ease(clamp((moment - entry.start - Math.floor((k * box.columns) / COLUMNS) * stagger) / each))));
      }
      if (stack.every((entry) => moment - entry.start >= entry.length) && stack.length > 1) {
        const top = stack.findLast((entry) => entry.to === 1) ?? stack[0];
        for (const entry of stack) {
          if (entry === top) continue;
          for (const particle of particles.concat(leaving)) {
            unmade(particle.nodes.get(layers.get(entry.sheet)));
            particle.nodes.delete(layers.get(entry.sheet));
          }
        }
        stack = [top];
      }
      for (const sheet of sheets) sheet.toggleAttribute("data-off", !stack.some((entry) => entry.sheet === sheet));
      let covered = Array(COLUMNS).fill(0);
      for (let depth = stack.length - 1; depth >= 0; depth--) {
        const entry = stack[depth], whole = depth === 0;
        entry.covered = covered;
        if (whole) entry.columns = entry.columns.map(() => 1);
        covered = covered.map((value, k) => Math.max(value, entry.columns[k]));
        entry.sheet.style.zIndex = String(depth + 1);
        entry.sheet.toggleAttribute("data-entering", !whole);
        entry.columns.forEach((value, k) => (whole ? entry.sheet.style.removeProperty(`--col-${k + 1}`) : entry.sheet.style.setProperty(`--col-${k + 1}`, value.toFixed(4))));
      }
    };

    /** Draws this moment: the sheets, their lines of text, then every letter. */
    const draw = () => {
      if (!box) return;
      run();
      for (const [line, state] of lines) {
        const u = clamp((moment - state.t0) / state.span);
        const value = u >= 1 ? state.to : mix(state.from, state.to, ease(u));
        if (value !== state.value) setLine(line, (state.value = value));
      }
      const through = flight ? clamp((moment - flight.start) / flight.length) : 1;
      // In the opening a letter is a hairline from the start, and takes its weight on the beat.
      const thin = flight?.opening ? smooth(clamp((1 - through) / 0.24)) : 1;
      // The letters that are set, not those data-word says: a new word waits for its measures.
      const targets = compose(particles.map((particle) => particle.to));
      // Held, a moment is drawn whole; on a device that falls behind, a letter is set anew less often.
      const due = (i) => held || (turns + i) % (EVERY + lean) === 0;
      turns++;
      const step = (particle, to, i) => {
        particle.target = to;
        particle.now = placeAt(particle, moment);
        if (particle.now === to) particle.from = null;
        // The glyph is changed only while the letter is a line.
        const letter = particle.now.old ? particle.from.letter : particle.to;
        if (letter !== particle.letter) {
          particle.letter = letter;
          particle.set = null;
          particle.nodes.forEach((node) => (node.textContent = letter));
        }
        if (thin < 1 && particle.from) particle.now.g *= thin;
        paint(particle, due(i));
      };
      particles.forEach((particle, i) => step(particle, targets[i], i));
      leaving = leaving.filter((particle, i) => {
        if (moment >= particle.t0 + particle.span) return drop(particle), false;
        step(particle, particle.target, i);
        return true;
      });
      if (through >= 1) flight = null;
    };

    /** Where a letter is at `time`: on its way, or at its target. */
    const placeAt = (particle, time) => {
      const u = particle.from ? clamp((time - particle.t0) / particle.span) : 1;
      return u < 1 ? wayAt(particle, particle.target, u) : particle.target;
    };
    /** Sends a letter to `to` in `after` seconds, over `length`, keeping its speed. A `turn` goes
        through the line, unless back to the letter still shown. */
    const setOut = (particle, to, after, length, turn) => {
      const u = particle.from ? (moment - particle.t0) / particle.span : 1;
      const flying = u > 0 && u < 0.999;
      let velocity = STILL;
      if (flying) {
        const before = wayAt(particle, particle.target, u - 0.001), next = wayAt(particle, particle.target, u + 0.001);
        velocity = { ...STILL };
        for (const key of MOVES) velocity[key] = ((next[key] - before[key]) / 0.002) * (length / particle.span);
      }
      const via = turn && !(flying && particle.to === particle.letter);
      Object.assign(particle, { from: { ...particle.now, letter: particle.letter }, velocity, via, lead: flying ? 0 : SET_OUT, t0: moment + (flying ? 0 : after), span: length, target: to });
    };

    /**
     * Sets the shown sheet's word over `length` seconds (0: at once). A turn treats every letter
     * alike, by its place: those too many close, new ones open. A typed word goes straight; in the
     * opening each letter rises by its column.
     */
    const arrange = (length, opening, typed) => {
      element.dataset.drawn = ""; // from here the letters are the word: its stand-in goes
      const letters = lettersOf(sheets[at]), old = particles.concat(leaving), places = compose(letters);
      const most = Math.max(letters.length, old.length), lag = typed ? 0 : length * Math.min(LAG, 0.3 / most);
      const each = length - (most - 1) * lag;
      particles = letters.map((letter, i) => {
        const particle = old[i] ?? { letter, nodes: new Map(), now: opening ? flat(places[i]) : { ...places[i], c: 1, p: 0 } };
        particle.to = letter;
        if (!length) Object.assign(particle, { from: null, now: places[i], target: places[i] });
        else if (opening) {
          const along = box.turn ? (box.y + box.height - places[i].cy) / box.height : (places[i].cx - box.x) / box.width;
          setOut(particle, places[i], length * 0.4 * clamp(along), length * 0.6, false);
        } else setOut(particle, places[i], i * lag, each, !typed);
        return particle;
      });
      leaving = old.slice(letters.length);
      leaving.forEach((particle, i) => {
        particle.to = particle.letter;
        if (length) setOut(particle, { ...particle.now, c: 1, p: 0 }, (letters.length + i) * lag, each, !typed);
        else drop(particle);
      });
      if (!length) leaving = [];
    };

    /** Sends the lines of every sheet but the shown one away, and sets the shown one's once no letter lies on them. */
    const setLines = (length) => {
      const samples = Array.from({ length: 21 }, (_, k) => {
        const time = moment + (k / 20) * length;
        return { u: k / 20, boxes: particles.concat(leaving).map((particle) => boundsOf(placeAt(particle, time))).filter((area) => area.h > 2 && area.w > 2) };
      });
      const outer = sheets[at].getBoundingClientRect();
      for (const [line, state] of lines) {
        const shown = sheets[at].contains(line);
        const area = shown && line.getBoundingClientRect();
        const after = shown && length ? Math.max(LINES, clearedAt(samples, { x: area.left - outer.left, y: area.top - outer.top, w: area.width, h: area.height })) * length : 0;
        Object.assign(state, { from: length ? state.value : +shown, to: +shown, t0: moment + after, span: shown ? (length ? SETTING : 1) : Math.max(length * OUT, 0.001) });
      }
    };

    /** Turns to the sheet of that number. */
    const turnTo = (next) => {
      next = clamp(Math.round(next), 0, sheets.length - 1);
      if (next === at) return;
      unset = false; // a turn is answered at once, whatever the word was waiting for
      const sheet = sheets[next], old = sheets[at];
      at = next;
      element.dataset.at = String(next);
      // The coming sheet takes its room first; its bar sets out from where it lay.
      sheet.removeAttribute("data-off");
      void sheet.offsetWidth;
      // The keyboard goes with the page: to the same key on the sheet that comes.
      const focused = old.contains(document.activeElement) ? document.activeElement : null;
      for (const each of sheets) each.inert = each !== sheet;
      // The poster's days are pressed on the masts further down too.
      const masts = element.matches("[data-poster]") ? [...root.querySelectorAll("[data-stays]")].filter((mast) => !element.contains(mast)) : [];
      for (const each of [...sheets, ...masts]) {
        for (const key of each.querySelectorAll("[data-to]")) key.setAttribute("aria-pressed", String(Number(key.dataset.to) === next));
      }
      const length = calm.matches || !box ? 0 : beat();
      const index = stack.findIndex((entry) => entry.sheet === sheet);
      if (!length) stack = [full(sheet)];
      // A sheet that lies below is uncovered by what ran over it drawing back.
      else if (index >= 0) stack.forEach((entry, depth) => depth >= index && Object.assign(entry, { from: entry.columns ?? entry.from, to: depth === index ? 1 : 0, start: moment, length }));
      else stack.push({ sheet, from: Array(COLUMNS).fill(0), columns: Array(COLUMNS).fill(0), to: 1, start: moment, length });
      for (const each of [...sheets, ...masts]) for (const group of each.querySelectorAll(MARKED)) lay(group);
      stays();
      box = read(sheet);
      arrange(length);
      setLines(length);
      flight = length ? { start: moment, length } : null;
      draw();
      // Only now is the sheet that comes shown, and a hidden key takes no focus.
      if (focused?.dataset.to !== undefined) sheet.querySelector(`[data-to="${focused.dataset.to}"]`)?.focus({ preventScroll: true });
    };

    /** Reads the page again and stands the word as it is: at the start, on a new size or face. */
    const measure = () => {
      if (unset || !face.ready) return;
      if (!seen) return void (box = null);
      box = read(sheets[at]);
      leaving.forEach(drop);
      leaving = [];
      flight = null;
      arrange(0);
      setLines(0);
      particles.forEach((particle) => (particle.set = null));
      draw();
    };

    /** Reads the box again — a size or a face changed — without cutting short what is on its way:
        every frame composes from the box. */
    const refit = () => {
      if (unset || !face.ready) return;
      if (!seen) return void (box = null);
      if (!box) return measure();
      box = read(sheets[at]);
      particles.forEach((particle) => (particle.set = null));
      draw();
      ask();
    };

    /** A new data-word on the shown sheet: the letters go to it as they do between views. */
    const reword = () => face.load(sheets.flatMap(lettersOf)).then(() => {
      if (unset || ends.signal.aborted || lettersOf(sheets[at]).join("") === particles.map((particle) => particle.to).join("")) return;
      if (!seen) return void (box = null);
      box = read(sheets[at]);
      // A word typed from a field (data-typed) is set at once; another turns, landing on a beat.
      const typed = wordOf(sheets[at]).hasAttribute("data-typed");
      const length = calm.matches ? 0 : typed ? TYPED : beat();
      arrange(length, false, typed);
      flight = length ? { start: moment, length } : null;
      draw();
      ask();
    });

    // The pointer pushes over the word's box (40px past its sides) until it leaves or a finger lifts;
    // the page still scrolls (touch-action: pan-y).
    watched.push(new MutationObserver((changes) => {
      if (changes.some((change) => change.attributeName === "data-at")) turnTo(Number(element.dataset.at));
      if (changes.some((change) => change.attributeName === "data-word")) reword();
      ask();
    }));
    watched[0].observe(element, { subtree: true, attributeFilter: ["data-at", "data-word"] });
    hear("click", (event) => {
      const key = event.target.closest("[data-to]");
      if (key && sheets.length > 1 && !event.target.closest("[data-own]")) turnTo(Number(key.dataset.to));
    });
    const point = (event) => {
      const outer = sheets[at].getBoundingClientRect(); // an event, not a frame: the page is laid out
      pointer.x = event.clientX - outer.left;
      pointer.y = event.clientY - outer.top;
      const word = box && { left: box.x - 40, right: box.x + box.width + 40, top: box.y - box.height * 0.08, bottom: box.y + box.height * 1.08 };
      pointer.on = word && pointer.x >= word.left && pointer.x <= word.right && pointer.y >= word.top && pointer.y <= word.bottom ? 1 : 0;
      ask();
    };
    hear("pointermove", point, { passive: true });
    hear("pointerdown", point, { passive: true });
    for (const type of ["pointerleave", "pointercancel", "pointerup"]) {
      hear(type, (event) => {
        if (type === "pointerup" && event.pointerType === "mouse") return;
        pointer.on = 0;
        ask();
      }, { passive: true });
    }
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && !box) measure();
      ask();
    }, { rootMargin: "25% 0px" });
    // Measured near, drawn on screen only.
    const eye = new IntersectionObserver(([entry]) => {
      shown = entry.isIntersecting;
      ask();
    });
    const sized = new ResizeObserver(() => box && refit());
    sight.observe(element);
    eye.observe(element);
    sized.observe(element);
    for (const sheet of sheets) sized.observe(wordOf(sheet));
    watched.push(sight, eye, sized);

    return {
      refit,
      letters: () => sheets.flatMap(lettersOf),
      /** Sets the word for the first time: rising from its line if `rise` and in sight, else standing. */
      set(rise) {
        if (!unset) return;
        unset = false;
        const { top, bottom } = element.getBoundingClientRect();
        if (!rise || bottom <= 0 || top >= window.innerHeight) {
          measure();
          return ask();
        }
        seen = true;
        box = read(sheets[at]);
        const length = beat();
        arrange(length, true);
        flight = { start: moment, length, opening: true };
        draw();
        ask();
      },
      /** Whether the views and the letters' layers are still the ones it was made with. */
      whole: () => {
        const now = views();
        return now.length === sheets.length && now.every((view, i) => view === sheets[i]) && [...layers.values()].every((layer) => layer.isConnected);
      },
      /** Moves what eases by `dt` seconds, and draws. */
      tick(dt) {
        if (!shown && !held) return;
        // A push is felt at once and lets go slowly.
        pointer.force += ((calm.matches ? 0 : pointer.on) - pointer.force) * (1 - Math.exp(-dt / (pointer.on ? 0.085 : 0.3)));
        if (Math.abs(pointer.force - pointer.on) < 0.001) pointer.force = pointer.on;
        scrolled = calm.matches || !box ? 0 : clamp((scrollY - box.top) / (box.tall || 1));
        draw();
      },
      busy: () => shown && (flight !== null || stack.length > 1 || [...lines.values()].some((state) => state.value !== state.to) || (pointer.force !== pointer.on && !calm.matches) || (running && !calm.matches)),
      dispose() {
        ends.abort();
        for (const watch of watched) watch.disconnect();
        layers.forEach((layer) => layer.remove());
        delete element.dataset.drawn;
      },
    };
  }

  // --- Time: frames while something moves; held, seek() alone draws. judge(dt): under 45 frames a
  // second, lean is 1 (letters set anew every third frame, running lines rest: data-lean); above 55
  // for ten seconds it ends.
  let spent = 0, drawn = 0, good = 0;
  function judge(dt) {
    spent += dt;
    drawn++;
    if (spent < 1) return;
    const rate = drawn / spent;
    spent = drawn = 0;
    good = rate > 55 ? good + 1 : 0;
    if (rate < 45 && !lean) lean = 1;
    else if (good >= 10 && lean) lean = 0;
    else return;
    document.documentElement.toggleAttribute("data-lean", lean > 0);
  }
  // --through is set on each screen in sight (see passed); under reduced motion it is 1.
  let screens = [];
  function climb() {
    // All are read before any is written.
    const read = screens.map((screen) => screen.getBoundingClientRect());
    read.forEach(({ top, height, bottom }, i) => {
      if (bottom < 0 || top > window.innerHeight) return;
      screens[i].style.setProperty("--through", calm.matches ? "1" : passed(top, height, window.innerHeight).toFixed(3));
    });
  }
  function frame(now) {
    climb();
    asked = 0;
    const dt = before ? Math.min(0.064, (now - before) / 1000) : 1 / 60;
    before = now;
    moment += dt;
    if (running && !calm.matches) {
      wave += dt;
      judge(dt);
    }
    for (const one of stages.values()) one.tick(dt);
    if ([...stages.values()].some((one) => one.busy())) asked = requestAnimationFrame(frame);
    else before = 0;
  }
  function ask() {
    if (!held && !asked) asked = requestAnimationFrame(frame);
  }

  // The hooks. .segments, .places, and a tablist get a bar (i.mark) under the chosen key. A press
  // chooses among siblings: aria-pressed (.segment), aria-current (.place, .card, .entry),
  // aria-selected (tabs, rows); tabs show their panel in move(), by arrows too. details.menu shuts
  // on an outside press, Escape, or an item, and takes data-end at the window's edge. [data-open=x]
  // shows dialog[data-name=x], [data-close] shuts it; .clear empties its input; [data-dismiss]
  // hides its .message; a range sets --value and its output; .progress reads aria-valuenow; .tip
  // gets --shift to stay in view.
  const mine = (event) => !event.target.closest("[data-own]");
  let typed = getComputedStyle(document.documentElement).getPropertyValue("--font-display");
  watching.push(new MutationObserver(() => {
    const next = getComputedStyle(document.documentElement).getPropertyValue("--font-display");
    if (next !== typed) {
      typed = next;
      face.load([...stages.values()].flatMap((one) => one.letters()));
    }
    for (const group of groups) lay(group);
    ask();
  }));
  watching.at(-1).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
  on(window, "scroll", ask, { passive: true });
  const sized = new ResizeObserver((entries) => entries.forEach(({ target }) => lay(target)));
  const chosen = new MutationObserver((changes) => changes.forEach(({ target }) => target.closest("[data-marked]") && lay(target.closest("[data-marked]"))));
  chosen.observe(root, { subtree: true, attributeFilter: ["aria-pressed", "aria-selected", "aria-current"] });
  watching.push(sized, chosen);
  on(window, "resize", ask);
  on(document, "visibilitychange", ask);
  on(calm, "change", ask);
  // A mark is laid once its group is drawn, so the start lays out nothing out of sight. Faces that
  // arrive later move the keys.
  document.fonts.ready.then(() => groups.forEach((group) => group.dataset.marked !== undefined && lay(group)));

  const only = (element, name, value = "true") => {
    for (const other of element.parentElement.children) if (other !== element && other.hasAttribute(name)) other.setAttribute(name, "false");
    element.setAttribute(name, value);
  };
  const select = (tab) => move(() => {
    for (const other of tab.parentElement.querySelectorAll('[role="tab"]')) {
      other.setAttribute("aria-selected", String(other === tab));
      other.tabIndex = other === tab ? 0 : -1;
      const panel = document.getElementById(other.getAttribute("aria-controls"));
      // Only a panel somebody turned to sets itself; the one there from the start simply stands.
      if (panel) panel.toggleAttribute("data-turned", !(panel.hidden = other !== tab));
    }
  });
  // The toggle event does not bubble, so it is heard on its way down.
  on(root, "toggle", ({ target: menu }) => {
    if (menu.matches("details.menu") && menu.open) menu.toggleAttribute("data-end", menu.getBoundingClientRect().left + menu.querySelector(".menu-list").offsetWidth > document.documentElement.clientWidth);
  }, { capture: true });
  const closeMenus = (but) => root.querySelectorAll("details.menu[open]").forEach((menu) => menu !== but && (menu.open = false));
  const shut = (menu) => {
    menu.open = false;
    menu.querySelector("summary").focus();
  };
  on(root, "click", (event) => {
    closeMenus(event.target.closest("details.menu"));
    if (event.target.closest('summary[aria-disabled="true"]')) return event.preventDefault();
    if (!mine(event)) return;
    const row = event.target.closest(".table tbody tr:not(.table-empty)");
    if (row) return only(row, "aria-selected");
    const target = event.target.closest("button, a");
    if (!target) return;
    // Shut before a dialog opens, which gives the focus back to where it was.
    if (target.matches(".menu-item")) shut(target.closest("details"));
    if (target.matches(".segment")) only(target, "aria-pressed");
    else if (target.matches(".place")) only(target, "aria-current", "page");
    else if (target.matches(".card, .entry")) only(target, "aria-current");
    else if (target.getAttribute("role") === "tab") select(target);
    else if (target.matches(".clear[data-dismiss]")) {
      const note = target.closest(".message");
      note.hidden = true;
      // Run out, it gives up its room inside move(), so that the rest slide into it.
      on(note, "transitionend", (done) => done.target === note && done.propertyName === "opacity" && move(() => note.getAnimations().forEach((one) => one.finish())));
    } else if (target.matches(".clear")) {
      const input = target.parentElement.querySelector("input");
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true })); // what filters by it hears
      input.focus();
    } else if (target.dataset.open) {
      const dialog = root.querySelector(`dialog[data-name="${target.dataset.open}"]`);
      dialog.showModal();
      dialog.querySelector(".button-main")?.focus(); // the main button keeps the thing, so it takes the focus
    } else if (target.dataset.close !== undefined) target.closest("dialog")?.close();
  });
  on(document, "click", (event) => !root.contains(event.target) && closeMenus());
  on(root, "keydown", (event) => {
    const tab = event.target.closest('[role="tab"]'), way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (tab && way && mine(event)) {
      const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')], to = tabs[(tabs.indexOf(tab) + way + tabs.length) % tabs.length];
      select(to);
      to.focus();
    }
    const menu = event.key === "Escape" && event.target.closest("details.menu[open]");
    if (menu) shut(menu);
  });
  const slid = (slider) => {
    const share = String((slider.value - slider.min) / ((slider.max || 100) - slider.min)), field = slider.closest(".slider-field");
    slider.style.setProperty("--value", share);
    field?.style.setProperty("--value", share);
    if (field) field.querySelector("output").textContent = slider.value;
  };
  on(root, "input", ({ target }) => target.type === "range" && slid(target));
  const tally = (target) => {
    const now = target.getAttribute("aria-valuenow");
    if (now === null) return;
    target.querySelector(".progress-fill").style.setProperty("--value", String(now / (target.getAttribute("aria-valuemax") || 100)));
    for (const figure of target.querySelectorAll("text, b")) figure.textContent = now;
  };
  const counted = new MutationObserver((changes) => changes.forEach(({ target }) => target.matches(".progress") && tally(target)));
  counted.observe(root, { subtree: true, attributeFilter: ["aria-valuenow"] });
  watching.push(counted);
  const keep = (event) => {
    const tip = event.target.closest(".tip");
    if (!tip) return;
    const tag = tip.querySelector(".tip-tag"), box = tip.getBoundingClientRect(), from = box.left + (box.width - tag.offsetWidth) / 2;
    tag.style.setProperty("--shift", `${Math.max(8 - from, Math.min(0, document.documentElement.clientWidth - 8 - from - tag.offsetWidth))}px`);
  };
  on(root, "pointerover", keep);
  on(root, "focusin", keep);

  // --- A mast that stays (data-stays): every sheet and further screen has its own, held to the
  // window by the browser and cut to its own by the style sheet. Only the one at the window's head
  // answers, and each is told once the page is scrolled (data-scrolled).
  // A mast taller than its room (large text) is given as much in its sheet, from the next frame:
  // resized within the one that measured it, WebKit reports a loop of resizes as an error.
  const roomed = new ResizeObserver((entries) => requestAnimationFrame(() => entries.forEach(({ target }) => target.parentElement?.style.setProperty("--mast-tall", `${target.offsetHeight}px`))));
  watching.push(roomed);
  const measured = new WeakSet(); // observed again, a mast would be measured again at every scroll
  function stays() {
    const masts = [...root.querySelectorAll(".masthead[data-stays]")];
    for (const mast of masts) {
      if (measured.has(mast)) continue;
      measured.add(mast);
      roomed.observe(mast);
    }
    if (!masts.some((mast) => mast.getClientRects().length)) return;
    const live = masts.find((mast) => {
      const box = mast.parentElement.getBoundingClientRect();
      return !mast.parentElement.inert && box.top <= 32 && box.bottom > 32;
    });
    const had = masts.find((mast) => mast.contains(document.activeElement)), to = had && document.activeElement.dataset.to;
    for (const mast of masts) {
      mast.toggleAttribute("data-scrolled", window.scrollY > 8);
      if (live) mast.inert = mast !== live;
    }
    // The keyboard stays on the same key.
    if (to !== undefined && live && had !== live) live.querySelector(`[data-to="${to}"]`)?.focus({ preventScroll: true });
  }
  on(window, "scroll", stays, { passive: true });
  on(window, "resize", stays, { passive: true });
  // A day pressed further down turns the poster and goes back up to it.
  on(root, "click", (event) => {
    const key = event.target.closest(".masthead[data-stays] [data-to]"), poster = root.querySelector("[data-poster]");
    if (!key || !poster || poster.contains(key)) return;
    poster.dataset.at = key.dataset.to;
    poster.scrollIntoView({ behavior: calm.matches ? "instant" : "smooth" });
  });

  // --- What is on the page now and later: a framework adds and removes views.
  const STAGES = `${POSTERS}, [data-word]`;
  const WANTED = `${STAGES}, [data-view], [data-through], .slider-field, .progress, ${MARKED}`;
  const known = new WeakSet();
  // A copy that move() or a mark's measure has put in the page is no part of it.
  const found = (selector) => [...root.querySelectorAll(selector)].filter((one) => !one.closest("[data-gone]"));
  /** The mount's first word rises from its line at the first start(); later ones simply stand. */
  let begun = false, due = false;
  const stand = (list) => {
    if (!begun && !held) return void (due = true);
    for (const one of list) one.set(running && !opened && !held && !calm.matches);
    opened ||= list.length > 0;
  };
  // One .cards or .list, one size: a sum (over two letters in a card, five in a row) sizes all.
  const setOf = (figure) => figure.closest(".cards, .list") || figure;
  const stale = () => {
    const figures = found(".card > b, .entry > b");
    const sums = new Set(figures.filter((one) => one.textContent.trim().length > (one.closest(".card") ? 2 : 5) && !one.closest("[hidden]")).map(setOf));
    return figures.filter((one) => one.hasAttribute("data-sum") !== sums.has(setOf(one)));
  };
  const size = () => stale().forEach((one) => one.toggleAttribute("data-sum"));
  function adopt() {
    for (const [element, one] of stages) {
      if (root.contains(element) && one.whole()) continue;
      one.dispose();
      stages.delete(element);
    }
    const fresh = [];
    for (const element of found(STAGES)) {
      // A word on a poster is the poster's; a poster waits until it has a view with a word.
      if (stages.has(element) || (element.matches(POSTERS) ? !element.querySelector("[data-view] [data-word]") : element.closest(POSTERS))) continue;
      const one = stage(element);
      stages.set(element, one);
      fresh.push(one);
    }
    for (const group of groups) {
      if (root.contains(group)) continue;
      sized.unobserve(group);
      groups.delete(group);
    }
    for (const group of found(MARKED)) {
      if (groups.has(group)) lay(group);
      else {
        groups.add(group);
        sized.observe(group);
      }
    }
    screens = found("[data-through]");
    // A field and a number are read once, as they come: from then on their events tell.
    for (const [selector, read] of [[".slider-field input", slid], [".progress", tally]]) {
      for (const one of found(selector)) {
        if (known.has(one)) continue;
        known.add(one);
        read(one);
      }
    }
    stays();
    // The face is measured once for every word there is.
    if (fresh.length) face.load([...new Set(fresh.flatMap((one) => one.letters()))]).then(() => signal.aborted || stand(fresh));
  }
  const added = new MutationObserver((changes) => {
    const tells = (node, at) => node.nodeType === 1 && !node.matches("[data-gone], .mark, .letters") && (node.matches(WANTED) || node.querySelector(WANTED) || at.closest(MARKED));
    if (changes.some((change) => [...change.addedNodes, ...change.removedNodes].some((node) => tells(node, change.target)))) adopt();
    if (stale().length) move(size); // a figure came, left, or changed: the sizes slide
  });
  adopt();
  added.observe(root, { childList: true, subtree: true, characterData: true, attributeFilter: ["hidden"] });
  watching.push(added);
  (move.settle = size)(); // inside move(), set before it measures

  return {
    start() {
      held = false;
      running = true;
      before = 0;
      const first = !begun;
      begun = true;
      if (first && due) stand([...stages.values()]);
      ask();
    },
    stop() {
      running = false;
      ask();
    },
    seek(seconds) {
      held = true;
      cancelAnimationFrame(asked);
      asked = 0;
      const dt = Math.max(0, seconds - moment);
      moment = wave = seconds;
      face.finish();
      climb();
      // Held, the settled state shows and no opening.
      for (const one of stages.values()) {
        one.set(false);
        one.tick(dt);
      }
      for (const group of groups) lay(group);
    },
    dispose() {
      listening.abort();
      cancelAnimationFrame(asked);
      face.drop();
      for (const watched of watching) watched.disconnect();
      for (const one of stages.values()) one.dispose();
      stages.clear();
      document.documentElement.removeAttribute("data-lean");
    },
  };
}
