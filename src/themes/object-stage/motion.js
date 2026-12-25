// State is in data- attributes, which the scene reads.

const CHOSEN = '[aria-pressed="true"], [aria-selected="true"], [aria-current="page"]';

const time = (element) => parseFloat(getComputedStyle(element).transitionDuration) * 1000;
const move = (element, frames, timed = element) =>
	element.animate(frames, { duration: time(timed), easing: getComputedStyle(timed).transitionTimingFunction.split(/,\s*(?=[a-z])/)[0] });

export function mount(root) {
	const calm = window.matchMedia("(prefers-reduced-motion: reduce)"), listening = new AbortController(), signal = listening.signal;
	const find = (selector) => root.querySelector(selector), all = (selector) => root.querySelectorAll(selector);
	const stage = find("[data-scene]"), over = new WeakMap();
	let lit, nearest, frame = 0, sorts = 0;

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
		return move(element, back ? [shut, open] : [open, shut]);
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
		move(copy, { opacity: [opacity, 0], translate: [translate, "0 var(--space-lg)"] }, dialog).finished.then(() => copy.remove());
	};

	// Marked: the preset headed for, else the nearest.
	const light = (value, heading) => {
		const level = Math.min(100, Math.max(0, Number(value) || 0)), page = document.documentElement;
		lit = level;
		if (stage) stage.dataset.level = String(level);
		for (const dimmer of all("[data-dimmer]")) dimmer.value = String(level);
		for (const shown of all("[data-shown]")) shown.textContent = `${level}%`;
		page.style.setProperty("--level", String(level / 100));
		page.toggleAttribute("data-ember", level < 8);
		const presets = [...all("[data-level-set]")], away = (preset) => Math.abs(preset - level);
		for (const { dataset } of presets) if (nearest === undefined || away(dataset.levelSet) < away(nearest) - 4) nearest = Number(dataset.levelSet);
		nearest = heading ?? nearest;
		for (const preset of presets) preset.setAttribute("aria-pressed", String(Number(preset.dataset.levelSet) === nearest));
	};
	// Only the end of a run is read out.
	const run = (preset) => {
		const from = lit, to = Number(preset.dataset.levelSet), long = time(preset.parentElement);
		let began;
		const step = (now) => {
			const way = long ? Math.min(1, (now - (began ??= now)) / long) : 1;
			for (const shown of all("[data-shown]")) shown.ariaLive = way < 1 ? "off" : "polite";
			light(Math.round(from + (to - from) * way * way * (3 - 2 * way)), to);
			if (way < 1) frame = requestAnimationFrame(step);
		};
		cancelAnimationFrame(frame);
		light(from, to);
		frame = requestAnimationFrame(step);
	};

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

	const sort = (button) => {
		const head = button.closest("th"), body = head.closest("table").tBodies[0], at = head.cellIndex;
		const way = head.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
		for (const other of head.parentElement.cells) other.removeAttribute("aria-sort");
		head.setAttribute("aria-sort", way);
		const rows = [...body.rows], was = rows.map((row) => row.offsetTop + (parseFloat(getComputedStyle(row.cells[0]).translate.split(" ")[1]) || 0));
		const order = [...rows].sort((one, two) => one.cells[at].textContent.localeCompare(two.cells[at].textContent, undefined, { numeric: true }));
		body.append(...(way === "ascending" ? order : order.reverse()));
		rows.forEach((row, i) => (was[i] -= row.offsetTop));
		body.dataset.sorting = ""; // Read first: then the ground fades in.
		const flights = rows.flatMap((row, i) => [...row.cells].map((cell) => move(cell, { translate: [`0 ${was[i]}px`, "0 0"] }, body))), mine = ++sorts;
		flights.at(-1)?.finished.then(() => mine === sorts && body.removeAttribute("data-sorting"), () => {});
	};

	const click = (event) => {
		closeMenus(event.target.closest("details.menu"));
		if (event.target.closest('summary[aria-disabled="true"]')) return event.preventDefault();
		// Not every engine animates to `auto`.
		const summary = event.target.closest(".accordion summary");
		if (summary && !calm.matches) {
			const folds = [...summary.closest(".accordion").children], was = folds.map((fold) => fold.offsetHeight);
			requestAnimationFrame(() => folds.forEach((fold, i) => {
				for (const flight of fold.getAnimations()) flight.cancel();
				const height = fold.offsetHeight;
				// One clock: a late frame sets two apart.
				fold.toggleAttribute("data-shutting", height < was[i]);
				if (height !== was[i]) move(fold, { height: [`${was[i]}px`, `${height}px`], overflow: ["clip", "clip"] }).onfinish = () => fold.removeAttribute("data-shutting");
			}));
		}
		const target = event.target.closest("button, a, [role='tab']");
		if (!target) return;
		const data = target.dataset;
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
		} else if (target.classList.contains("menu-item")) target.closest("details").open = false;
		else if (target.classList.contains("sort")) sort(target);
	};
	root.addEventListener("click", click, { signal });
	// Where a press found a dialog, it leaves from.
	const note = () => all("dialog:modal").forEach((open) => { const { opacity, translate } = getComputedStyle(open); over.set(open, { opacity, translate }); });
	for (const press of ["click", "keydown"]) addEventListener(press, note, { capture: true, signal });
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
		if (menu) {
			menu.open = false;
			menu.querySelector("summary").focus();
		}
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

	const marked = [...all('.segments, .swatches, .places, [role="tablist"]')].filter((group) => !group.closest("[inert]"));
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
		if (share < 1) name.style.fontSize = `calc(var(--text-display) * ${share})`;
	};

	window.addEventListener("resize", fit, { passive: true, signal });
	document.fonts.ready.then(() => !signal.aborted && fit());
	light(find("[data-dimmer]")?.value ?? stage?.dataset.level ?? 70);
	fit();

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
