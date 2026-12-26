// move(change) makes a change to the page, at once (React: in flushSync), and shows it: what stays
// slides, a box with a face grows or shrinks, what comes grows in, and what goes, or words that
// change, fade where they stood. It turns back midway, and returns [element, x, y] of what slid.
export function move(change) {
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) return change(), [];
	const token = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();
	const timed = (name, curve) => ({ duration: parseFloat(token(name)) * (token(name).endsWith("ms") ? 1 : 1000), easing: token(curve) || token("--ease-out") });
	const slow = timed("--duration-move", "--ease-move"), soft = timed("--duration-quick"); // --ease-move, if set, eases moving
	const seen = (box) => box.bottom > 0 && box.top < innerHeight;
	const look = () =>
		new Map(
			[...document.body.querySelectorAll("*")]
				.filter((one) => one instanceof HTMLElement && !one.closest("[data-gone]") && one.checkVisibility({ contentVisibilityAuto: true }))
				.map((one) => [one, { box: one.getBoundingClientRect(), under: one.parentElement, says: one.childElementCount ? "" : one.textContent, faded: getComputedStyle(one).opacity }]),
		);
	// A copy fades where it was, nameless: a second radio of one name would take the tick.
	const leave = (one, { box, under, says, faded }) => {
		const copy = one.cloneNode(true);
		if (!copy.childElementCount) copy.textContent = says;
		copy.removeAttribute("id");
		for (const each of [copy, ...copy.querySelectorAll("[name]")]) each.removeAttribute("name");
		copy.inert = !(copy.hidden = false);
		copy.dataset.gone = "";
		copy.style.cssText += `;position:absolute;inset:0 auto auto 0;margin:0;translate:none;box-sizing:border-box;width:${box.width}px;height:${box.height}px`;
		// A lone row keeps its cells' widths.
		if (one.tagName === "TR") {
			copy.style.display = "table";
			[...copy.cells].forEach((cell, i) => (cell.style.width = `${was.get(one.cells[i])?.box.width}px`));
		}
		under.append(copy);
		const at = copy.getBoundingClientRect();
		copy.style.translate = `${box.x - at.x}px ${box.y - at.y}px`;
		copy.animate({ opacity: [faded, 0] }, soft).onfinish = () => copy.remove();
	};
	const was = look();
	for (const one of document.getAnimations()) if (one.id === "move") one.cancel();
	change();
	// Sizes first: what follows a growing box is measured where the box still ends.
	for (const [one, { box }] of look()) {
		const high = was.get(one)?.box.height, face = getComputedStyle(one);
		if (high === undefined || Math.abs(high - box.height) < 1 || face.display.startsWith("table")) continue;
		if (face.borderTopStyle === "none" && face.backgroundColor === "rgba(0, 0, 0, 0)" && face.boxShadow === "none") continue;
		one.animate({ height: [`${high}px`, `${box.height}px`], boxSizing: ["border-box", "border-box"], overflow: ["clip", "clip"] }, { ...slow, id: "move" });
	}
	const now = look(), carried = new Map(), moved = [];
	for (const [one, { box, says }] of now) {
		let up = one.parentElement;
		while (up && !carried.has(up)) up = up.parentElement;
		const [byX, byY, grown] = carried.get(up) ?? [0, 0], old = was.get(one);
		// Far from or to out of sight, it does not cross the window: it fades and grows.
		const far = old && !(seen(old.box) && seen(box)) && Math.abs(old.box.y - box.y) > innerHeight / 2;
		if (grown || !old || far) {
			if (!grown && far && seen(old.box)) leave(one, old);
			// Unless the style sheet brings it in itself.
			if (!grown && seen(box) && !one.getAnimations().length) one.animate([{ opacity: 0, scale: "0.96", offset: 0 }], soft);
			carried.set(one, [byX, byY, true]);
			continue;
		}
		if (says !== old.says) {
			leave(one, old);
			one.animate([{ opacity: 0, offset: 0 }], soft);
		}
		const x = old.box.x - box.x - byX, y = old.box.y - box.y - byY;
		// A row slides by its cells, a word in a line by its line.
		const slides = Math.abs(x) + Math.abs(y) > 0.5 && (seen(box) || seen(old.box)) && !/^inline$|^table-(?!cell)/.test(getComputedStyle(one).display);
		if (slides) {
			one.animate({ translate: [`${x}px ${y}px`, "0px 0px"] }, { ...slow, composite: "add", id: "move" });
			moved.push([one, x, y]);
		}
		carried.set(one, slides ? [byX + x, byY + y] : [byX, byY]);
	}
	for (const [one, old] of was) if (!now.has(one) && (old.under === document.body || now.has(old.under)) && seen(old.box)) leave(one, old);
	return moved;
}
