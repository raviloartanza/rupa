// The stage keeps its state in data- attributes, which the scene reads.

export function mount(root) {
	const calm = window.matchMedia("(prefers-reduced-motion: reduce)"), listening = new AbortController(), signal = listening.signal;
	const find = (selector) => root.querySelector(selector), all = (selector) => root.querySelectorAll(selector);
	const stage = find("[data-scene]"), slider = find("[data-dimmer]");
	let running = false;

	// One level of light for all that glows.
	const light = (value) => {
		const level = Math.min(100, Math.max(0, Number(value) || 0)), page = document.documentElement, shown = find("[data-shown]");
		if (stage) stage.dataset.level = String(level);
		if (slider) slider.value = String(level);
		if (shown) shown.textContent = `${level}%`;
		page.style.setProperty("--level", String(level / 100));
		page.toggleAttribute("data-ember", level < 8);
		for (const preset of all("[data-level-set]")) preset.setAttribute("aria-pressed", String(Number(preset.dataset.levelSet) === level));
	};

	// A finish or a form, where the project offers a choice of them: the pressed one of its group, and the stage's.
	const choose = (button, kind) => {
		for (const other of button.parentElement.children) other.setAttribute("aria-pressed", String(other === button));
		if (stage) stage.dataset[kind] = button.dataset[kind];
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
		else if (data.finish || data.shade) choose(target, data.finish ? "finish" : "shade");
		else if (data.turnBy && stage) stage.dataset.turn = String(Number(stage.dataset.turn) + Number(data.turnBy));
		else if (data.open) find(`dialog[data-name="${data.open}"]`)?.showModal();
		else if (data.close !== undefined) target.closest("dialog")?.close();
	};
	root.addEventListener("click", click, { signal });
	slider?.addEventListener("input", () => light(slider.value), { signal });
	const arrows = (event) => {
		const tab = event.target.closest('[role="tab"]'), way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
		if (!tab || !way) return;
		const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')], next = tabs[(tabs.indexOf(tab) + way + tabs.length) % tabs.length];
		select(next);
		next.focus();
	};
	root.addEventListener("keydown", arrows, { signal });

	// A name too long for its room is set smaller: at most 63% of a wide stage, where only the end of
	// its last letter passes behind the object, and at most its column on a tall one.
	const fit = () => {
		const name = find("[data-behind]");
		if (!name || !stage) return;
		name.style.fontSize = "";
		const words = document.createRange();
		words.selectNodeContents(name);
		const long = words.getBoundingClientRect().width, wide = stage.clientWidth >= stage.clientHeight * 0.8;
		const room = wide ? stage.getBoundingClientRect().left + stage.clientWidth * 0.63 - name.getBoundingClientRect().left : name.clientWidth;
		if (long > room) name.style.fontSize = `calc(var(--text-display) * ${room / long})`;
	};

	const arrive = () => {
		for (const element of all("[data-rise]")) {
			if (calm.matches || element.getBoundingClientRect().top < window.innerHeight * 0.92) element.setAttribute("data-in", "");
		}
	};
	for (const change of ["scroll", "resize"]) window.addEventListener(change, () => running && arrive(), { passive: true, signal });
	window.addEventListener("resize", fit, { passive: true, signal });
	document.fonts.ready.then(() => !signal.aborted && fit());
	light(slider?.value ?? stage?.dataset.level ?? 70);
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
