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

// Controls set the stage's data- attributes; state is ARIA, drawn by CSS.

// Write mount(root) here, as above; a press acts by the button or link it landed on.
// .segments and tablists get data-marked and a last child i.mark (aria-hidden), which takes the chosen key's offset box as translate, width, and height (data-off where none is), also on resize. A new choice squashes it in flight (scale 1 1, 1.16 0.82, 0.95 1.08, 1 1); else it jumps. The squash, a dismissing, and a sort's hop take --duration-move and --ease-spring.
// Places: [data-open-place=name], or [data-next] (the first [data-pin] not planted), shows .place[data-place=name] alone, sets the stage's data-face=name and data-close=1, and focuses its h2. Closing ([data-close] in it, Escape, or a scroll of 40% of a screen) hides it, sets data-close=0, drops data-face, and but for a scroll gives focus back.
// [data-plant=name]: add name to the stage's data-flags (commas), set data-done on [data-pin=name], give .bar [data-part=progress] --done, aria-valuenow, and its output "2/4", and close. [data-turn-by]: add to the stage's data-turn, drop data-face.
// [data-night]: data-hour on the stage is 1 while this checkbox differs from its data-nightly, which it follows.
// A choice unmarks its siblings: aria-pressed (.segment), aria-current (.spot "page", .card, .entry), aria-selected (tabs: tabindex 0 too, arrow keys, its panel alone shown, inside move()).
// [data-open=name]: showModal() on dialog[data-name=name] and focus its .button-main. .clear: empty and focus its input. summary[aria-disabled] stays shut.
// details.menu: opening one, or a press outside, shuts the others; Escape, or a .menu-item before its own work, shuts it and focuses its summary.
// An opened menu's list, and a pointed or focused .tip-tag, get --shift (px) to stay inside the window. Escape sets data-dismissed on a .tip until pointer and focus leave.
// input[type=range] --value: its share of min to max, always.
// [data-dismiss]: its .message goes inert, squashes (scale 1.04 0.86 at a quarter), shuts to no height, padding, border, or gap at scale 0.8 0.4 and opacity 0, and hides.
// .sort: flip its th's aria-sort and order the rows inside move(); each cell it slid also hops 6px aside half way (composite add, id "move") on a ground (--color-surface, or its row's own).
