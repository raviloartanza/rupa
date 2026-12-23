// The stage keeps its state in data- attributes, which the scene reads.

export function mount(root) {
	const calm = window.matchMedia("(prefers-reduced-motion: reduce)"), listening = new AbortController(), signal = listening.signal;
	const find = (selector) => root.querySelector(selector), all = (selector) => root.querySelectorAll(selector);
	const stage = find("[data-scene]"), slider = find("[data-dimmer]"), total = find("[data-total]"), bag = [];
	let running = false;

	// One level of light for all that glows.
	const light = (value) => {
		const level = Math.min(100, Math.max(0, Number(value) || 0)), page = document.documentElement;
		stage.dataset.level = slider.value = String(level);
		find("[data-shown]").textContent = `${level}%`;
		page.style.setProperty("--level", String(level / 100));
		page.toggleAttribute("data-ember", level < 8);
		for (const preset of all("[data-level-set]")) preset.setAttribute("aria-pressed", String(Number(preset.dataset.levelSet) === level));
	};

	const chosen = (kind) => find(`button[data-${kind}][data-price][aria-pressed="true"]`).dataset;
	const described = () => `${chosen("finish").words}, ${chosen("shade").words.toLowerCase()} shade`;
	const choose = (button, kind) => {
		for (const other of button.parentElement.children) other.setAttribute("aria-pressed", String(other === button));
		stage.dataset[kind] = button.dataset[kind];
		total.textContent = `€${Number(chosen("finish").price) + Number(chosen("shade").price)}`;
		find("[data-chosen]").textContent = described();
	};

	const made = (tag, words) => Object.assign(document.createElement(tag), { textContent: words });
	const fill = () => {
		find("[data-bag]").replaceChildren(...bag.map(([name, price]) => {
			const row = made("li", "");
			row.append(made("span", name), made("span", price));
			return row;
		}));
		find("[data-none]").hidden = bag.length > 0;
		find("[data-count]").textContent = String(bag.length);
	};

	const select = (tab) => {
		for (const other of tab.parentElement.querySelectorAll('[role="tab"]')) {
			other.setAttribute("aria-selected", String(other === tab));
			other.tabIndex = other === tab ? 0 : -1;
			document.getElementById(other.getAttribute("aria-controls")).hidden = other !== tab;
		}
	};

	const send = () => {
		const email = find("[data-email]"), good = /^\S+@\S+\.\S+$/.test(email.value);
		email.setAttribute("aria-invalid", String(!good));
		document.getElementById(email.getAttribute("aria-describedby")).hidden = good;
		if (good) find("[data-said]").textContent = find("[data-said]").dataset.said;
		else email.focus();
	};

	const click = (event) => {
		const target = event.target.closest("button, a, [role='tab']");
		if (!target) return;
		const data = target.dataset;
		if (target.getAttribute("role") === "tab") select(target);
		else if (data.levelSet) light(data.levelSet);
		else if (data.price) choose(target, data.finish ? "finish" : "shade");
		else if (data.turnBy) stage.dataset.turn = String(Number(stage.dataset.turn) + Number(data.turnBy));
		else if (data.add !== undefined) {
			bag.push([described(), total.textContent]);
			fill();
			find('dialog[data-name="bag"]').showModal();
		} else if (data.open) find(`dialog[data-name="${data.open}"]`)?.showModal();
		else if (data.close !== undefined) target.closest("dialog")?.close();
		else if (data.send !== undefined) send();
		else if (data.show) {
			event.preventDefault();
			choose(find(`button[data-shade="${data.show}"]`), "shade");
			light(Math.max(70, Number(slider.value)));
			window.scrollTo({ top: 0, behavior: calm.matches ? "instant" : "smooth" });
		}
	};
	root.addEventListener("click", click, { signal });
	slider.addEventListener("input", () => light(slider.value), { signal });
	root.addEventListener("submit", (event) => event.preventDefault(), { signal });
	const arrows = (event) => {
		const tab = event.target.closest('[role="tab"]'), way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
		if (!tab || !way) return;
		const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')], next = tabs[(tabs.indexOf(tab) + way + tabs.length) % tabs.length];
		select(next);
		next.focus();
	};
	root.addEventListener("keydown", arrows, { signal });

	const arrive = () => {
		for (const element of all("[data-rise]")) {
			if (calm.matches || element.getBoundingClientRect().top < window.innerHeight * 0.92) element.setAttribute("data-in", "");
		}
	};
	for (const change of ["scroll", "resize"]) window.addEventListener(change, () => running && arrive(), { passive: true, signal });
	light(slider.value);
	fill();
	arrive();

	const stop = () => (running = false);
	return {
		start: () => ((running = true), arrive()),
		stop,
		seek() { stop(); arrive(); },
		dispose: () => listening.abort(),
	};
}
