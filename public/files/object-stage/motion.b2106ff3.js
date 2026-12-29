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

// State is in data- attributes, which the scene reads.

const CHOSEN = '[aria-pressed="true"], [aria-selected="true"], [aria-current="page"]';

const time = (element) => parseFloat(getComputedStyle(element).transitionDuration) * 1000;
const play = (element, frames, timed = element) =>
	element.animate(frames, { duration: time(timed), easing: getComputedStyle(timed).transitionTimingFunction.split(/,\s*(?=[a-z])/)[0] });

export function mount(root) {
	const calm = window.matchMedia("(prefers-reduced-motion: reduce)"), listening = new AbortController(), signal = listening.signal;
	const find = (selector) => root.querySelector(selector), all = (selector) => root.querySelectorAll(selector);
	const stage = find("[data-scene]"), over = new WeakMap();
	let lit, nearest, frame = 0;

	const lay = (group) => {
		const chosen = group.querySelector(CHOSEN), mark = group.lastElementChild, placed = mark.offsetWidth && !mark.dataset.off;
		mark.toggleAttribute("data-off", !chosen);
		if (!chosen) return;
		Object.assign(mark.style, { translate: `${chosen.offsetLeft}px ${chosen.offsetTop}px`, width: `${chosen.offsetWidth}px`, height: `${chosen.offsetHeight}px` });
		// No travel from nowhere.
		if (!placed) mark.getAnimations().forEach((flight) => flight.transitionProperty !== "opacity" && flight.finish());
	};

	const fold = (element, back) => {
		const open = { height: `${element.offsetHeight}px`, opacity: 1, overflow: "clip" };
		const shut = { height: "0px", opacity: 0, overflow: "clip", paddingBlock: 0, borderBlockWidth: 0, marginBottom: `-${getComputedStyle(element.parentElement).rowGap}` };
		return play(element, back ? [shut, open] : [open, shut]);
	};

	// Keeps a swinging tag, or a menu, inside.
	const keep = (box, from, edge = 8) => box.style.setProperty("--shift", `${Math.max(edge - from, Math.min(0, document.documentElement.clientWidth - edge - from - box.offsetWidth))}px`);

	// A closing dialog leaves as a copy.
	const leave = (dialog, { opacity = 1, translate = "none" } = {}) => {
		over.delete(dialog);
		const copy = dialog.cloneNode(true);
		delete copy.dataset.name;
		Object.assign(copy, { open: true, inert: true }).dataset.leaving = "";
		copy.style.transition = "none";
		document.body.append(copy);
		play(copy, { opacity: [opacity, 0], translate: [translate, "0 var(--space-lg)"] }, dialog).finished.then(() => copy.remove());
	};

	// The lamp is one for the document: every dial and reading in it turns with it, those of
	// another page of the application mounted beside this one too.
	const everywhere = (selector) => document.querySelectorAll(selector);
	const held = () => document.documentElement.style.getPropertyValue("--level");

	// Marked: the preset headed for, else the nearest.
	const light = (value, heading) => {
		const level = Math.min(100, Math.max(0, Number(value) || 0)), page = document.documentElement;
		lit = level;
		for (const scene of everywhere("[data-scene]")) scene.dataset.level = String(level);
		for (const dimmer of everywhere("[data-dimmer]")) dimmer.value = String(level);
		for (const shown of everywhere("[data-shown]")) shown.textContent = `${level}%`;
		page.style.setProperty("--level", String(level / 100));
		page.toggleAttribute("data-ember", level < 8);
		const presets = [...everywhere("[data-level-set]")], away = (preset) => Math.abs(preset - level);
		for (const { dataset } of presets) if (nearest === undefined || away(dataset.levelSet) < away(nearest) - 4) nearest = Number(dataset.levelSet);
		nearest = heading ?? nearest;
		for (const preset of presets) preset.setAttribute("aria-pressed", String(Number(preset.dataset.levelSet) === nearest));
	};
	// Only the end of a run is read out.
	const run = (preset) => {
		const from = held() ? Math.round(held() * 100) : lit, to = Number(preset.dataset.levelSet), long = time(preset.parentElement);
		let began;
		const step = (now) => {
			const way = long ? Math.min(1, (now - (began ??= now)) / long) : 1;
			for (const shown of everywhere("[data-shown]")) shown.ariaLive = way < 1 ? "off" : "polite";
			light(Math.round(from + (to - from) * way * way * (3 - 2 * way)), to);
			if (way < 1) frame = requestAnimationFrame(step);
		};
		cancelAnimationFrame(frame);
		light(from, to);
		frame = requestAnimationFrame(step);
	};

	// Not every engine animates to `auto`: an accordion's folds go by hand, called with the pressed summary.
	const unfold = (summary) => {
		if (calm.matches) return;
		const folds = [...summary.closest(".accordion").children], was = folds.map((fold) => fold.offsetHeight);
		requestAnimationFrame(() => folds.forEach((fold, i) => {
			for (const flight of fold.getAnimations()) flight.cancel();
			const height = fold.offsetHeight;
			// One clock: a late frame sets two apart.
			fold.toggleAttribute("data-shutting", height < was[i]);
			if (height !== was[i]) play(fold, { height: [`${was[i]}px`, `${height}px`], overflow: ["clip", "clip"] }).onfinish = () => fold.removeAttribute("data-shutting");
		}));
	};

	// What a press, a key, and a slide do, with listeners on `signal`; a press acts by the
	// button or link it landed on. summary[aria-disabled] stays shut; unfold(a pressed accordion summary).
	// A tab: aria-selected and tabindex 0 (arrow keys too), its panel alone neither hidden nor inert.
	// [data-level-set]: run(it). [data-turn-by]: add to the stage's data-turn. [data-clear]: empty its
	// field and focus it. .segment: aria-pressed alone among its siblings; .place: aria-current="page".
	// [data-open=name]: showModal() on dialog[data-name=name], focusing its .button-main unless it has a
	// field or [autofocus] (never the button that destroys). [data-close]: close its dialog.
	// [data-dismiss]: its .message goes inert; after fold(it).finished, hidden. A press outside shuts a
	// menu, one opening shuts the others; Escape, or a .menu-item before its own work, shuts it and
	// focuses its summary.
	// .sort: flip its th's aria-sort and order the rows inside move(), the tbody with data-sorting until
	// the slides end. keep(a menu's list or a .tip's .tip-tag, its left edge) holds an opened or pointed
	// one in the window; Escape sets data-dismissed on a .tip until pointer and focus leave.
	// input[type=range]: [data-dimmer] gives light(value), ending a run; others --value, their share of
	// min to max, now and on input.
	let sorts = 0;
	const select = (tab) => {
		for (const other of tab.parentElement.querySelectorAll('[role="tab"]')) {
			const panel = document.getElementById(other.getAttribute("aria-controls"));
			other.setAttribute("aria-selected", String(other === tab));
			other.tabIndex = other === tab ? 0 : -1;
			panel.hidden = panel.inert = other !== tab;
		}
	};

	const closeMenus = (but) => {
		for (const menu of all("details.menu[open]")) if (menu !== but) menu.open = false;
	};
	const shut = (menu) => {
		menu.open = false;
		menu.querySelector("summary").focus();
	};

	const sort = (button) => {
		const head = button.closest("th"), body = head.closest("table").tBodies[0], at = head.cellIndex;
		const way = head.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
		for (const other of head.parentElement.cells) other.removeAttribute("aria-sort");
		head.setAttribute("aria-sort", way);
		const order = [...body.rows].sort((one, two) => one.cells[at].textContent.localeCompare(two.cells[at].textContent, undefined, { numeric: true }));
		move(() => body.append(...(way === "ascending" ? order : order.reverse())));
		body.dataset.sorting = ""; // After the reading: then the ground fades in.
		const flights = body.getAnimations({ subtree: true }).filter((one) => one.id === "move"), mine = ++sorts;
		Promise.all(flights.map((one) => one.finished)).then(() => mine === sorts && body.removeAttribute("data-sorting"), () => {});
	};

	const click = (event) => {
		closeMenus(event.target.closest("details.menu"));
		if (event.target.closest('summary[aria-disabled="true"]')) return event.preventDefault();
		const summary = event.target.closest(".accordion summary");
		if (summary) unfold(summary);
		const target = event.target.closest("button, a, [role='tab']");
		if (!target) return;
		const data = target.dataset;
		// Shut before a dialog opens, which gives the focus back to where it was.
		if (target.matches(".menu-item")) shut(target.closest("details"));
		if (target.getAttribute("role") === "tab") select(target);
		else if (data.levelSet) run(target);
		else if (data.turnBy && stage) stage.dataset.turn = String(Number(stage.dataset.turn) + Number(data.turnBy));
		else if (data.open) {
			const dialog = root.querySelector(`dialog[data-name="${data.open}"]`);
			dialog.close();
			dialog.showModal();
			// Never the button that destroys.
			if (!dialog.querySelector("input, select, textarea, [autofocus]")) dialog.querySelector(".button-main")?.focus();
		} else if (data.close !== undefined) target.closest("dialog").close();
		else if (data.dismiss !== undefined) {
			const gone = target.closest(".message, [data-part]");
			gone.inert = true;
			fold(gone).finished.then(() => Object.assign(gone, { hidden: true, inert: false }));
		} else if (data.clear !== undefined) Object.assign(target.parentElement.querySelector("input"), { value: "" }).focus();
		else if (target.classList.contains("segment")) {
			for (const other of target.parentElement.querySelectorAll(".segment")) other.setAttribute("aria-pressed", String(other === target));
		} else if (target.classList.contains("place")) {
			target.parentElement.querySelector("[aria-current]")?.removeAttribute("aria-current");
			target.setAttribute("aria-current", "page");
		} else if (target.classList.contains("sort")) sort(target);
	};
	root.addEventListener("click", click, { signal });
	document.addEventListener("click", (event) => !root.contains(event.target) && closeMenus(), { signal });
	root.addEventListener("keydown", (event) => {
		const tab = event.target.closest('[role="tab"]'), way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
		if (tab && way) {
			const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')], next = tabs[(tabs.indexOf(tab) + way + tabs.length) % tabs.length];
			select(next);
			next.focus();
		}
		if (event.key !== "Escape") return;
		const menu = event.target.closest("details.menu[open]"), tip = event.target.closest(".tip");
		if (menu) shut(menu);
		tip?.setAttribute("data-dismissed", "");
	}, { signal });
	for (const tip of all(".tip")) {
		const tag = tip.querySelector(".tip-tag");
		const show = () => { const { left, width } = tip.getBoundingClientRect(); keep(tag, left + (width - tag.offsetWidth) / 2, 8 + tag.offsetHeight / 4); };
		for (const type of ["pointerenter", "focusin"]) tip.addEventListener(type, show, { signal });
		for (const type of ["pointerleave", "focusout"]) tip.addEventListener(type, () => tip.removeAttribute("data-dismissed"), { signal });
	}
	for (const menu of all("details.menu")) menu.addEventListener("toggle", () => menu.open && keep(menu.querySelector(".menu-list"), menu.getBoundingClientRect().left), { signal });
	// --value: how far another slider is turned.
	const turned = (slider) => slider.style.setProperty("--value", String((slider.value - slider.min) / ((slider.max || 100) - slider.min)));
	root.addEventListener("input", ({ target }) => {
		if (target.matches("[data-dimmer]")) {
			cancelAnimationFrame(frame);
			light(target.value);
		} else if (target.type === "range") turned(target);
	}, { signal });
	for (const slider of all('input[type="range"]:not([data-dimmer])')) turned(slider);

	// Where a press found a dialog, it leaves from.
	const note = () => all("dialog:modal").forEach((open) => { const { opacity, translate } = getComputedStyle(open); over.set(open, { opacity, translate }); });
	for (const press of ["click", "keydown"]) addEventListener(press, note, { capture: true, signal });
	const marked = [...all('.segments, .swatches, .places, .bar nav, [role="tablist"]')].filter((group) => !group.closest("[inert]"));
	const sized = new ResizeObserver((entries) => entries.forEach(({ target }) => lay(target.closest("[data-marked]"))));
	for (const group of marked) {
		group.dataset.marked = "";
		group.append(Object.assign(document.createElement("i"), { className: "mark", ariaHidden: "true" }));
		lay(group);
		for (const each of [group, ...group.children]) sized.observe(each);
	}
	const changed = new MutationObserver((changes) => {
		for (const { target, attributeName, oldValue } of changes) {
			if (attributeName === "hidden") {
				if (oldValue !== null && !target.hidden && target.matches(".message")) fold(target, true);
			} else if (attributeName === "open") {
				if (target.matches("dialog:modal")) over.set(target);
				else if (!target.open && over.has(target)) leave(target, over.get(target));
			} else {
				const group = target.closest("[data-marked]");
				if (group) lay(group);
			}
		}
	});
	changed.observe(root, { subtree: true, attributeOldValue: true, attributeFilter: ["aria-pressed", "aria-selected", "aria-current", "hidden", "open"] });

	const fit = () => {
		const name = find("[data-fit]");
		if (!name || !stage) return;
		name.style.fontSize = "";
		const words = document.createRange();
		words.selectNodeContents(name);
		const long = words.getBoundingClientRect().width, wide = stage.clientWidth >= stage.clientHeight * 0.8;
		const room = wide ? stage.getBoundingClientRect().left + stage.clientWidth * 0.58 - name.getBoundingClientRect().left : name.clientWidth;
		const share = Math.min(room / long, (stage.clientHeight * 0.4) / name.offsetHeight);
			// Of the size the style sheet gives it here, which on a low window is under the display size.
		if (share < 1) name.style.fontSize = `calc(var(--size) * ${share})`;
	};

	window.addEventListener("resize", fit, { passive: true, signal });
	document.fonts.ready.then(() => !signal.aborted && fit());
	light(held() ? Math.round(held() * 100) : (find("[data-dimmer]")?.value ?? stage?.dataset.level ?? 70));
	fit();

	// The bar stays with the window. Past the top it is told (data-scrolled), and its mark goes to
	// the place in view: the last whose part has passed the middle of the window, at the end the last.
	const bar = find("[data-stays]"), places = bar ? [...bar.querySelectorAll('nav a[href^="#"]')] : [];
	const scrolled = () => {
		if (!bar?.getClientRects().length) return;
		bar.toggleAttribute("data-scrolled", window.scrollY > 8);
		const end = window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 2;
		const here = end ? places.at(-1) : places.findLast((place) => find(place.hash)?.getBoundingClientRect().top <= window.innerHeight / 2);
		if (!here || here.getAttribute("aria-current") === "page") return;
		for (const place of places) place.removeAttribute("aria-current");
		here.setAttribute("aria-current", "page");
	};
	window.addEventListener("scroll", scrolled, { passive: true, signal });
	window.addEventListener("resize", scrolled, { passive: true, signal });
	scrolled();

	return {
		start() {},
		stop() {},
		seek() {},
		dispose() {
			listening.abort();
			cancelAnimationFrame(frame);
			sized.disconnect();
			changed.disconnect();
			for (const group of marked) {
				group.lastElementChild.remove();
				delete group.dataset.marked;
			}
		},
	};
}
