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
