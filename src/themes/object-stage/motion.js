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

	const click = (event) => {
		const target = event.target.closest("button, a, [role='tab']");
		if (!target) return;
		const data = target.dataset;
		if (target.getAttribute("role") === "tab") select(target);
		else if (data.levelSet) light(data.levelSet);
		else if (data.turnBy && stage) stage.dataset.turn = String(Number(stage.dataset.turn) + Number(data.turnBy));
	};
	root.addEventListener("click", click, { signal });
	// Any other slider's groove is lit as far as it is turned: --value, 0 to 1.
	const turned = (slider) => slider.style.setProperty("--value", String((slider.value - slider.min) / ((slider.max || 100) - slider.min)));
	root.addEventListener("input", ({ target }) => {
		if (target.matches("[data-dimmer]")) light(target.value);
		else if (target.type === "range") turned(target);
	}, { signal });
	for (const slider of all('input[type="range"]:not([data-dimmer])')) turned(slider);
	const arrows = (event) => {
		const tab = event.target.closest('[role="tab"]'), way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
		if (!tab || !way) return;
		const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')], next = tabs[(tabs.indexOf(tab) + way + tabs.length) % tabs.length];
		select(next);
		next.focus();
	};
	root.addEventListener("keydown", arrows, { signal });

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

	const arrive = () => {
		for (const element of all("[data-rise]")) {
			if (calm.matches || element.getBoundingClientRect().top < window.innerHeight * 0.92) element.setAttribute("data-in", "");
		}
	};
	for (const change of ["scroll", "resize"]) window.addEventListener(change, () => running && arrive(), { passive: true, signal });
	// Focus can land in a section that has not come far enough to rise: it must be seen at once.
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
