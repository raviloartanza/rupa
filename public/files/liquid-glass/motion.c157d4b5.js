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

// What moves and what answers. mount(root) wires a whole page: every control under root, and the drop,
// one body of glass that parts into its controls and runs together again, and that can be pulled and
// thrown. Each piece is exported too, for a project that keeps its own state: press, mark, choose,
// toggle, raise, lower, sort, dismiss, fill, judge, wire(root) for all the controls at once, and
// parting(element) for a drop. What mount and parting give back has open(yes): true parts the drop,
// false lets it run together.
//
// What a press does. A .button lights up from where it is touched (--touch-x and --touch-y). A
// .segment, a [role="tab"], a .place of a bar, or anything marked data-choose becomes the chosen one
// of its row (aria-pressed, aria-selected with its panel, or aria-current). Where the row is marked
// data-marks and holds a .mark, the mark is a drop that flows to the chosen item, its leading side
// first (data-way); it follows the row's own attributes, whoever writes them. A summary of a .menu
// lets its list flow out, and whatever closes leaves the way it came (data-closing); [data-open="x"]
// raises dialog[data-name="x"], [data-close] and a press beside it lower it. A .sort flips its
// column's aria-sort and orders the rows, [data-dismiss] sends its .message away, [data-clear]
// empties the field beside it, and a summary of an .accordion opens its fold. A range fills to its
// value (--value), its thumb is drawn out while it moves (--stretch), and an <output> in the same
// .dial says the value, with data-unit after it. An .input is called wrong (aria-invalid) once it is
// left wrong. A .tip's words and a menu's list are held inside the window (--shift). A bar marked
// data-stays is told when the page's top is left (data-scrolled), and a row of .place links into the
// page marks the part in view: the last whose top has passed the middle of the window, or the very
// last once all of it stands in the window.
//
// The drop: what mount or parting gives back parts it with open(true) and lets it run together with
// open(false); a press or Enter parts it, Escape or a press beside it lets it run together, as does
// a long rest; it can be pulled and thrown by pointer or finger, and pushed by the arrow keys. A
// finger that scrolls the page is left to scroll.
//
// The drop's markup. [data-drop] holds the body and the parts that come out of it. The style sheet
// draws two layouts of it, data-state="closed" and data-state="open", and the script only goes
// between them: every size is the style sheet's. data-morph="box" is a part whose place and size
// travel, "place" one whose height stays its own, "type" a line of words whose size travels, and
// whose start does where one layout centres it. [data-later] stands only in the open drop,
// [data-rest] only in the closed one, [data-drop-open] is the button the whole closed drop is,
// [data-first] the control the keyboard goes to once it is open, and [data-tail] a pane with nothing
// in it: the finger, to the glass. data-open="0..1", written from outside, holds the drop at that
// point of its way. After every frame in which it is laid the drop says so (the event "drop:laid",
// with how far it is open, how far it has gathered, and where each part stands in both layouts): a
// page with a path of its own for a part listens, and places it again.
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

export const clamp = (value, least = 0, most = 1) => Math.min(most, Math.max(least, value));
export const mix = (from, to, share) => from + (to - from) * share;
export const soft = (share) => share * share * (3 - 2 * share);

/** The opening: how far it is, a step on. It waits for light to rise in the liquid, not for ever. */
export function gathering({ gathered, waited, lit, passed }) {
  if (gathered >= 1) return 1;
  if (!gathered && !lit && waited < WAIT) return 0;
  return Math.min(1, gathered + passed / GATHER);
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

const CHOSEN = '[aria-pressed="true"], [aria-selected="true"], [aria-current]:not([aria-current="false"]), :has(input:checked)';
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Light rises in a control from where it is touched. */
export function press(control, { clientX, clientY }) {
  const box = control.getBoundingClientRect();
  control.style.setProperty("--touch-x", `${clientX - box.left}px`);
  control.style.setProperty("--touch-y", `${clientY - box.top}px`);
}

/** Lays the drop of choice (.mark) of a row under its chosen item: how far it stands from each edge
    (--at-left and so on), and which way it went (data-way), so that the side that leads is quick. */
export function mark(rail) {
  const item = [...rail.children].find((one) => !one.matches(".mark") && one.matches(CHOSEN));
  if (!item?.offsetWidth) return rail.removeAttribute("data-marked");
  const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = item;
  const across = left - parseFloat(rail.style.getPropertyValue("--at-left")), down = top - parseFloat(rail.style.getPropertyValue("--at-top"));
  if (across || down) rail.dataset.way = Math.abs(across) >= Math.abs(down) ? (across > 0 ? "right" : "left") : down > 0 ? "down" : "up";
  const at = { left, top, right: rail.clientWidth - left - width, bottom: rail.clientHeight - top - height };
  for (const [side, value] of Object.entries(at)) rail.style.setProperty(`--at-${side}`, `${value}px`);
  rail.setAttribute("data-marked", "");
}

/** Makes an item the chosen one of its row: a segment is pressed, a tab selected with its panel
    shown, a place or anything else current. */
export function choose(item) {
  const tab = item.getAttribute("role") === "tab";
  const name = tab ? "aria-selected" : item.hasAttribute("aria-pressed") ? "aria-pressed" : "aria-current";
  const row = item.closest('[data-marks], [role="tablist"], [role="group"], nav, ul, tbody') ?? item.parentElement;
  for (const other of row.querySelectorAll(tab ? '[role="tab"]' : name === "aria-pressed" ? "[aria-pressed]" : ".place, [data-choose]")) {
    if (name !== "aria-current") other.setAttribute(name, String(other === item));
    else if (other === item) other.setAttribute(name, other.matches(".place") ? "page" : "true");
    else other.removeAttribute(name);
    if (!tab) continue;
    other.tabIndex = other === item ? 0 : -1;
    const panel = document.getElementById(other.getAttribute("aria-controls"));
    if (panel) panel.hidden = panel.inert = other !== item;
  }
}

/** What closes leaves the way it came: the styles draw the way out while data-closing stands, and
    close() is called once it is drawn. */
export function leave(element, close) {
  if (element.hasAttribute("data-closing")) return;
  element.setAttribute("data-closing", "");
  const drawn = element.getAnimations({ subtree: true }).filter((one) => one.effect?.getTiming().iterations !== Infinity);
  Promise.all(drawn.map((one) => one.finished))
    .catch(() => {})
    .then(() => {
      // Opened again on the way out, it stays.
      if (!element.hasAttribute("data-closing")) return;
      element.removeAttribute("data-closing");
      close();
    });
}

/** Keeps what hangs from a control, a tooltip's words or a menu's list, inside the window. */
export function keep(box, edge = 8) {
  box.style.setProperty("--shift", "0px");
  const { left, right } = box.getBoundingClientRect(), wide = document.documentElement.clientWidth;
  box.style.setProperty("--shift", `${left < edge ? edge - left : right > wide - edge ? wide - edge - right : 0}px`);
}

/** Opens a menu (a details) or shuts it. */
export function toggle(menu, open = !menu.open || menu.hasAttribute("data-closing")) {
  if (open) {
    menu.removeAttribute("data-closing");
    menu.open = true;
    const list = menu.querySelector(".menu-list");
    if (list) keep(list);
  } else if (menu.open) leave(menu, () => (menu.open = false));
}

/** Raises a dialog over the page, and lowers it the way it came. */
export function raise(dialog) {
  dialog.removeAttribute("data-closing");
  dialog.style.transition = "";
  if (!dialog.open) dialog.showModal();
  // Never on the button that destroys.
  if (!dialog.querySelector("input, select, textarea, [autofocus]")) dialog.querySelector('.button:not([data-status="danger"])')?.focus();
}
// Already drawn out.
export const lower = (dialog) => leave(dialog, () => ((dialog.style.transition = "none"), dialog.close()));

/** Sorts a table by the column of its button, the other way at each press. */
export function sort(button) {
  const head = button.closest("th"), body = head.closest("table").tBodies[0], at = head.cellIndex;
  const way = head.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
  for (const other of head.parentElement.cells) other.removeAttribute("aria-sort");
  head.setAttribute("aria-sort", way);
  const rows = [...body.rows].sort((one, two) => one.cells[at].textContent.localeCompare(two.cells[at].textContent, undefined, { numeric: true }));
  move(() => body.append(...(way === "ascending" ? rows : rows.reverse())));
}

/** Sends a message away. */
export function dismiss(message) {
  message.inert = true;
  leave(message, () => {
    move(() => (message.hidden = true));
    message.inert = false;
  });
}

/** The value of a range, to the styles (--value, its share of the run) and to the <output> of its
    .dial. Returns the share. */
export function fill(range) {
  const share = (range.value - (range.min || 0)) / ((range.max || 100) - (range.min || 0));
  range.style.setProperty("--value", String(share));
  const said = range.closest(".dial")?.querySelector("output");
  if (said) said.textContent = range.value + (said.dataset.unit ?? "");
  return share;
}

/** Calls a field wrong, or takes it back. */
export function judge(field, leaving) {
  if (judged({ marked: field.getAttribute("aria-invalid") === "true", valid: field.checkValidity(), leaving })) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
}

/** The controls' answers to a hand and to the keyboard, under root. Returns what undoes them. */
export function wire(root) {
  const listening = new AbortController(), { signal } = listening;
  const on = (type, hear, options) => root.addEventListener(type, hear, { signal, ...options });
  const at = (event, selector) => (event.target instanceof Element ? event.target.closest(selector) : null);

  const light = (event) => {
    const control = at(event, ".button");
    if (control) press(control, event);
  };
  for (const type of ["pointermove", "pointerdown"]) on(type, light, { passive: true });

  // The drop of choice follows its row, whoever changes it, and a row that changes its size.
  const rails = [...root.querySelectorAll("[data-marks]")];
  const sized = new ResizeObserver((entries) => entries.forEach(({ target }) => mark(target)));
  const chosen = new MutationObserver((changes) => new Set(changes.map(({ target }) => target.closest("[data-marks]"))).forEach(mark));
  for (const rail of rails) {
    sized.observe(rail);
    chosen.observe(rail, { subtree: true, attributeFilter: ["aria-pressed", "aria-selected", "aria-current"] });
  }

  // Where the page is, observed rather than read from the scroll. A rail of links into the page is
  // the page's to say, not the press's.
  const spied = new Set(), watching = [];
  for (const rail of rails) {
    const places = [...rail.querySelectorAll('a.place[href^="#"]')], parts = places.map((place) => document.getElementById(place.hash.slice(1)));
    if (places.length < 2 || parts.includes(null)) continue;
    const passed = new Set();
    let ended = false;
    const say = () => {
      const part = ended ? parts.length - 1 : parts.findLastIndex((one) => passed.has(one));
      if (part >= 0) choose(places[part]);
    };
    const spy = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) passed[isIntersecting ? "add" : "delete"](target);
      say();
    }, { rootMargin: "100000px 0px -50% 0px" });
    parts.forEach((part) => spy.observe(part));
    // On a tall window the last part may never reach the middle.
    const end = new IntersectionObserver(([{ intersectionRatio }]) => {
      ended = intersectionRatio > 0.98;
      say();
    }, { threshold: 0.99 });
    end.observe(parts.at(-1));
    spied.add(rail);
    watching.push(spy, end);
  }
  const bars = [...root.querySelectorAll("[data-stays]")];
  if (bars.length) {
    const top = document.body.appendChild(document.createElement("i"));
    top.setAttribute("aria-hidden", "true");
    top.style.cssText = "position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none";
    const left = new IntersectionObserver(([{ isIntersecting }]) => bars.forEach((bar) => bar.toggleAttribute("data-scrolled", !isIntersecting)));
    left.observe(top);
    watching.push(left, { disconnect: () => top.remove() });

    // Large text sets a bar's panes in more rows than the page leaves room for, so it is told how
    // tall they are (--bar-tall): a frame later, since a resize within the one that measured it is an
    // error in WebKit, and by a bar that is shown, as it stands at the page's top.
    const roomed = new ResizeObserver((entries) => requestAnimationFrame(() => entries.forEach(({ target }) => {
      if (!target.offsetHeight || target.hasAttribute("data-scrolled")) return;
      document.documentElement.style.setProperty("--bar-tall", `${target.offsetHeight - parseFloat(getComputedStyle(target).paddingTop)}px`);
    })));
    bars.forEach((bar) => roomed.observe(bar));
    watching.push(roomed);

    // Once the top is left, what is written on the page melts before it reaches the bar: each
    // part near the window's head is told how far down it the bar's lower edge stands (--under).
    const parts = [...root.querySelectorAll("[data-story] > section")];
    const melt = () => {
      const edge = bars[0].getBoundingClientRect().bottom;
      for (const part of parts) {
        const box = part.getBoundingClientRect(), near = window.scrollY > 8 && box.top < edge * 2 && box.bottom > 0;
        part.toggleAttribute("data-melting", near);
        if (near) part.style.setProperty("--under", `${edge - box.top}px`);
      }
    };
    addEventListener("scroll", melt, { passive: true, signal });
    addEventListener("resize", melt, { passive: true, signal });
    melt();
  }

  const menus = (but) => root.querySelectorAll(".menu[open]").forEach((menu) => menu !== but && toggle(menu, false));
  on("click", (event) => {
    const summary = at(event, "summary");
    if (summary) {
      // The script opens and shuts, so that both are drawn.
      event.preventDefault();
      if (summary.getAttribute("aria-disabled") === "true") return;
      const fold = summary.parentElement;
      if (fold.matches(".menu")) toggle(fold);
      else move(() => (fold.open = !fold.open));
      return;
    }
    // A press on the dimmed page beside a dialog lowers it.
    if (event.target.matches?.("dialog:modal")) {
      const box = event.target.getBoundingClientRect();
      const within = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (!within) return lower(event.target);
    }
    const control = at(event, "button, a, [data-choose]");
    if (!control || control.disabled || control.getAttribute("aria-disabled") === "true") return;
    const { dataset } = control;
    // Its menu shuts before an entry's own work, and the keyboard goes back to the summary.
    if (control.matches(".menu-item")) {
      const menu = control.closest(".menu");
      menu.querySelector("summary").focus({ preventScroll: true });
      toggle(menu, false);
    }
    if (control.matches('.segment, [role="tab"], .place, [data-choose]') && !spied.has(control.closest("[data-marks]"))) choose(control);
    else if (control.matches(".sort")) sort(control);
    if (dataset.open) raise(root.querySelector(`dialog[data-name="${dataset.open}"]`));
    else if (dataset.close !== undefined) lower(control.closest("dialog"));
    else if (dataset.dismiss !== undefined) dismiss(control.closest(".message"));
    else if (dataset.clear !== undefined) {
      const field = control.parentElement.querySelector("input");
      field.value = "";
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.focus();
    }
  });
  document.addEventListener("click", (event) => menus(event.target.closest?.(".menu")), { signal });
  // Escape lowers a dialog by its own event.
  on("cancel", (event) => (event.preventDefault(), lower(event.target)), { capture: true });

  const ROWS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  on("keydown", (event) => {
    const tab = at(event, '[role="tab"]'), item = at(event, ".menu summary, .menu-item"), step = ROWS[event.key];
    if (tab && step) {
      const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]:not(:disabled)')], next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
      choose(next);
      next.focus();
      event.preventDefault();
    } else if (item && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      const menu = item.closest(".menu");
      toggle(menu, true);
      const entries = [...menu.querySelectorAll(".menu-item:not(:disabled)")];
      entries[(entries.indexOf(item) + step + (entries.indexOf(item) < 0 && step < 0 ? 1 : 0) + entries.length) % entries.length]?.focus();
      event.preventDefault();
    } else if (event.key === "Escape") {
      const menu = at(event, ".menu[open]"), tip = at(event, ".tip");
      tip?.setAttribute("data-dismissed", "");
      if (!menu) return;
      menu.querySelector("summary").focus();
      toggle(menu, false);
      event.preventDefault();
    }
  });
  for (const tip of root.querySelectorAll(".tip")) {
    const words = tip.querySelector('[role="tooltip"]');
    for (const type of ["pointerenter", "focusin"]) tip.addEventListener(type, () => keep(words), { signal });
    for (const type of ["pointerleave", "focusout"]) tip.addEventListener(type, () => tip.removeAttribute("data-dismissed"), { signal });
  }

  for (const range of root.querySelectorAll('input[type="range"]')) if (!range.style.getPropertyValue("--value")) fill(range);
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
  on("input", ({ target }) => {
    if (target.matches?.(".input")) judge(target, false);
    if (!target.matches?.('input[type="range"]')) return;
    const held = parseFloat(target.style.getPropertyValue("--value")), value = fill(target);
    if (calm()) return;
    drawn.set(target, gel(drawn.get(target) ?? 0, value - (Number.isFinite(held) ? held : value), 0));
    frame ||= requestAnimationFrame(settle);
  });
  on("change", ({ target }) => {
    const rail = target.closest?.("[data-marks]");
    if (rail) mark(rail);
  });
  on("focusout", ({ target }) => target.matches?.(".input") && judge(target, true));

  return () => {
    listening.abort();
    sized.disconnect();
    chosen.disconnect();
    watching.forEach((one) => one.disconnect());
    cancelAnimationFrame(frame);
  };
}

/** One moment of a spring that comes to `goal` and never passes it: [where, how fast]. */
function spring(at, speed, goal, rate, passed) {
  const off = at - goal, push = (speed + rate * off) * passed, fade = Math.exp(-rate * passed);
  return [goal + (off + push) * fade, (speed - rate * push) * fade];
}

/** A drop of glass that parts and runs together: the element marked data-drop. Returns
    { open(yes), start, stop, seek, dispose }. */
export function parting(drop) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const listening = new AbortController(), { signal } = listening;

  const body = drop.querySelector('[data-morph="box"]:not([data-later])');
  const sides = [...drop.querySelectorAll('[data-morph="box"][data-later]')];
  const parts = [...drop.querySelectorAll("[data-morph]")];
  const tail = drop.querySelector("[data-tail]");
  const opener = drop.querySelector("[data-drop-open]");
  const travellers = [body, ...sides];

  let running = false, frame = 0, last, plan;
  let to = 0, aim = 0, p = 0, speed = 0; // where the drop is going, and how far it is on the way
  let x = 0, y = 0, vx = 0, vy = 0, homing = false; // where it has been put
  let grip, finger, walls, dragged = false;
  const sea = document.querySelector("[data-scene]");
  let gathered = still.matches || !sea ? 1 : 0, waited = 0, idle = 0, over = false, driven = 0;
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
        place(part, Object.fromEntries(TRAVELS[part.dataset.morph].map((name) => [name, mix(from[name], towards[name], share)])));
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

    // The opening: the glass swells from a bead round the words.
    if (gathered < 1) body.dataset.grow = mix(0.42, 1, soft(gathered)).toFixed(3);
    else delete body.dataset.grow;

    // Before the light there is no glass; at rest the closed drop is one pane.
    const out = p > 0.02;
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

    if (tail && finger) {
      Object.assign(tail.style, { left: `${finger.x - finger.r}px`, top: `${finger.y - finger.r}px`, width: `${finger.r * 2}px`, height: `${finger.r * 2}px` });
      tail.style.removeProperty("--glass");
    } else tail?.style.setProperty("--glass", "0");

    drop.dispatchEvent(new CustomEvent("drop:laid", { bubbles: true, detail: { p, gathered, moving, of, place } }));
  };

  /** Where a part stands in both layouts. */
  const of = (part) => {
    if (!plan) measure();
    return { closed: plan.closed.get(part), open: plan.open.get(part) };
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

    if (grip?.pulling) {
      // The body comes after the finger, further behind the nearer it started.
      const share = Math.hypot(grip.dx, grip.dy) / (Math.hypot(grip.dx, grip.dy) + 220);
      [x, vx] = spring(x, vx, walled(grip.x + grip.dx * share, grip.walls.left, grip.walls.right), FOLLOW, passed);
      [y, vy] = spring(y, vy, walled(grip.y + grip.dy * share, grip.walls.top, grip.walls.bottom), FOLLOW, passed);
      // The side toward the finger is drawn out after it, the further the more the body lags behind.
      const lagX = grip.dx - (x - grip.x), lagY = grip.dy - (y - grip.y), lag = Math.hypot(lagX, lagY);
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

    const lifted = filling() && p === 0 && (grip?.pulling || Boolean(walls?.lifted));
    [lift, rise] = spring(lift, rise, lifted ? 1 : 0, 9, passed);
    if (!lifted && lift < 0.002 && Math.abs(rise) < 0.02) [lift, rise] = [0, 0];

    // Left alone, an open drop flows together again, and a thrown one comes home.
    const waits = running && !grip && !over && (to === 1 ? p === 1 : Boolean(x || y)) && !drop.querySelector(":focus-visible, :active");
    idle = waits ? idle + passed : 0;
    if (idle > hold()) {
      if (to === 1) set(false);
      else homing = true;
      idle = 0;
    }
  };

  const busy = () => p !== to || (running && (gathered < 1 || to === 1 || x !== 0 || y !== 0)) || grip?.pulling || finger || homing || walls || vx !== 0 || vy !== 0 || lift !== 0;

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
    if (still.matches) {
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
      grip = { id: event.pointerId, fromX: event.clientX, fromY: event.clientY, x, y, dx: 0, dy: 0, trail: [] };
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "mouse") over = drop.contains(event.target);
      if (grip?.id !== event.pointerId) return;
      const dx = event.clientX - grip.fromX, dy = event.clientY - grip.fromY;
      if (!grip.pulling && Math.hypot(dx, dy) < PULL) return;
      if (!grip.pulling) {
        opener.setPointerCapture?.(event.pointerId);
        drop.setAttribute("data-pulling", "");
        grip.walls = wall(true);
        [grip.pulling, homing, walls, gathered] = [true, false, undefined, 1];
      }
      Object.assign(grip, { dx, dy });
      grip.trail.push([event.timeStamp, dx, dy]);
      if (grip.trail.length > 8) grip.trail.shift();
      wake();
    },
    { passive: true, signal },
  );
  const release = (event) => {
    if (grip?.id !== event.pointerId) return;
    if (grip.pulling) {
      dragged = true;
      drop.removeAttribute("data-pulling");
      const since = grip.trail.find(([at]) => event.timeStamp - at < 100);
      // A scroll that takes the finger over throws nothing.
      if (since && event.type === "pointerup" && !still.matches) {
        const seconds = Math.max(0.016, (event.timeStamp - since[0]) / 1000);
        vx = clamp((grip.dx - since[1]) / seconds, -FASTEST, FASTEST);
        vy = clamp((grip.dy - since[2]) / seconds, -FASTEST, FASTEST);
      }
      walls = { ...wall(true), lifted: filling() };
      wake();
    }
    grip = undefined;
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
      else if (way && !still.matches) {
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
    open: (yes) => set(yes),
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
      listening.abort();
      outside.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}

export function mount(root) {
  const unwire = wire(root);
  const element = root.querySelector("[data-drop]");
  const drop = element && parting(element);
  return {
    open: (yes) => drop?.open(yes),
    start: () => drop?.start(),
    stop: () => drop?.stop(),
    seek: () => drop?.seek(),
    dispose() {
      unwire();
      drop?.dispose();
    },
  };
}
