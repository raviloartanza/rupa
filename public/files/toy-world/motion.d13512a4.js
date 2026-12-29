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

// What mount(root) wires, as above; a press acts by the button or link it landed on.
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
export function mount(root) {
  const listening=new AbortController(), { signal }=listening;
  const on=(target, type, run, options) => target.addEventListener(type, run, { signal, ...options });
  const undo=[]; // undone by dispose()

  const calm=window.matchMedia("(prefers-reduced-motion: reduce)");
  const timing=(element) => {
    const style=getComputedStyle(element), text=style.getPropertyValue("--duration-move").trim();
    return { duration: calm.matches ? 0 : parseFloat(text) * (text.endsWith("ms") ? 1 : 1000), easing: style.getPropertyValue("--ease-spring").trim() };
  };
  const find=(selector) => root.querySelector(selector), all=(selector, within=root) => [...within.querySelectorAll(selector)];
  const lay=(group, chose) => {
    const chosen=group.querySelector('[aria-pressed="true"], [aria-selected="true"]'), mark=group.lastElementChild;
    const placed=mark.offsetWidth && !mark.dataset.off, was=mark.style.translate;
    mark.toggleAttribute("data-off", !chosen);
    if (chosen) Object.assign(mark.style, { translate: `${chosen.offsetLeft}px ${chosen.offsetTop}px`, width: `${chosen.offsetWidth}px`, height: `${chosen.offsetHeight}px` });
    if (!chose || !placed) mark.getAnimations().forEach((flight) => flight.finish()); // at once
    else if (chosen && mark.style.translate !== was) mark.animate({ scale: ["1 1", "1.16 0.82", "0.95 1.08", "1 1"] }, timing(mark));
  };
  const groups=all('.segments, [role="tablist"]'), relay=({ target, attributeName: chose }) => target.closest("[data-marked]") && lay(target.closest("[data-marked]"), chose);
  const sized=new ResizeObserver((entries) => entries.forEach(relay)), chosen=new MutationObserver((changes) => changes.forEach(relay));
  for (const group of groups) {
    group.dataset.marked = "";
    group.append(Object.assign(document.createElement("i"), { className: "mark", ariaHidden: "true" }));
    lay(group);
    for (const each of [group, ...group.children]) sized.observe(each);
  }
  chosen.observe(root, { subtree: true, attributeFilter: ["aria-pressed", "aria-selected"] });
  undo.push(() => {
    for (const observer of [sized, chosen]) observer.disconnect();
    for (const group of groups) {
      group.lastElementChild.remove();
      delete group.dataset.marked;
    }
  });

  const sort=(button) => { // rows hop over each other
    const head=button.closest("th"), body=head.closest("table").tBodies[0], at=head.cellIndex;
    const way=head.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
    for (const other of head.parentElement.cells) other.removeAttribute("aria-sort");
    head.setAttribute("aria-sort", way);
    const order=[...body.rows].sort((one, two) => one.cells[at].textContent.localeCompare(two.cells[at].textContent, undefined, { numeric: true }));
    for (const [cell, , y] of move(() => body.append(...(way === "ascending" ? order : order.reverse()))))
      if (y) {
        cell.animate({ translate: ["0px", `${y > 0 ? -6 : 6}px`, "0px"] }, { ...timing(cell), composite: "add", id: "move" });
        if (!cell.closest("[aria-current]")) cell.animate({ background: Array(2).fill("var(--color-surface)") }, timing(cell));
      }
  };
  const dismiss=(note) => { // it squashes, and its room closes
    note.inert=true;
    const gap=parseFloat(getComputedStyle(note.parentElement).rowGap) || 0;
    const shut={ height: "0px", paddingBlock: 0, borderBlockWidth: 0, marginTop: `-${gap}px`, scale: "0.8 0.4", opacity: 0, overflow: "clip" };
    note.animate([{ height: `${note.offsetHeight}px`, scale: "1 1", opacity: 1, overflow: "clip" }, { scale: "1.04 0.86", opacity: 1, offset: 0.25 }, shut], timing(note))
      .finished.then(() => Object.assign(note, { hidden: true, inert: false }));
  };
  const stage=find("[data-scene]"), flags=new Set();
  let opener, openedAt=0;
  const open=(name, from) => { // a place opens: the scene turns to it
    const card=find(`.place[data-place="${name}"]`);
    if (!card || !stage) return;
    for (const other of all(".place")) other.hidden=other !== card;
    Object.assign(stage.dataset, { face: name, close: "1" });
    [opener, openedAt]=[from, window.scrollY];
    card.querySelector("h2").focus({ preventScroll: true });
  };
  const close=(back=true) => {
    for (const card of all(".place")) card.hidden=true;
    if (stage?.dataset.close !== "1") return;
    stage.dataset.close = "0";
    delete stage.dataset.face;
    if (back) opener?.focus({ preventScroll: true });
  };
  const plant=(name) => {
    flags.add(name);
    stage.dataset.flags=[...flags].join(",");
    find(`[data-pin="${name}"]`)?.setAttribute("data-done", "");
    const track=find(".bar [data-part='progress']"), places=all("[data-pin]").length;
    if (!track) return;
    track.style.setProperty("--done", String(flags.size / places));
    track.setAttribute("aria-valuenow", String(flags.size));
    track.querySelector("output").textContent = `${flags.size}/${places}`;
  };
  const next=() => (all("[data-pin]").find((pin) => !flags.has(pin.dataset.pin)) ?? find("[data-pin]"))?.dataset.pin;

  const only=(element, name, value = "true") => {
    for (const other of element.parentElement.children) if (other !== element && other.hasAttribute(name)) other.setAttribute(name, "false");
    element.setAttribute(name, value);
  };
  const select=(tab) => move(() => {
    for (const other of all('[role="tab"]', tab.parentElement)) {
      const panel=document.getElementById(other.getAttribute("aria-controls"));
      other.setAttribute("aria-selected", String(other === tab));
      other.tabIndex=other === tab ? 0 : -1;
      if (panel) panel.hidden=other !== tab;
    }
  });
  // --shift keeps a tray or a bubble inside the window.
  const keep=(box, from) => box.style.setProperty("--shift", `${Math.max(8 - from, Math.min(0, document.documentElement.clientWidth - 8 - from - box.offsetWidth))}px`);
  const closeMenus=(but) => all("details.menu[open]").forEach((menu) => menu !== but && (menu.open=false));
  const shut=(menu) => {
    menu.open=false;
    menu.querySelector("summary").focus();
  };

  on(root, "click", (event) => {
    closeMenus(event.target.closest("details.menu"));
    if (event.target.closest('summary[aria-disabled="true"]')) return event.preventDefault();
    const picked=event.target.closest(".cards > .card, .list > .entry");
    if (picked) only(picked, "aria-current");
    const target=event.target.closest("button, a");
    if (!target) return;
    const data=target.dataset;
    // Shut before a dialog opens, which gives the focus back to where it was.
    if (target.matches(".menu-item")) shut(target.closest("details"));
    if (data.openPlace) open(data.openPlace, target);
    else if (data.next !== undefined) open(next(), target);
    else if (data.close !== undefined) {
      if (target.closest(".place")) close();
      else target.closest("dialog")?.close();
    } else if (data.turnBy && stage) {
      delete stage.dataset.face;
      stage.dataset.turn=String(Number(stage.dataset.turn || 0) + Number(data.turnBy));
    } else if (data.plant) {
      plant(data.plant);
      close();
    } else if (data.open) {
      const dialog=find(`dialog[data-name="${data.open}"]`);
      dialog.close();
      dialog.showModal();
      dialog.querySelector(".button-main")?.focus(); // the main button keeps the thing, so it takes the focus
    } else if (data.dismiss !== undefined) dismiss(target.closest(".message"));
    else if (target.getAttribute("role") === "tab") select(target);
    else if (target.matches(".segment")) only(target, "aria-pressed");
    else if (target.matches(".spot")) only(target, "aria-current", "page");
    else if (target.matches(".sort")) sort(target);
    else if (target.matches(".clear")) Object.assign(target.parentElement.querySelector("input"), { value: "" }).focus();
  });
  on(document, "click", (event) => !root.contains(event.target) && closeMenus());
  on(root, "keydown", (event) => {
    const tab=event.target.closest('[role="tab"]'), way={ ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (tab && way) {
      const tabs=all('[role="tab"]', tab.parentElement), to=tabs[(tabs.indexOf(tab) + way + tabs.length) % tabs.length];
      select(to);
      to.focus();
    }
    if (event.key !== "Escape") return;
    const menu=event.target.closest("details.menu[open]");
    if (menu) shut(menu);
    event.target.closest(".tip")?.setAttribute("data-dismissed", "");
  });
  // Escape or scrolling away puts a place down.
  on(window, "keydown", (event) => {
    if (event.key !== "Escape" || stage?.dataset.close !== "1") return;
    event.preventDefault();
    close();
  });
  on(window, "scroll", () => Math.abs(window.scrollY - openedAt) > window.innerHeight * 0.4 && close(false), { passive: true });
  for (const tip of all(".tip")) {
    const tag=tip.querySelector(".tip-tag");
    for (const type of ["pointerenter", "focusin"]) on(tip, type, () => keep(tag, tip.getBoundingClientRect().left + (tip.offsetWidth - tag.offsetWidth) / 2));
    for (const type of ["pointerleave", "focusout"]) on(tip, type, () => tip.removeAttribute("data-dismissed"));
  }
  for (const menu of all("details.menu")) on(menu, "toggle", () => menu.open && keep(menu.querySelector(".menu-list"), menu.getBoundingClientRect().left));
  // --value: how far a slider is turned, for its filled rail.
  const turned=(slider) => slider.style.setProperty("--value", String((slider.value - slider.min) / ((slider.max || 100) - slider.min)));
  on(root, "input", ({ target }) => target.type === "range" && turned(target));
  all('input[type="range"]').forEach(turned);

  // data-hour 1 is the other hour: dawn where the scene says data-nightly.
  const flap=find("[data-night]"), nightly=() => Boolean(stage?.hasAttribute("data-nightly"));
  const hour=() => flap && stage && (stage.dataset.hour=flap.checked !== nightly() ? "1" : "0");
  const looks=new MutationObserver(() => {
    flap.checked=nightly();
    hour();
  });
  if (flap) on(flap, "change", hour);
  if (flap && stage) looks.observe(stage, { attributeFilter: ["data-nightly"] });
  undo.push(() => looks.disconnect());

  // The bar stays with the window (data-stays); past the top it is told (data-scrolled), and words
  // that come up to it melt over the last 32 px: never seen in pieces between its parts.
  const bar=find("[data-stays]"), words=bar ? all(".step .say > *, .step .sign") : [];
  const scrolled=() => {
    if (!bar?.getClientRects().length) return;
    const past=window.scrollY > 8, under=Math.max(...all(".brand, .bar-end > *", bar).map((piece) => piece.getBoundingClientRect().bottom));
    bar.toggleAttribute("data-scrolled", past);
    for (const word of words) {
      const room=word.getBoundingClientRect().top - under;
      word.style.filter=past && room < 32 ? `opacity(${Math.max(0, room) / 32})` : "";
    }
  };
  on(window, "scroll", scrolled, { passive: true });
  on(window, "resize", scrolled, { passive: true });
  scrolled();

  return {
    start() {}, stop() {}, seek() {},
    dispose() {
      listening.abort();
      for (const back of undo) back();
    },
  };
}
