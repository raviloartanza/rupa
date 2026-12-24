// The stage keeps its state in data- attributes, which the scene reads.

export function mount(root) {
	const calm = window.matchMedia("(prefers-reduced-motion: reduce)"), listening = new AbortController(), signal = listening.signal;
	const find = (selector) => root.querySelector(selector), all = (selector) => root.querySelectorAll(selector);
	const stage = find("[data-scene]");
	let running = false;

	// One level of light for all that glows, and every dimmer tells it.
	const light = (value) => {
		const level = Math.min(100, Math.max(0, Number(value) || 0)), page = document.documentElement;
		if (stage) stage.dataset.level = String(level);
		for (const dimmer of all("[data-dimmer]")) dimmer.value = String(level);
		for (const shown of all("[data-shown]")) shown.textContent = `${level}%`;
		page.style.setProperty("--level", String(level / 100));
		page.toggleAttribute("data-ember", level < 8);
		for (const preset of all("[data-level-set]")) preset.setAttribute("aria-pressed", String(Number(preset.dataset.levelSet) === level));
	};

	const select = (tab) => {
		for (const other of tab.parentElement.querySelectorAll('[role="tab"]')) {
			other.setAttribute("aria-selected", String(other === tab));
			other.tabIndex = other === tab ? 0 : -1;
			document.getElementById(other.getAttribute("aria-controls")).hidden = other !== tab;
		}
	};

	// A tray closes on a choice, on Escape, and on a press outside it.
	const closeMenus = (but) => {
		for (const menu of all("details.menu[open]")) if (menu !== but) menu.open = false;
	};

	// Sorted by the column pressed; pressed again, the other way.
	const sort = (button) => {
		const head = button.closest("th"), table = head.closest("table"), at = head.cellIndex;
		const way = head.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
		for (const other of head.parentElement.cells) other.removeAttribute("aria-sort");
		head.setAttribute("aria-sort", way);
		const rows = [...table.tBodies[0].rows].sort((one, two) => one.cells[at].textContent.localeCompare(two.cells[at].textContent, undefined, { numeric: true }));
		table.tBodies[0].append(...(way === "ascending" ? rows : rows.reverse()));
	};

	const click = (event) => {
		closeMenus(event.target.closest("details.menu"));
		if (event.target.closest('summary[aria-disabled="true"]')) return event.preventDefault();
		const target = event.target.closest("button, a, [role='tab']");
		if (!target) return;
		const data = target.dataset;
		if (target.getAttribute("role") === "tab") select(target);
		else if (data.levelSet) light(data.levelSet);
		else if (data.turnBy && stage) stage.dataset.turn = String(Number(stage.dataset.turn) + Number(data.turnBy));
		else if (data.open) {
			const dialog = root.querySelector(`dialog[data-name="${data.open}"]`);
			// Closed first, in case it stands open in the page.
			dialog.close();
			dialog.showModal();
		} else if (data.close !== undefined) target.closest("dialog").close();
		else if (data.dismiss !== undefined) target.closest("[data-part]").hidden = true;
		else if (data.clear !== undefined) Object.assign(target.parentElement.querySelector("input"), { value: "" }).focus();
		else if (target.classList.contains("segment")) {
			for (const other of target.parentElement.children) other.setAttribute("aria-pressed", String(other === target));
		} else if (target.classList.contains("menu-item")) target.closest("details").open = false;
		else if (target.classList.contains("sort")) sort(target);
	};
	root.addEventListener("click", click, { signal });
	// Outside the root too: the page's own edges.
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
	// A tag put away comes back when asked for again.
	for (const tip of all(".tip")) for (const type of ["pointerleave", "focusout"]) tip.addEventListener(type, () => tip.removeAttribute("data-dismissed"), { signal });
	// Any other slider's groove is lit as far as it is turned: --value, 0 to 1.
	const turned = (slider) => slider.style.setProperty("--value", String((slider.value - slider.min) / ((slider.max || 100) - slider.min)));
	root.addEventListener("input", ({ target }) => {
		if (target.matches("[data-dimmer]")) light(target.value);
		else if (target.type === "range") turned(target);
	}, { signal });
	for (const slider of all('input[type="range"]:not([data-dimmer])')) turned(slider);

	// A name too long for its room is set smaller, by its longest line: to end at 58% of a wide stage,
	// short of the object's lit parts, or within its column on a tall one.
	const fit = () => {
		const name = find("[data-fit]");
		if (!name || !stage) return;
		name.style.fontSize = "";
		const words = document.createRange();
		words.selectNodeContents(name);
		const long = words.getBoundingClientRect().width, wide = stage.clientWidth >= stage.clientHeight * 0.8;
		const room = wide ? stage.getBoundingClientRect().left + stage.clientWidth * 0.58 - name.getBoundingClientRect().left : name.clientWidth;
		if (long > room) name.style.fontSize = `calc(var(--text-display) * ${room / long})`;
	};

	// On a further screen a section rises once, as it comes in.
	const arrive = () => {
		for (const element of all("[data-rise]")) {
			if (calm.matches || element.getBoundingClientRect().top < window.innerHeight * 0.92) element.setAttribute("data-in", "");
		}
	};
	for (const change of ["scroll", "resize"]) window.addEventListener(change, () => running && arrive(), { passive: true, signal });
	// A focused section must be seen at once.
	root.addEventListener("focusin", (event) => event.target.closest("[data-rise]")?.setAttribute("data-in", ""), { signal });
	window.addEventListener("resize", fit, { passive: true, signal });
	document.fonts.ready.then(() => !signal.aborted && fit());
	light(find("[data-dimmer]")?.value ?? stage?.dataset.level ?? 70);
	fit();

	arrive();

	const stop = () => (running = false);
	return {
		start: () => ((running = true), arrive()),
		stop,
		seek() { stop(); arrive(); },
		dispose: () => listening.abort(),
	};
}
